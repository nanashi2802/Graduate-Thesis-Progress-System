// Defense: date, schedule, sheets, verdict, Minutes and close (FR-DEF-01 to 12, BR-09 to BR-12, BR-15,
// INV-12 to INV-16, NFR-01, NFR-03, AD-A-021). Server only. The status changes run through
// `transitionMilestone`, so the rule table of ERD §7.1 stays in one place. Each action here wraps the
// attempt row and the status change in one transaction.
import "server-only";
import { and, asc, desc, eq, gt, inArray, lt, max } from "drizzle-orm";
import {
  actionTakenWarnings,
  checkComment,
  checkScores,
  checkSheetComplete,
  checkSheetEdit,
  evaluationFormFor,
  resultsVisible,
  rubricTotal,
  type Tdw10Section,
} from "@/server/domain/evaluation";
import { addDays, type Verdict, type PstDate } from "@/server/domain/milestone";
import { appLink } from "@/server/notify/link";
import { pstDate } from "@/server/notify/time";
import { uploadProblem } from "@/server/files/rules";
import { AccessDeniedError, requireActive, type DataContext } from "./access";
import { recordAudit } from "./audit";
import { commonDefenseWindows } from "./consultations";
import { InputProblem, requireCoordinator } from "./coordinator";
import type { FilePort } from "./documents";
import { expectedEvaluatorsFor, loadMilestoneContext, type MilestoneContext } from "./milestone-facts";
import { emitSafely } from "./recipients";
import { checkTransition, disapproveToDraft, openMilestone, transitionMilestone } from "./milestones";
import {
  appUser,
  committeeMember,
  defenseAttempt,
  defenseSubstitute,
  evaluationComment,
  evaluationEntry,
  evaluationScore,
  minutes,
  printedCopyReceipt,
  rubricIndicator,
  slot,
  submissionPr,
  templateVersion,
  thesisInstance,
} from "./schema";
import { requireThesisRead } from "./scope";

type Attempt = typeof defenseAttempt.$inferSelect;
type Tx = DataContext["db"];

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const SCAN_KEY = /(^|\/)scan\/[^/]+\.(pdf|jpg|png)$/;

async function loadMilestone(ctx: DataContext, milestoneId: string): Promise<MilestoneContext> {
  requireActive(ctx.actor);
  const mctx = await loadMilestoneContext(ctx.db, milestoneId);
  if (!mctx) throw new InputProblem("This milestone does not exist.");
  await requireThesisRead(ctx, mctx.thesis.id);
  return mctx;
}

async function latestAttempt(db: Tx, milestoneId: string): Promise<Attempt | undefined> {
  const [a] = await db
    .select()
    .from(defenseAttempt)
    .where(eq(defenseAttempt.milestoneInstanceId, milestoneId))
    .orderBy(desc(defenseAttempt.attemptNo))
    .limit(1);
  return a;
}

// An attempt takes sheets and Minutes from the schedule until the Coordinator closes it.
const isOpen = (a: Attempt) => a.status === "scheduled" || a.status === "held";

async function loadAttempt(ctx: DataContext, attemptId: string) {
  requireActive(ctx.actor);
  const [a] = await ctx.db.select().from(defenseAttempt).where(eq(defenseAttempt.id, attemptId));
  if (!a) throw new InputProblem("This defense attempt does not exist.");
  const mctx = await loadMilestone(ctx, a.milestoneInstanceId);
  return { attempt: a, mctx };
}

// ---- Date and schedule ----

/** D-37: the refusal of a day that is not a common free day. */
export const NOT_COMMON = "Not every member is free on this date now. Refresh the page and choose another day.";

/**
 * FR-DEF-01, INV-12, BR-09: after Gate 1b the Student proposes a date. The rule table refuses a date less
 * than `min_notice_days` after Gate 1b. A new Return starts a new proposal on the same open attempt.
 * FR-SCH-08, D-37: the date must also be a day when every required member is free. The page shows the same days. `now`
 * is for tests and the demo story, which propose dates in the past.
 */
export async function proposeDefenseDate(ctx: DataContext, milestoneId: string, proposedDate: string, now: Date = new Date()): Promise<{ attemptId: string }> {
  const mctx = await loadMilestone(ctx, milestoneId);
  if (ctx.actor.role !== "student") throw new AccessDeniedError("only the Student proposes a date");
  if (!DATE.test(proposedDate) || Number.isNaN(new Date(`${proposedDate}T00:00:00Z`).getTime())) {
    throw new InputProblem("Enter the date as YYYY-MM-DD.");
  }
  const out = await ctx.db.transaction(async (tx) => {
    const last = await latestAttempt(tx, milestoneId);
    let attemptId: string;
    if (last && last.status === "proposed") {
      await tx.update(defenseAttempt).set({ proposedDate }).where(eq(defenseAttempt.id, last.id));
      attemptId = last.id;
    } else {
      const [made] = await tx
        .insert(defenseAttempt)
        .values({ milestoneInstanceId: milestoneId, attemptNo: (last?.attemptNo ?? 0) + 1, proposedDate })
        .returning({ id: defenseAttempt.id });
      attemptId = made!.id;
    }
    // A refusal throws and the transaction rolls back the attempt row.
    await transitionMilestone({ db: tx, actor: ctx.actor }, mctx.milestone.id, "DATE_PROPOSED");
    // Last, so a wrong role, a wrong status and a date that is too early keep their own reasons.
    const windows = await commonDefenseWindows({ db: tx, actor: ctx.actor }, mctx.thesis.id, now);
    if (!windows.some((w) => pstDate(w.start) === proposedDate)) throw new InputProblem(NOT_COMMON);
    return { attemptId };
  });
  // A1 (FR-NTF-01): after the commit. Never throws (INV-30).
  await emitSafely(ctx, "A1", { thesisId: mctx.thesis.id, milestone: mctx.code }, { link: appLink("/login"), targetTable: "defense_attempt", targetId: out.attemptId });
  return out;
}

