// The Coordinator overview (C1): KPI strip, grouped action queue and Student table.
// FR-TRK-04, FR-TRK-06 (pacing flag), NFR-01, NFR-04, BR-17. Server only. Coordinator only.
// Each KPI count is the length of its queue, so a count always opens the same list.
// A pacing flag is information only (BR-17). It never blocks an action.
import "server-only";
import { and, asc, count, desc, eq, inArray, max, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { notBlocked } from "./privacy-filter";
import { APPOINTMENT_FORM, committeeKindFor } from "@/server/domain/committee";
import { evaluationFormFor } from "@/server/domain/evaluation";
import type { MilestoneCode, MilestoneStatus, PstDate } from "@/server/domain/milestone";
import { residency, type Residency } from "@/server/domain/residency";
import { pstDate } from "@/server/notify/time";
import { AccessDeniedError, requireActive, type DataContext } from "./access";
import { appUser, defenseAttempt, documentRecord, gateAction, milestoneInstance, thesisInstance, type FormCode } from "./schema";

export type QueueKind =
  | "appoint_committee"
  | "review_documents"
  | "confirm_date"
  | "close_stage"
  | "certify"
  | "final_approval"
  | "clearance";

/** The text of each group. The screen maps `kind` to a route (SITEMAP C3, C4, C5, C6, C7). */
export const QUEUE_LABEL: Record<QueueKind, string> = {
  appoint_committee: "Appoint a committee",
  review_documents: "Review scans",
  confirm_date: "Confirm a defense date",
  close_stage: "Close a stage",
  certify: "Record a Certification",
  final_approval: "Record the final approval",
  clearance: "Check clearance",
};

export type QueueItem = {
  kind: QueueKind;
  thesisId: string;
  milestoneId: string;
  studentName: string;
  milestone: MilestoneCode;
  /** Scans waiting, for `review_documents`. */
  count: number;
  /** The latest defense attempt of the milestone, for the link to the defense page (C6). Null when none exists. */
  attemptId: string | null;
  /** The form the item waits on (D-16): the appointment form, the evaluation sheet, or the one waiting scan. Null when
   * no single form applies (more scans, a date, a certification, clearance). */
  form: FormCode | null;
  /** The last gate change, or the day the milestone opened. */
  since: Date;
  daysWaiting: number;
};

export type OverviewStudent = {
  thesisId: string;
  studentName: string;
  adviserName: string;
  milestone: MilestoneCode;
  /** The thesis title (D-16), for the full text on hover. Null until the Student enters it. */
  title: string | null;
  status: MilestoneStatus;
  targetDate: PstDate | null;
  /** The target date is past and the milestone is not closed. Information only (BR-17). */
  pacingFlag: boolean;
  /** Residency end date and warning. Information only (BR-17). */
  residency: Residency | null;
};

export type CoordinatorOverview = {
  kpis: { kind: QueueKind; label: string; count: number }[];
  queue: QueueItem[];
  students: OverviewStudent[];
};

const KIND_BY_STATUS: Partial<Record<MilestoneStatus, (m: MilestoneCode) => QueueKind | null>> = {
  ADVISER_ENDORSED: (m) => (m === "pre_final" ? null : "appoint_committee"),
  DATE_PROPOSED: () => "confirm_date",
  DEFENSE_HELD: () => "close_stage",
  CLOSED: (m) => (m === "proposal" ? "certify" : m === "final" ? "final_approval" : null),
  FINAL_APPROVED: () => "clearance",
};

// A pacing flag shows while a milestone is before the defense is closed and the target date has passed (FR-TRK-06).
const FLAG_DONE: MilestoneStatus[] = ["CLOSED", "CERTIFIED", "FINAL_APPROVED", "CLEARED"];

const WAITING_SCAN_STATES = ["locked_as_submitted"] as const;

/** D-16: the form of a status step. Appoint: TDW 06 or TDW 11. Close: the milestone's evaluation sheet. */
function formFor(kind: QueueKind, milestone: MilestoneCode): FormCode | null {
  if (kind === "appoint_committee") {
    const committee = committeeKindFor(milestone);
    return committee ? APPOINTMENT_FORM[committee] : null;
  }
  if (kind === "close_stage") return evaluationFormFor(milestone);
  return null;
}
const DAY_MS = 86_400_000;

export async function coordinatorOverview(ctx: DataContext, now: Date = new Date()): Promise<CoordinatorOverview> {
  requireActive(ctx.actor);
  if (ctx.actor.role !== "coordinator") throw new AccessDeniedError("only the Coordinator reads the overview");
  const student = alias(appUser, "student");
  const adviser = alias(appUser, "adviser");
  const rows = await ctx.db
    .select({
      thesisId: thesisInstance.id,
      title: thesisInstance.title,
      degreeLevel: thesisInstance.degreeLevel,
      programStartTerm: thesisInstance.programStartTerm,
      studentName: student.fullName,
      adviserName: adviser.fullName,
      milestoneId: milestoneInstance.id,
      code: milestoneInstance.milestoneCode,
      status: milestoneInstance.status,
      targetDate: milestoneInstance.targetDate,
      openedAt: milestoneInstance.openedAt,
    })
    .from(milestoneInstance)
    .innerJoin(thesisInstance, eq(thesisInstance.id, milestoneInstance.thesisInstanceId))
    .innerJoin(student, eq(student.id, thesisInstance.studentUserId))
    .innerJoin(adviser, eq(adviser.id, thesisInstance.adviserUserId))
    .where(notBlocked(student))
    .orderBy(asc(student.fullName), asc(milestoneInstance.openedAt));

  const ids = rows.map((r) => r.milestoneId);
  // Issue #97: the three reads do not depend on each other, so they run together.
  const [lastGate, waitingScans, attempts] = await Promise.all([
    ids.length
      ? ctx.db
          .select({ id: gateAction.milestoneInstanceId, at: max(gateAction.createdAt) })
          .from(gateAction)
          .where(inArray(gateAction.milestoneInstanceId, ids))
          .groupBy(gateAction.milestoneInstanceId)
      : [],
    ids.length
      ? ctx.db
        // `form` is the code when one scan waits; with more, the item names no single form (D-16).
          .select({ id: documentRecord.milestoneInstanceId, n: count(), form: sql<FormCode>`min(${documentRecord.formCode}::text)` })
          .from(documentRecord)
        // D-25: an optional copy never waits for a review (FR-DOC-12).
          .where(and(inArray(documentRecord.state, [...WAITING_SCAN_STATES]), eq(documentRecord.optional, false)))
          .groupBy(documentRecord.milestoneInstanceId)
      : [],
    // The newest attempt of each milestone (the rows run newest first, so the first one for a milestone wins).
    ids.length
      ? ctx.db
          .select({ id: defenseAttempt.id, milestoneId: defenseAttempt.milestoneInstanceId })
          .from(defenseAttempt)
          .where(inArray(defenseAttempt.milestoneInstanceId, ids))
          .orderBy(desc(defenseAttempt.attemptNo))
      : [],
  ]);
  const attemptOf = new Map<string, string>();
  for (const a of attempts) if (!attemptOf.has(a.milestoneId)) attemptOf.set(a.milestoneId, a.id);
  const gateAt = new Map(lastGate.map((g) => [g.id, g.at]));
  const scans = new Map(waitingScans.map((w) => [w.id, { n: Number(w.n), form: w.form }]));

  const queue: QueueItem[] = [];
  for (const r of rows) {
    const since = gateAt.get(r.milestoneId) ?? r.openedAt;
    const daysWaiting = Math.max(0, Math.floor((now.getTime() - since.getTime()) / DAY_MS));
    const base = { thesisId: r.thesisId, milestoneId: r.milestoneId, studentName: r.studentName, milestone: r.code, since, daysWaiting, attemptId: attemptOf.get(r.milestoneId) ?? null };
    const kind = KIND_BY_STATUS[r.status]?.(r.code) ?? null;
    if (kind) queue.push({ ...base, kind, count: 1, form: formFor(kind, r.code) });
    const w = scans.get(r.milestoneId);
    if (w && w.n > 0) queue.push({ ...base, kind: "review_documents", count: w.n, form: w.n === 1 ? w.form : null });
  }
  queue.sort((a, b) => b.daysWaiting - a.daysWaiting || a.studentName.localeCompare(b.studentName));

  const kinds = Object.keys(QUEUE_LABEL) as QueueKind[];
  const today = pstDate(now);
  const latest = new Map<string, (typeof rows)[number]>();
  for (const r of rows) latest.set(r.thesisId, r); // The rows run oldest first, so the last one is the current milestone.
  return {
    kpis: kinds.map((kind) => ({ kind, label: QUEUE_LABEL[kind], count: queue.filter((q) => q.kind === kind).length })),
    queue,
    students: [...latest.values()].map((r) => ({
      thesisId: r.thesisId,
      studentName: r.studentName,
      adviserName: r.adviserName,
      milestone: r.code,
      title: r.title,
      status: r.status,
      targetDate: r.targetDate,
      residency: residency(r.degreeLevel, r.programStartTerm, today),
      pacingFlag: !!r.targetDate && r.targetDate < today && !FLAG_DONE.includes(r.status),
    })),
  };
}
