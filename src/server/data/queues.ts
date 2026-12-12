// The Adviser dashboard (A1) and the Panel Member dashboard (P1): action queue, roster, assignments.
// FR-TRK-02, FR-TRK-03, FR-TRK-06, NFR-01, NFR-04, BR-08, BR-17, BR-18. Server only.
// Each role reads its own rows only (ERD §8). A pacing flag is information only (BR-17).
import "server-only";
import { and, asc, count, desc, eq, gt, inArray, ne } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { Designation, MilestoneCode, MilestoneStatus, PstDate } from "@/server/domain/milestone";
import { pstDate } from "@/server/notify/time";
import { AccessDeniedError, requireActive, type DataContext } from "./access";
import { listBookings } from "./consultations";
import { lastReturnGateId } from "./milestone-facts";
import {
  appUser,
  committee,
  committeeMember,
  critiqueThread,
  defenseAttempt,
  defenseSubstitute,
  documentRecord,
  evaluationEntry,
  gateAction,
  manuscriptCommit,
  milestoneInstance,
  submissionPr,
  templateRequiredItem,
  thesisInstance,
} from "./schema";
import { studentNotBlocked } from "./privacy-filter";
import { canReadManuscript } from "./scope";
import { adviseeLoad } from "./templates";

const DAY_MS = 86_400_000;
// A pacing flag shows while the milestone is before its close and the target date has passed (FR-TRK-06).
const FLAG_DONE: MilestoneStatus[] = ["CLOSED", "CERTIFIED", "FINAL_APPROVED", "CLEARED"];

function requireRole(ctx: DataContext, role: "adviser" | "panel_member"): void {
  requireActive(ctx.actor);
  if (ctx.actor.role !== role) throw new AccessDeniedError(`only a ${role === "adviser" ? "Adviser" : "Panel Member"} reads this dashboard`);
}

// ---- Adviser (A1) ----

export type AdviserQueueKind = "gate_1a" | "gate_1b" | "data_gathering" | "tdw03" | "consultation_request";

export const ADVISER_QUEUE_LABEL: Record<AdviserQueueKind, string> = {
  gate_1a: "Review a Ready commit (Gate 1a)",
  gate_1b: "Endorse a commit (Gate 1b)",
  data_gathering: "Approve data gathering",
  tdw03: "Upload the TDW 03 scan",
  consultation_request: "Answer a consultation request",
};

export type AdviserQueueItem = {
  kind: AdviserQueueKind;
  thesisId: string;
  /** The submission PR of the milestone, for the link to the review page. Null when none exists. */
  prId: string | null;
  milestoneId: string | null;
  studentName: string;
  milestone: MilestoneCode | null;
  /** The template item of the TDW 03 scan, for `tdw03`. The A1 screen uploads the signed scan against it. */
  requiredItemId: string | null;
  since: Date;
  daysWaiting: number;
};

export type AdviseeRow = {
  thesisId: string;
  studentName: string;
  /** The submission PR of the current milestone, for the Review link. */
  prId: string | null;
  /** The scheduled or held defense of the current milestone, for the Defense Day link (A5). */
  attemptId: string | null;
  milestone: MilestoneCode;
  status: MilestoneStatus;
  targetDate: PstDate | null;
  pacingFlag: boolean;
  /** R7b D-7 (UX-P-07b): the open threads on the manuscript of the current milestone. */
  openComments: number;
  /** R7b D-7: the start of the scheduled or held defense of the current milestone, or null before the date is set. */
  defenseDate: Date | null;
};

export type AdviserDashboard = {
  queue: AdviserQueueItem[];
  advisees: AdviseeRow[];
  /** FR-TRK-06, D-27: the Adviser has more active Students than the advisee limit. A flag only (BR-17). */
  adviseeLimitFlag: boolean;
  /** The Adviser's own bookings. A1 reads the next consultation from them, with no second read (issue #97). */
  bookings: Awaited<ReturnType<typeof listBookings>>;
};