/**
 * FR-DEF-03, INV-13: the Coordinator confirms the date, the start time and the room or link. The rule table
 * blocks the confirmation until the FR-DOC-08 checklist is complete. The start must fall on the proposed
 * date. To change the date, the Coordinator Returns the request.
 */
export async function confirmDefenseDate(
  ctx: DataContext,
  milestoneId: string,
  input: { startsAt: Date; roomOrLink: string },
): Promise<void> {
  requireCoordinator(ctx, "confirms a defense date");
  const mctx = await loadMilestone(ctx, milestoneId);
  const room = input.roomOrLink.trim();
  if (!room) throw new InputProblem("Enter the room or the meeting link.");
  await ctx.db.transaction(async (tx) => {
    const a = await latestAttempt(tx, milestoneId);
    if (!a || a.status !== "proposed" || !a.proposedDate) throw new InputProblem("The Student has not proposed a date.");
    if (pstDate(input.startsAt) !== a.proposedDate) {
      throw new InputProblem(`The start must be on ${a.proposedDate}. To change the date, Return the request.`);
    }
    await tx
      .update(defenseAttempt)
      .set({ status: "scheduled", scheduledStartAt: input.startsAt, roomOrLink: room })
      .where(eq(defenseAttempt.id, a.id));
    await transitionMilestone({ db: tx, actor: ctx.actor }, mctx.milestone.id, "DEFENSE_SCHEDULED");
  });
  // A2: the email holds no date, room or link (FR-NTF-03).
  await emitSafely(ctx, "A2", { thesisId: mctx.thesis.id, milestone: mctx.code }, { link: appLink("/login"), targetTable: "milestone_instance", targetId: milestoneId });
}

// ---- The date request (C5) ----

export type MemberAvailability = {
  userId: string;
  name: string;
  /** The first open defense slot that covers the proposed date, or null. */
  slot: { startsAt: Date; endsAt: Date; mode: "in_person" | "online" } | null;
};

/**
 * D-13 (C5, FR-DEF-03, FR-SCH-07, BR-09): the open date request of one milestone. Each evaluator of the defense with an
 * open defense slot on the proposed date (PHT), or none, and the date the printed copies are due. No meeting link leaves
 * the server (INV-28). The Coordinator only, checked before any query. Null when no date waits.
 */
export async function dateRequest(ctx: DataContext, milestoneId: string) {
  requireCoordinator(ctx, "reads a date request");
  const mctx = await loadMilestone(ctx, milestoneId);
  const attempt = await latestAttempt(ctx.db, milestoneId);
  if (!attempt || attempt.status !== "proposed" || !attempt.proposedDate) return null;
  const [v] = await ctx.db.select().from(templateVersion).where(eq(templateVersion.id, mctx.milestone.templateVersionId));
  const expected = await expectedEvaluatorsFor(ctx.db, mctx, attempt.id);
  const people = expected.length ? await ctx.db.select({ id: appUser.id, name: appUser.fullName }).from(appUser).where(inArray(appUser.id, expected)) : [];
  // The Philippines has no summer time: the day of the proposed date is the 24 hours from 00:00 +08:00.
  const from = new Date(`${attempt.proposedDate}T00:00:00+08:00`);
  const to = new Date(from.getTime() + 86_400_000);
  const open = expected.length
    ? await ctx.db
        .select({ owner: slot.ownerUserId, startsAt: slot.startsAt, endsAt: slot.endsAt, mode: slot.mode })
        .from(slot)
        .where(and(inArray(slot.ownerUserId, expected), eq(slot.slotType, "defense"), eq(slot.status, "available"), lt(slot.startsAt, to), gt(slot.endsAt, from)))
        .orderBy(asc(slot.startsAt))
    : [];
  const members: MemberAvailability[] = expected.map((userId) => {
    const s = open.find((x) => x.owner === userId);
    return { userId, name: people.find((p) => p.id === userId)?.name ?? "Unknown member", slot: s ? { startsAt: s.startsAt, endsAt: s.endsAt, mode: s.mode } : null };
  });
  return {
    attemptId: attempt.id,
    proposedDate: attempt.proposedDate,
    copiesDueDate: addDays(attempt.proposedDate, -(v?.printedCopiesDueDays ?? 7)),
    expectedCopies: (mctx.degreeLevel === "doctoral" ? v?.printedCopiesDoctoral : v?.printedCopiesMasters) ?? 0,
    members,
  };
}

// ---- Sheets ----

export type SheetInput = {
  actionTaken: Verdict | null;
  scores: { indicatorId: string; score: number }[];
  comments: { section: Tdw10Section; body: string }[];
};

/**
 * FR-DEF-05, FR-DEF-06, INV-14, BR-10: an evaluator saves their own sheet from the scheduled start until
 * the Coordinator verifies it. A mismatch reopens the sheet. TDW 08 and TDW 13 take scores that match the
 * rubric of the milestone template (INV-25). TDW 10 takes comments only. No grade equivalent (BR-15).
 * UX-P-07b: the sheet must be complete (`checkSheetComplete`).
 */
export async function saveSheet(
  ctx: DataContext,
  attemptId: string,
  input: SheetInput,
  now: Date = new Date(),
): Promise<{ entryId: string; total: number | null }> {
  const { attempt, mctx } = await loadAttempt(ctx, attemptId);
  const expected = await expectedEvaluatorsFor(ctx.db, mctx, attempt.id);
  // The attempt status decides, not the milestone status: a Disapproved defense goes back to DRAFT at once, and its
  // missing sheets and Minutes still follow (FR-DEF-12, FR-WFL-09, BR-11).
  if (!isOpen(attempt)) throw new InputProblem("The defense is not open for sheets.");
  const [existing] = await ctx.db
    .select()
    .from(evaluationEntry)
    .where(and(eq(evaluationEntry.defenseAttemptId, attemptId), eq(evaluationEntry.memberUserId, ctx.actor.userId)));
  const edit = checkSheetEdit({
    actorUserId: ctx.actor.userId,
    memberUserId: ctx.actor.userId,
    expected,
    scheduledStartAt: attempt.scheduledStartAt,
    verifiedAt: existing?.verifiedAt ?? null,
    now,
  });
  if (!edit.ok) throw new InputProblem(edit.reason);

  const form = evaluationFormFor(mctx.code);
  const rubric = await ctx.db
    .select({ id: rubricIndicator.id, weightPct: rubricIndicator.weightPct })
    .from(rubricIndicator)
    .where(eq(rubricIndicator.templateVersionId, mctx.milestone.templateVersionId));
  const scores = checkScores(form, rubric, input.scores);
  if (!scores.ok) throw new InputProblem(scores.reason);
  // UX-P-07b (owner): no incomplete sheet: an Action Taken, and a score for every rubric line on TDW 08 and TDW 13.
  const complete = checkSheetComplete(form, rubric, input.scores, input.actionTaken);
  if (!complete.ok) throw new InputProblem(complete.reason);
  for (const c of input.comments) {
    const d = checkComment(form, c.section);
    if (!d.ok) throw new InputProblem(d.reason);
  }
  const comments = input.comments.filter((c) => c.body.trim());

  return ctx.db.transaction(async (tx) => {
    const [entry] = await tx
      .insert(evaluationEntry)
      .values({ defenseAttemptId: attemptId, memberUserId: ctx.actor.userId, form, actionTaken: input.actionTaken, updatedAt: now })
      .onConflictDoUpdate({
        target: [evaluationEntry.defenseAttemptId, evaluationEntry.memberUserId],
        set: { actionTaken: input.actionTaken, updatedAt: now, sheetMatch: "pending" },
      })
      .returning({ id: evaluationEntry.id });
    const entryId = entry!.id;
    await tx.delete(evaluationScore).where(eq(evaluationScore.evaluationEntryId, entryId));
    await tx.delete(evaluationComment).where(eq(evaluationComment.evaluationEntryId, entryId));
    if (input.scores.length > 0) {
      await tx.insert(evaluationScore).values(input.scores.map((s) => ({ evaluationEntryId: entryId, rubricIndicatorId: s.indicatorId, score: String(s.score) })));
    }
    if (comments.length > 0) {
      await tx.insert(evaluationComment).values(comments.map((c) => ({ evaluationEntryId: entryId, section: c.section, body: c.body.trim() })));
    }
    await recordAudit({ db: tx, actor: ctx.actor }, { action: "sheet.save", targetTable: "evaluation_entry", targetId: entryId, detail: { form } });
    return { entryId, total: input.scores.length > 0 ? rubricTotal(input.scores) : null };
  });
}

// A sheet the Coordinator can still work on: not verified, and its attempt is open.
async function openEntry(ctx: DataContext, entryId: string) {
  const [row] = await ctx.db
    .select({ e: evaluationEntry, a: defenseAttempt })
    .from(evaluationEntry)
    .innerJoin(defenseAttempt, eq(defenseAttempt.id, evaluationEntry.defenseAttemptId))
    .where(eq(evaluationEntry.id, entryId));
  if (!row) throw new InputProblem("This sheet does not exist.");
  if (row.e.verifiedAt) throw new InputProblem("This sheet is verified. It cannot change.");
  if (!isOpen(row.a)) throw new InputProblem("The defense of this sheet is closed.");
  return row.e;
}

/** FR-DEF-08: the Coordinator gets an upload link for the signed sheet scan of one entry. */
export async function requestSheetUpload(
  ctx: DataContext,
  entryId: string,
  input: { sha256: string; size: number; contentType: string },
  files: FilePort,
) {
  requireCoordinator(ctx, "uploads a signed sheet");
  const req = { kind: "scan", ...input } as const;
  const problem = uploadProblem(req);
  if (problem) throw new InputProblem(problem);
  await openEntry(ctx, entryId);
  return { link: await files.createUploadLink(req) };
}