const PRE_DEFENSE: MilestoneStatus[] = ["READY", "ADVISER_ENDORSED", "COMMITTEE_APPOINTED", "COMMITTEE_ENDORSED", "DATE_PROPOSED"];

export async function adviserDashboard(ctx: DataContext, now: Date = new Date()): Promise<AdviserDashboard> {
  requireRole(ctx, "adviser");
  const student = alias(appUser, "student");
  const rows = await ctx.db
    .select({
      thesisId: thesisInstance.id,
      studentName: student.fullName,
      milestoneId: milestoneInstance.id,
      code: milestoneInstance.milestoneCode,
      status: milestoneInstance.status,
      targetDate: milestoneInstance.targetDate,
      openedAt: milestoneInstance.openedAt,
      templateVersionId: milestoneInstance.templateVersionId,
      dataGatheringApprovedAt: milestoneInstance.dataGatheringApprovedAt,
      prId: submissionPr.id,
      readyCommitId: submissionPr.readyCommitId,
    })
    .from(milestoneInstance)
    .innerJoin(thesisInstance, eq(thesisInstance.id, milestoneInstance.thesisInstanceId))
    .innerJoin(student, eq(student.id, thesisInstance.studentUserId))
    .leftJoin(submissionPr, eq(submissionPr.milestoneInstanceId, milestoneInstance.id))
    .where(and(eq(thesisInstance.adviserUserId, ctx.actor.userId), studentNotBlocked()))
    .orderBy(asc(student.fullName), asc(milestoneInstance.openedAt));

  const daysSince = (d: Date) => Math.max(0, Math.floor((now.getTime() - d.getTime()) / DAY_MS));
  const queue: AdviserQueueItem[] = [];
  const add = (kind: AdviserQueueKind, r: (typeof rows)[number], since: Date, requiredItemId: string | null = null) =>
    queue.push({ kind, thesisId: r.thesisId, prId: r.prId, milestoneId: r.milestoneId, studentName: r.studentName, milestone: r.code, requiredItemId, since, daysWaiting: daysSince(since) });

  const ids = rows.map((r) => r.milestoneId);
  const versionIds = [...new Set(rows.map((r) => r.templateVersionId))];
  // The latest row of each thesis is its current milestone.
  const latest = new Map<string, (typeof rows)[number]>();
  for (const r of rows) latest.set(r.thesisId, r);
  const prIds = [...latest.values()].map((r) => r.prId).filter((x): x is string => x !== null);
  // Issue #97: one read for all advisees, and the independent reads run together.
  const [gates, docs, items, bookings, open, threadCounts, loads] = await Promise.all([
    ids.length ? ctx.db.select().from(gateAction).where(inArray(gateAction.milestoneInstanceId, ids)) : [],
    // D-25: an optional copy never shows in a queue (FR-DOC-12).
    ids.length
      ? ctx.db
          .select()
          .from(documentRecord)
          .where(and(inArray(documentRecord.milestoneInstanceId, ids), eq(documentRecord.optional, false)))
      : [],
    // The template items that the Adviser uploads (TDW 03).
    versionIds.length
      ? ctx.db
          .select({ id: templateRequiredItem.id, versionId: templateRequiredItem.templateVersionId })
          .from(templateRequiredItem)
          .where(and(inArray(templateRequiredItem.templateVersionId, versionIds), eq(templateRequiredItem.formCode, "TDW_03"), eq(templateRequiredItem.uploaderRole, "adviser")))
      : [],
    listBookings(ctx),
    ids.length
      ? ctx.db
          .select({ id: defenseAttempt.id, milestoneId: defenseAttempt.milestoneInstanceId, startsAt: defenseAttempt.scheduledStartAt })
          .from(defenseAttempt)
          .where(and(inArray(defenseAttempt.milestoneInstanceId, ids), inArray(defenseAttempt.status, ["scheduled", "held"])))
          .orderBy(desc(defenseAttempt.attemptNo))
      : [],
    // R7b D-7: one count read for the open threads of the advisees' current manuscripts (not one read for each advisee).
    prIds.length
      ? ctx.db
          .select({ prId: manuscriptCommit.submissionPrId, n: count() })
          .from(critiqueThread)
          .innerJoin(manuscriptCommit, eq(manuscriptCommit.id, critiqueThread.commitId))
          .where(and(inArray(manuscriptCommit.submissionPrId, prIds), eq(critiqueThread.state, "OPEN")))
          .groupBy(manuscriptCommit.submissionPrId)
      : [],
    adviseeLoad(ctx.db, [ctx.actor.userId]),
  ]);
  const lastGateAt = (id: string, fallback: Date) => gates.filter((g) => g.milestoneInstanceId === id).reduce<Date>((a, g) => (g.createdAt > a ? g.createdAt : a), fallback);
  // A Return starts a new round (AD-A-018): the same rule as `lastReturnGateId`, on the rows already read.
  const lastReturnOf = (id: string) => Math.max(0, ...gates.filter((g) => g.milestoneInstanceId === id && g.result === "returned").map((g) => g.id));

  for (const r of rows) {
    const since = lastGateAt(r.milestoneId, r.openedAt);
    if (r.status === "READY") add("gate_1a", r, since);
    const gate1bOpen = r.status === "COMMITTEE_APPOINTED" || (r.status === "ADVISER_ENDORSED" && r.code === "pre_final");
    if (gate1bOpen && r.readyCommitId) {
      const sinceReturn = lastReturnOf(r.milestoneId);
      const own = gates.some(
        (g) => g.milestoneInstanceId === r.milestoneId && g.gate === "gate_1b" && g.actorUserId === ctx.actor.userId && g.commitId === r.readyCommitId && g.id > sinceReturn,
      );
      if (!own) add("gate_1b", r, since);
    }
    if (r.code === "proposal" && r.status === "CERTIFIED" && !r.dataGatheringApprovedAt) add("data_gathering", r, since);
    if (PRE_DEFENSE.includes(r.status)) {
      // The record must be a locked scan or later.
      const item = items.find((i) => i.versionId === r.templateVersionId);
      const done = docs.some((d) => d.milestoneInstanceId === r.milestoneId && d.formCode === "TDW_03" && d.state !== "not_started" && d.state !== "prepared");
      if (item && !done) add("tdw03", r, r.openedAt, item.id);
    }
  }

  // Consultation requests on the Adviser's own slots (FR-SCH-02).
  const nameOf = new Map(rows.map((r) => [r.thesisId, r.studentName]));
  for (const b of bookings) {
    if (b.booking.status !== "pending") continue;
    const thesisId = b.booking.thesisInstanceId;
    queue.push({
      kind: "consultation_request",
      thesisId,
      prId: null,
      milestoneId: null,
      studentName: nameOf.get(thesisId) ?? "",
      milestone: null,
      requiredItemId: null,
      since: b.booking.requestedAt ?? now,
      daysWaiting: daysSince(b.booking.requestedAt ?? now),
    });
  }
  queue.sort((a, b) => b.daysWaiting - a.daysWaiting || a.studentName.localeCompare(b.studentName));

  const today = pstDate(now);
  const attemptOf = (milestoneId: string) => open.find((a) => a.milestoneId === milestoneId)?.id ?? null;
  const openOf = (prId: string | null) => threadCounts.find((t) => t.prId === prId)?.n ?? 0;
  const load = loads.get(ctx.actor.userId);
  return {
    queue,
    bookings,
    adviseeLimitFlag: load?.overLimit ?? false,
    advisees: [...latest.values()].map((r) => ({
      thesisId: r.thesisId,
      studentName: r.studentName,
      prId: r.prId,
      attemptId: attemptOf(r.milestoneId),
      milestone: r.code,
      status: r.status,
      targetDate: r.targetDate,
      pacingFlag: !!r.targetDate && r.targetDate < today && !FLAG_DONE.includes(r.status),
      openComments: Number(openOf(r.prId)),
      defenseDate: open.find((a) => a.milestoneId === r.milestoneId)?.startsAt ?? null,
    })),
  };
}