export async function confirmSheetUpload(
  ctx: DataContext,
  entryId: string,
  input: { key: string; sha256: string; size: number; contentType: string },
  files: FilePort,
): Promise<void> {
  requireCoordinator(ctx, "uploads a signed sheet");
  const problem = uploadProblem({ kind: "scan", sha256: input.sha256, size: input.size, contentType: input.contentType });
  if (problem) throw new InputProblem(problem);
  if (!SCAN_KEY.test(input.key)) throw new InputProblem("This file key is not valid.");
  await openEntry(ctx, entryId);
  const [used] = await ctx.db.select({ id: evaluationEntry.id }).from(evaluationEntry).where(eq(evaluationEntry.sheetFileKey, input.key));
  if (used) throw new InputProblem("This file key is already used.");
  if (!(await files.checkStoredFile(input.key, input.sha256, input.size))) throw new InputProblem("The stored file does not match its hash. Upload it again.");
  await ctx.db.transaction(async (tx) => {
    await tx.update(evaluationEntry).set({ sheetFileKey: input.key, sheetMatch: "pending" }).where(eq(evaluationEntry.id, entryId));
    await recordAudit({ db: tx, actor: ctx.actor }, { action: "sheet.scan", targetTable: "evaluation_entry", targetId: entryId });
  });
}

/**
 * FR-DEF-08: the Coordinator checks the signed scan against the encoded entry. A match verifies the sheet
 * and locks it (INV-14). A mismatch keeps the sheet open: the member corrects it (BR-12).
 */
export async function verifySheet(ctx: DataContext, entryId: string, result: "matched" | "mismatch", now: Date = new Date(), reason?: string): Promise<void> {
  requireCoordinator(ctx, "verifies a sheet");
  const e = await openEntry(ctx, entryId);
  if (!e.sheetFileKey) throw new InputProblem("Upload the signed scan first.");
  if (result === "matched" && !e.actionTaken) throw new InputProblem("The sheet has no Action Taken.");
  await ctx.db.transaction(async (tx) => {
    await tx
      .update(evaluationEntry)
      .set({ sheetMatch: result, verifiedAt: result === "matched" ? now : null })
      .where(eq(evaluationEntry.id, entryId));
    // R7d.15: no column holds the reason of a mismatch. The append-only audit record keeps it (BR-19).
    const why = result === "mismatch" ? reason?.trim() : undefined;
    await recordAudit({ db: tx, actor: ctx.actor }, { action: `sheet.${result}`, targetTable: "evaluation_entry", targetId: entryId, ...(why ? { detail: { reason: why } } : {}) });
  });
  if (result !== "matched") return;
  // A6 (BR-11): the results open when the last expected sheet is verified. The email names no verdict (FR-NTF-03).
  const { attempt, mctx } = await loadAttempt(ctx, e.defenseAttemptId);
  const sheets = await ctx.db.select().from(evaluationEntry).where(eq(evaluationEntry.defenseAttemptId, attempt.id));
  if (resultsVisible(await expectedEvaluatorsFor(ctx.db, mctx, attempt.id), sheets)) {
    await emitSafely(ctx, "A6", { thesisId: mctx.thesis.id, milestone: mctx.code }, { link: appLink("/login"), targetTable: "defense_attempt", targetId: attempt.id });
  }
}

// ---- Verdict, held, Minutes, close ----

async function requireVerdictSeat(ctx: DataContext, mctx: MilestoneContext): Promise<void> {
  // INV-15: the Lead Panel Member (Milestones 1 and 2) or the Panel Chair (Milestone 3).
  const need = mctx.code === "final" ? "panel_chair" : "lead_panel_member";
  if (ctx.actor.role !== "panel_member" || !mctx.committeeId) throw new AccessDeniedError("only the Lead Panel Member or the Panel Chair records the verdict");
  const [seat] = await ctx.db
    .select({ designation: committeeMember.designation })
    .from(committeeMember)
    .where(
      and(eq(committeeMember.committeeId, mctx.committeeId), eq(committeeMember.memberUserId, ctx.actor.userId), eq(committeeMember.status, "accepted")),
    );
  if (seat?.designation !== need) throw new AccessDeniedError(`only the ${need === "panel_chair" ? "Panel Chair" : "Lead Panel Member"} records the verdict`);
}

/**
 * FR-DEF-07, INV-15, BR-17: the collective verdict, on or after the defense date. The result lists each
 * member whose Action Taken differs. A warning never blocks. The Lead Panel Member or the Panel Chair can
 * record the verdict again until the defense is held. Each change has an audit row.
 */
export async function recordVerdict(
  ctx: DataContext,
  milestoneId: string,
  verdict: Verdict,
  now: Date = new Date(),
): Promise<{ warnings: { memberUserId: string; actionTaken: Verdict }[] }> {
  const mctx = await loadMilestone(ctx, milestoneId);
  await requireVerdictSeat(ctx, mctx);
  if (mctx.milestone.status !== "DEFENSE_SCHEDULED") throw new InputProblem("The verdict is for a scheduled defense.");
  const a = await latestAttempt(ctx.db, milestoneId);
  if (!a?.scheduledStartAt) throw new InputProblem("The defense has no date.");
  if (pstDate(now) < pstDate(a.scheduledStartAt)) throw new InputProblem("The verdict is for the defense date or later.");
  await ctx.db.transaction(async (tx) => {
    await tx
      .update(defenseAttempt)
      .set({ verdict, verdictByUserId: ctx.actor.userId, verdictAt: now })
      .where(eq(defenseAttempt.id, a.id));
    await recordAudit({ db: tx, actor: ctx.actor }, { action: "defense.verdict", targetTable: "defense_attempt", targetId: a.id, detail: { verdict } });
  });
  const entries = await ctx.db.select().from(evaluationEntry).where(eq(evaluationEntry.defenseAttemptId, a.id));
  return { warnings: actionTakenWarnings(verdict, entries) };
}

/**
 * INV-15, FR-WFL-09: the Lead Panel Member or the Panel Chair marks the defense held. A Disapproved
 * verdict sends the milestone back to DRAFT at once, with the manuscript unlocked, so a new attempt can follow.
 */
export async function markDefenseHeld(ctx: DataContext, milestoneId: string): Promise<{ backToDraft: boolean }> {
  const mctx = await loadMilestone(ctx, milestoneId);
  await requireVerdictSeat(ctx, mctx);
  return ctx.db.transaction(async (tx) => {
    const txCtx = { db: tx, actor: ctx.actor };
    const a = await latestAttempt(tx, milestoneId);
    if (!a) throw new InputProblem("The defense has no attempt.");
    await transitionMilestone(txCtx, milestoneId, "DEFENSE_HELD");
    await tx.update(defenseAttempt).set({ status: "held" }).where(eq(defenseAttempt.id, a.id));
    if (a.verdict === "disapproved") {
      await disapproveToDraft(txCtx, milestoneId);
      return { backToDraft: true };
    }
    return { backToDraft: false };
  });
}

/**
 * FR-DEF-09: the Coordinator issues the Minutes of one attempt after the defense is held. The attempt can
 * belong to a Disapproved defense that is back in DRAFT (FR-DEF-12). A second issue is refused (BR-19).
 */
export async function issueMinutes(ctx: DataContext, attemptId: string, body: string, now: Date = new Date()): Promise<void> {
  requireCoordinator(ctx, "issues the Minutes");
  const { attempt } = await loadAttempt(ctx, attemptId);
  const text = body.trim();
  if (!text) throw new InputProblem("Write the Minutes first.");
  if (attempt.status !== "held") throw new InputProblem("The Minutes follow a held defense.");
  await ctx.db.transaction(async (tx) => {
    const [found] = await tx.select().from(minutes).where(eq(minutes.defenseAttemptId, attempt.id));
    if (found?.issuedAt) throw new InputProblem("The Minutes are issued already.");
    if (found) await tx.update(minutes).set({ body: text, issuedAt: now, issuedByUserId: ctx.actor.userId }).where(eq(minutes.id, found.id));
    else await tx.insert(minutes).values({ defenseAttemptId: attempt.id, body: text, issuedAt: now, issuedByUserId: ctx.actor.userId });
    await recordAudit({ db: tx, actor: ctx.actor }, { action: "minutes.issue", targetTable: "defense_attempt", targetId: attempt.id });
  });
}

/** FR-DEF-10, INV-16: the Coordinator closes the defense. The rule table checks the sheets, the Minutes and the documents. */
export async function closeDefense(ctx: DataContext, milestoneId: string, now: Date = new Date()): Promise<void> {
  requireCoordinator(ctx, "closes a defense");
  const mctx = await loadMilestone(ctx, milestoneId);
  await ctx.db.transaction(async (tx) => {
    const a = await latestAttempt(tx, milestoneId);
    if (!a) throw new InputProblem("The defense has no attempt.");
    await transitionMilestone({ db: tx, actor: ctx.actor }, milestoneId, "CLOSED");
    await tx.update(defenseAttempt).set({ status: "closed", closedAt: now }).where(eq(defenseAttempt.id, a.id));
    // FR-WFL-01: Milestone 3 opens when Milestone 2 is CLOSED.
    if (mctx.code === "pre_final") await openMilestone({ db: tx, actor: ctx.actor }, mctx.thesis.id, "final");
  });
}

// ---- Printed copies (FR-DEF-04, BR-09) ----

export type PrintedCopyStatus = {
  /** Printed copies are due `printed_copies_due_days` before the defense date (PST date). */
  dueDate: string | null;
  expectedCount: number;
  receipt: typeof printedCopyReceipt.$inferSelect | null;
  /** BR-09: a late or missing receipt is a warning only (BR-17). */
  late: boolean;
};

/** The day the printed copies are due: the template's days before the defense (BR-09, FR-DEF-04). */
export function printedCopiesDueDate(startsAt: Date, daysBefore: number | undefined): PstDate {
  return addDays(pstDate(startsAt), -(daysBefore ?? 7));
}