// ---- Panel Member (P1) ----

export type Assignment = {
  thesisId: string;
  prId: string | null;
  milestoneId: string;
  studentName: string;
  milestone: MilestoneCode;
  status: MilestoneStatus;
  designation: Designation;
  isSubstitute: boolean;
  /** The scheduled or held defense, for the Defense Day link (P4). Null before the date is confirmed. */
  attemptId: string | null;
  /** BR-08: the manuscript opens after the verified form and the member's verified NDA. */
  access: { open: true } | { open: false; reason: string };
  /** One sentence, or null when nothing is due. */
  actionRequired: string | null;
  /** R7c D-10 (UX-028): the open attempt, else the last closed one, so P1 keeps the date after the close. */
  defense: { startsAt: Date; roomOrLink: string | null; status: "scheduled" | "held" | "closed" } | null;
};

export type PanelDashboard = { assignments: Assignment[] };

export async function panelDashboard(ctx: DataContext, now: Date = new Date()): Promise<PanelDashboard> {
  requireRole(ctx, "panel_member");
  const me = ctx.actor.userId;
  const student = alias(appUser, "student");
  // Seats that are not declined, and substitute seats. One assignment for each thesis (the committee applies to its milestones).
  const seatRead = ctx.db
    .select({ thesisId: committee.thesisInstanceId, kind: committee.kind, designation: committeeMember.designation, status: committeeMember.status })
    .from(committeeMember)
    .innerJoin(committee, eq(committee.id, committeeMember.committeeId))
    .where(and(eq(committeeMember.memberUserId, me), ne(committeeMember.status, "declined")));
  const subRead = ctx.db
    .select({ thesisId: milestoneInstance.thesisInstanceId, milestoneId: milestoneInstance.id })
    .from(defenseSubstitute)
    .innerJoin(defenseAttempt, eq(defenseAttempt.id, defenseSubstitute.defenseAttemptId))
    .innerJoin(milestoneInstance, eq(milestoneInstance.id, defenseAttempt.milestoneInstanceId))
    .where(eq(defenseSubstitute.substituteUserId, me));
  const [seats, subs] = await Promise.all([seatRead, subRead]);
  const thesisIds = [...new Set([...seats.map((s) => s.thesisId), ...subs.map((s) => s.thesisId)])];
  if (thesisIds.length === 0) return { assignments: [] };

  const ms = await ctx.db
    .select({
      thesisId: milestoneInstance.thesisInstanceId,
      milestoneId: milestoneInstance.id,
      code: milestoneInstance.milestoneCode,
      status: milestoneInstance.status,
      studentName: student.fullName,
      prId: submissionPr.id,
      readyCommitId: submissionPr.readyCommitId,
    })
    .from(milestoneInstance)
    .innerJoin(thesisInstance, eq(thesisInstance.id, milestoneInstance.thesisInstanceId))
    .innerJoin(student, eq(student.id, thesisInstance.studentUserId))
    .leftJoin(submissionPr, eq(submissionPr.milestoneInstanceId, milestoneInstance.id))
    .where(and(inArray(milestoneInstance.thesisInstanceId, thesisIds), studentNotBlocked()))
    .orderBy(asc(milestoneInstance.openedAt));

  // One assignment for each role the member holds: each seat (the Evaluation Committee and the Final Panel can both
  // hold the member on one thesis), and each substitute turn. A seat wins over a substitute turn on the same milestone.
  const roles = [
    ...seats.map((seat) => ({ thesisId: seat.thesisId, seat, milestoneId: null as string | null })),
    ...subs.map((sub) => ({ thesisId: sub.thesisId, seat: undefined, milestoneId: sub.milestoneId as string | null })),
  ];
  const picked = [];
  const seen = new Set<string>();
  for (const { thesisId, seat, milestoneId } of roles) {
    const own = ms.filter((m) => m.thesisId === thesisId);
    const isSubstitute = !seat;
    // The Final Panel sits at Milestone 3. The Evaluation Committee sits at Milestones 1 and 2 (FR-CMT-01).
    const applies = (code: MilestoneCode) => (seat!.kind === "final_panel" ? code === "final" : code !== "final");
    const m = isSubstitute ? own.find((x) => x.milestoneId === milestoneId) : [...own].reverse().find((x) => applies(x.code));
    if (!m || seen.has(m.milestoneId)) continue;
    seen.add(m.milestoneId);
    picked.push({ thesisId, seat, isSubstitute, m });
  }

  // Issue #97: the assignments are read together. Each one keeps its own access check (BR-08).
  const out: Assignment[] = await Promise.all(picked.map(async ({ thesisId, seat, isSubstitute, m }) => {
    const [access, attempts] = await Promise.all([
      canReadManuscript(ctx, thesisId),
      ctx.db
        .select()
        .from(defenseAttempt)
        .where(and(eq(defenseAttempt.milestoneInstanceId, m.milestoneId), inArray(defenseAttempt.status, ["scheduled", "held", "closed"])))
        .orderBy(asc(defenseAttempt.attemptNo)),
    ]);
    // The first open attempt, else the last closed one.
    const attempt = attempts.find((a) => a.status !== "closed");
    const closed = attempts.at(-1);
    const shown = attempt ?? closed;
    const startsAt = attempt?.scheduledStartAt ?? null;
    const dayReached = !!startsAt && pstDate(now) >= pstDate(startsAt);

    let actionRequired: string | null = seat?.status === "proposed" ? "You are proposed for this seat. Tell the Coordinator your answer." : null;
    if (access.ok && m.readyCommitId && (m.status === "COMMITTEE_APPOINTED" || (m.status === "ADVISER_ENDORSED" && m.code === "pre_final"))) {
      const sinceReturn = await lastReturnGateId(ctx.db, m.milestoneId);
      const [done] = await ctx.db
        .select({ id: gateAction.id })
        .from(gateAction)
        .where(and(eq(gateAction.milestoneInstanceId, m.milestoneId), eq(gateAction.gate, "gate_1b"), eq(gateAction.actorUserId, me), eq(gateAction.commitId, m.readyCommitId), gt(gateAction.id, sinceReturn)));
      if (!done) actionRequired = "Review the commit and endorse it (Gate 1b).";
    }
    if (m.status === "DEFENSE_SCHEDULED" && attempt && dayReached) {
      const [entry] = await ctx.db
        .select()
        .from(evaluationEntry)
        .where(and(eq(evaluationEntry.defenseAttemptId, attempt.id), eq(evaluationEntry.memberUserId, me)));
      const leadsVerdict = seat && !isSubstitute && seat.designation === (m.code === "final" ? "panel_chair" : "lead_panel_member");
      // A saved sheet waits for the Coordinator. The verdict is the Lead Panel Member's or the Panel Chair's own step.
      if (!entry) actionRequired = "Save your evaluation sheet.";
      else if (leadsVerdict && !attempt.verdict) actionRequired = "Record the verdict.";
    }
    return {
      thesisId,
      prId: m.prId,
      milestoneId: m.milestoneId,
      studentName: m.studentName,
      milestone: m.code,
      status: m.status,
      designation: seat?.designation ?? "none",
      isSubstitute,
      attemptId: shown?.id ?? null,
      access: access.ok ? { open: true } : { open: false, reason: access.reason },
      actionRequired,
      defense: shown?.scheduledStartAt ? { startsAt: shown.scheduledStartAt, roomOrLink: shown.roomOrLink, status: shown.status as "scheduled" | "held" | "closed" } : null,
    };
  }));
  out.sort((a, b) => a.studentName.localeCompare(b.studentName));
  return { assignments: out };
}