export async function printedCopyStatus(ctx: DataContext, attemptId: string, now: Date = new Date()): Promise<PrintedCopyStatus> {
  const { attempt, mctx } = await loadAttempt(ctx, attemptId);
  const [v] = await ctx.db.select().from(templateVersion).where(eq(templateVersion.id, mctx.milestone.templateVersionId));
  const [receipt] = await ctx.db.select().from(printedCopyReceipt).where(eq(printedCopyReceipt.defenseAttemptId, attemptId));
  const dueDate = attempt.scheduledStartAt ? printedCopiesDueDate(attempt.scheduledStartAt, v?.printedCopiesDueDays) : null;
  const doctoral = mctx.degreeLevel === "doctoral";
  const receivedOn = receipt ? pstDate(receipt.receivedAt) : null;
  return {
    dueDate,
    expectedCount: (doctoral ? v?.printedCopiesDoctoral : v?.printedCopiesMasters) ?? 0,
    receipt: receipt ?? null,
    late: dueDate !== null && (receivedOn ? receivedOn > dueDate : pstDate(now) > dueDate),
  };
}

/** FR-DEF-04: the Coordinator records the receipt of the printed copies. A warning for a late receipt never blocks (BR-17). */
export async function recordPrintedCopies(ctx: DataContext, attemptId: string, copyCount: number, now: Date = new Date()): Promise<void> {
  requireCoordinator(ctx, "records printed copies");
  const { attempt } = await loadAttempt(ctx, attemptId);
  if (!Number.isInteger(copyCount) || copyCount <= 0) throw new InputProblem("Enter the number of copies, one or more.");
  if (!isOpen(attempt)) throw new InputProblem("The defense is not open for printed copies.");
  await ctx.db.transaction(async (tx) => {
    const [found] = await tx.select().from(printedCopyReceipt).where(eq(printedCopyReceipt.defenseAttemptId, attemptId));
    if (found?.matchResult === "matched") throw new InputProblem("The copies are checked already.");
    if (found) await tx.update(printedCopyReceipt).set({ copyCount, receivedAt: now, matchResult: "pending" }).where(eq(printedCopyReceipt.id, found.id));
    else await tx.insert(printedCopyReceipt).values({ defenseAttemptId: attemptId, copyCount, receivedAt: now });
    await recordAudit({ db: tx, actor: ctx.actor }, { action: "printed.receive", targetTable: "defense_attempt", targetId: attemptId, detail: { copyCount } });
  });
}

/** FR-DEF-04, FR-DEF-09: the Coordinator checks the printed copies against the locked manuscript. */
export async function checkPrintedCopies(ctx: DataContext, attemptId: string, result: "matched" | "mismatch"): Promise<void> {
  requireCoordinator(ctx, "checks printed copies");
  const { attempt } = await loadAttempt(ctx, attemptId);
  if (!isOpen(attempt)) throw new InputProblem("The defense is not open for printed copies.");
  const [found] = await ctx.db.select().from(printedCopyReceipt).where(eq(printedCopyReceipt.defenseAttemptId, attemptId));
  if (!found) throw new InputProblem("Record the receipt of the copies first.");
  await ctx.db.transaction(async (tx) => {
    await tx.update(printedCopyReceipt).set({ matchResult: result }).where(eq(printedCopyReceipt.id, found.id));
    await recordAudit({ db: tx, actor: ctx.actor }, { action: `printed.${result}`, targetTable: "defense_attempt", targetId: attemptId });
  });
}

// ---- The Defense Day page (A5, P4) ----

async function isVerdictSeat(ctx: DataContext, mctx: MilestoneContext): Promise<boolean> {
  const need = mctx.code === "final" ? "panel_chair" : "lead_panel_member";
  if (ctx.actor.role !== "panel_member" || !mctx.committeeId) return false;
  const [seat] = await ctx.db
    .select({ designation: committeeMember.designation })
    .from(committeeMember)
    .where(and(eq(committeeMember.committeeId, mctx.committeeId), eq(committeeMember.memberUserId, ctx.actor.userId), eq(committeeMember.status, "accepted")));
  return seat?.designation === need;
}

/**
 * FR-DEF-05, FR-DEF-06, FR-DEF-07: what the Defense Day page of one attempt needs: the form, the rubric, the own sheet,
 * and the reason each action is blocked (BR-18). It reads only. The page for the Adviser (A5) and the Panel Member (P4) are one.
 */
/** The latest of the sheet saves and the verdict time (R7d.4). */
function lastChange(sheets: readonly { updatedAt: Date }[], verdictAt: Date | null): Date | null {
  let last: Date | null = verdictAt;
  for (const e of sheets) if (!last || e.updatedAt > last) last = e.updatedAt;
  return last;
}

export async function defensePage(ctx: DataContext, attemptId: string, now: Date = new Date()) {
  const { attempt, mctx } = await loadAttempt(ctx, attemptId);
  const form = evaluationFormFor(mctx.code);
  const expected = await expectedEvaluatorsFor(ctx.db, mctx, attempt.id);
  const rubric = await ctx.db
    .select({ id: rubricIndicator.id, code: rubricIndicator.code, label: rubricIndicator.label, weightPct: rubricIndicator.weightPct })
    .from(rubricIndicator)
    .where(eq(rubricIndicator.templateVersionId, mctx.milestone.templateVersionId))
    .orderBy(asc(rubricIndicator.code));
  const [entry] = await ctx.db
    .select()
    .from(evaluationEntry)
    .where(and(eq(evaluationEntry.defenseAttemptId, attempt.id), eq(evaluationEntry.memberUserId, ctx.actor.userId)));
  const scores = entry ? await ctx.db.select().from(evaluationScore).where(eq(evaluationScore.evaluationEntryId, entry.id)) : [];
  const comments = entry ? await ctx.db.select().from(evaluationComment).where(eq(evaluationComment.evaluationEntryId, entry.id)) : [];
  const isEvaluator = expected.includes(ctx.actor.userId);

  let editBlock: string | null = null;
  if (!isEvaluator) editBlock = "You do not complete a sheet for this defense.";
  else if (!isOpen(attempt)) editBlock = "The defense is not open for sheets.";
  else {
    const d = checkSheetEdit({
      actorUserId: ctx.actor.userId,
      memberUserId: ctx.actor.userId,
      expected,
      scheduledStartAt: attempt.scheduledStartAt,
      verifiedAt: entry?.verifiedAt ?? null,
      now,
    });
    if (!d.ok) editBlock = d.reason;
  }

  const verdictSeat = await isVerdictSeat(ctx, mctx);
  let verdictBlock: string | null = null;
  if (mctx.milestone.status !== "DEFENSE_SCHEDULED") verdictBlock = "The verdict is for a scheduled defense.";
  else if (!attempt.scheduledStartAt || pstDate(now) < pstDate(attempt.scheduledStartAt)) verdictBlock = "The verdict is for the defense date or later.";
  let heldBlock: string | null = null;
  if (verdictSeat) {
    const d = await checkTransition(ctx, mctx.milestone.id, "DEFENSE_HELD");
    if (!d.ok) heldBlock = d.reason;
  }
  const sheets = await ctx.db.select().from(evaluationEntry).where(eq(evaluationEntry.defenseAttemptId, attempt.id));
  // BR-11: a Student sees the verdict only when every expected sheet is verified, as in `listAttempts`.
  const hideVerdict = ctx.actor.role === "student" && !resultsVisible(expected, sheets);
  // R6.9 (FR-DEF-07, BR-17): the verdict panel lists each expected member. R7a D-1 (FR-DEF-11, UX-P-07a): the Student
  // of this thesis (checked by loadAttempt) reads the same rows on S5, only with the results (BR-11).
  const membersShown = verdictSeat || (ctx.actor.role === "student" && !hideVerdict);
  const members = membersShown ? await verdictMembers(ctx.db, mctx, expected, sheets, attempt.verdict) : [];
  const [pr] = await ctx.db.select({ id: submissionPr.id }).from(submissionPr).where(eq(submissionPr.milestoneInstanceId, mctx.milestone.id));
  // R7c D-11 (UX-P-07c): the P4 identity line and the substitute banner, after the access check of `loadAttempt`, so
  // the page does not depend on manuscript access (a Panel Member's access can end, BR-21).
  const [who] = await ctx.db
    .select({ title: thesisInstance.title, student: appUser.fullName, degreeLevel: thesisInstance.degreeLevel })
    .from(thesisInstance)
    .innerJoin(appUser, eq(appUser.id, thesisInstance.studentUserId))
    .where(eq(thesisInstance.id, mctx.milestone.thesisInstanceId));
  const [sub] = await ctx.db
    .select({ id: defenseSubstitute.id })
    .from(defenseSubstitute)
    .where(and(eq(defenseSubstitute.defenseAttemptId, attempt.id), eq(defenseSubstitute.substituteUserId, ctx.actor.userId)));
  return {
    identity: { title: who?.title ?? null, student: who?.student ?? "", degreeLevel: who?.degreeLevel ?? "masters" },
    isSubstitute: !!sub,
    /** R7d.4 (FR-DEF-07): the latest sheet save or verdict of this attempt, for "Updated hh:mm". Null before any. */
    lastChangeAt: lastChange(sheets, hideVerdict ? null : attempt.verdictAt),
    attempt: hideVerdict ? { ...attempt, verdict: null, verdictByUserId: null, verdictAt: null } : attempt,
    milestone: { id: mctx.milestone.id, code: mctx.code, status: mctx.milestone.status },
    /** The Submission PR of the milestone, for the "Manuscript and comments" tab at the Final (FR-DEF-05). */
    prId: pr?.id ?? null,
    form,
    rubric,
    isEvaluator,
    own: entry
      ? {
          entry,
          scores: Object.fromEntries(scores.map((x) => [x.rubricIndicatorId, Number(x.score)])) as Record<string, number>,
          comments: Object.fromEntries(comments.map((c) => [c.section, c.body])) as Record<string, string>,
        }
      : null,
    editBlock,
    verdictSeat,
    verdictBlock,
    heldBlock,
    // BR-17: a warning only. Only the seat that records the verdict sees it.
    warnings: verdictSeat ? actionTakenWarnings(attempt.verdict, sheets) : [],
    sheetsSaved: sheets.length,
    sheetsExpected: expected.length,
    /** The verdict seat (R6.9), and the Student after every sheet is verified (R7a D-1, BR-11): each expected member with the total (plain sum, BR-15) and Action Taken. */
    members,
  };
}

const DESIGNATION = { lead_panel_member: "Lead Panel Member", panel_chair: "Panel Chair", none: "Panel Member" } as const;

export type VerdictMemberRow = {
  userId: string;
  name: string;
  designation: string;
  /** null: no sheet saved yet (a flag on the screen, never a block: BR-17). */
  total: number | null;
  actionTaken: Verdict | null;
  /** FR-DEF-07: the Action Taken differs from the recorded verdict. */
  differs: boolean;
};

async function verdictMembers(
  db: DataContext["db"],
  mctx: MilestoneContext,
  expected: string[],
  sheets: (typeof evaluationEntry.$inferSelect)[],
  verdict: Verdict | null,
): Promise<VerdictMemberRow[]> {
  if (expected.length === 0) return [];
  const users = await db.select({ id: appUser.id, name: appUser.fullName }).from(appUser).where(inArray(appUser.id, expected));
  const seats = mctx.committeeId
    ? await db
        .select({ userId: committeeMember.memberUserId, designation: committeeMember.designation })
        .from(committeeMember)
        .where(and(eq(committeeMember.committeeId, mctx.committeeId), inArray(committeeMember.memberUserId, expected)))
    : [];
  const ids = sheets.map((e) => e.id);
  const scores = ids.length ? await db.select().from(evaluationScore).where(inArray(evaluationScore.evaluationEntryId, ids)) : [];
  return expected.map((userId) => {
    const entry = sheets.find((e) => e.memberUserId === userId);
    const mine = entry ? scores.filter((x) => x.evaluationEntryId === entry.id).map((x) => ({ indicatorId: x.rubricIndicatorId, score: Number(x.score) })) : [];
    const actionTaken = entry?.actionTaken ?? null;
    return {
      userId,
      name: users.find((u) => u.id === userId)?.name ?? "Unknown member",
      designation: userId === mctx.thesis.adviserUserId ? "Adviser" : DESIGNATION[seats.find((x) => x.userId === userId)?.designation ?? "none"],
      total: mine.length ? rubricTotal(mine) : null,
      actionTaken,
      differs: verdict !== null && actionTaken !== null && actionTaken !== verdict,
    };
  });
}

// ---- Read ----

export type AttemptView = {
  attempt: Attempt;
  /** BR-11: the Student sees verdict, sheets and Minutes only when every expected sheet is verified. */
  resultsVisible: boolean;
  entries: (typeof evaluationEntry.$inferSelect & { total: number | null })[];
  minutes: { body: string; issuedAt: Date } | null;
  warnings: { memberUserId: string; actionTaken: Verdict }[];
};

/**
 * FR-DEF-11, FR-DEF-12, BR-11, BR-15: every attempt with its date, room, verdict, sheets and Minutes.
 * The Coordinator sees all. A Student sees results when every expected sheet is verified. An evaluator
 * sees their own sheet and the verdict. The total is the plain sum, never a grade.
 */
export async function listAttempts(ctx: DataContext, milestoneId: string): Promise<AttemptView[]> {
  const mctx = await loadMilestone(ctx, milestoneId);
  const { role, userId } = ctx.actor;
  const attempts = await ctx.db
    .select()
    .from(defenseAttempt)
    .where(eq(defenseAttempt.milestoneInstanceId, milestoneId))
    .orderBy(asc(defenseAttempt.attemptNo));
  // Issue #97: the attempts, and the independent reads of each one, run together. `loadMilestone` is the access check.
  return Promise.all(attempts.map(async (attempt): Promise<AttemptView> => {
    const [all, expected, [m]] = await Promise.all([
      ctx.db.select().from(evaluationEntry).where(eq(evaluationEntry.defenseAttemptId, attempt.id)),
      expectedEvaluatorsFor(ctx.db, mctx, attempt.id),
      ctx.db.select().from(minutes).where(eq(minutes.defenseAttemptId, attempt.id)),
    ]);
    const visible = resultsVisible(expected, all);
    const shown =
      role === "coordinator" ? all : role === "student" ? (visible ? all : []) : all.filter((e) => e.memberUserId === userId);
    const ids = shown.map((e) => e.id);
    const scores = ids.length ? await ctx.db.select().from(evaluationScore).where(inArray(evaluationScore.evaluationEntryId, ids)) : [];
    const minutesShown = m?.issuedAt && (role !== "student" || visible) ? { body: m.body, issuedAt: m.issuedAt } : null;
    const verdictShown = role === "student" && !visible ? { ...attempt, verdict: null, verdictByUserId: null, verdictAt: null } : attempt;
    return {
      attempt: verdictShown,
      resultsVisible: visible,
      entries: shown.map((e) => {
        const mine = scores.filter((s) => s.evaluationEntryId === e.id).map((s) => ({ indicatorId: s.rubricIndicatorId, score: Number(s.score) }));
        return { ...e, total: mine.length ? rubricTotal(mine) : null };
      }),
      minutes: minutesShown,
      warnings: role === "coordinator" || role === "panel_member" ? actionTakenWarnings(attempt.verdict, all) : [],
    };
  }));
}

// The next attempt number is also the count of attempts so far plus one (FR-DEF-12).
export async function attemptCount(ctx: DataContext, milestoneId: string): Promise<number> {
  await loadMilestone(ctx, milestoneId);
  const [r] = await ctx.db.select({ n: max(defenseAttempt.attemptNo) }).from(defenseAttempt).where(eq(defenseAttempt.milestoneInstanceId, milestoneId));
  return r?.n ?? 0;
}
