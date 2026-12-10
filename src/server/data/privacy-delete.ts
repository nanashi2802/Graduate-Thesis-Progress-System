// The database part of an approved deletion (FR-PRV-05, FR-PRV-06, BR-19, INV-08, issue #130). Server only.
// Rules: `src/server/domain/privacy-rules.ts`. Files and Neon Auth are outside the database: this function
// returns what is left to do (`pendingFiles`, `authUserId`), and the log row says so (`outcome`).
import "server-only";
import { and, desc, eq, inArray, isNull, lte, or, sql } from "drizzle-orm";
import { DELETE_WAIT_DAYS, isDeleteAllowed, deleteAllowedFrom } from "@/server/domain/privacy";
import { DELETED_TEXT, deletedEmail, deletedName } from "@/server/domain/privacy-rules";
import { formatPhtDate } from "@/lib/date";
import type { DataContext } from "./access";
import { recordAudit } from "./audit";
import { InputProblem } from "./coordinator";
import type { Db } from "./db";
import type { PrivacyRequestInput, RemoveAuthUser } from "./privacy";
import { keepACoordinator, requirePrivacyActor } from "./privacy-guard";
import { recordPrivacyRequest } from "./privacy-log";
import {
  appUser, booking, consultationLogEntry, critiqueThread, defenseAttempt, documentComment, documentFile, documentRecord,
  evaluationComment, evaluationEntry, manuscriptCommit, milestoneInstance, minutes, notificationPreference, revisionItem,
  privacyRequest, slot, submissionPr, threadReply, thesisInstance, type PrivacyOutcome,
} from "./schema";

export type DeleteResult = {
  /** True when an earlier run already made the account anonymous. This run changed no row. */
  alreadyDeleted: boolean;
  /** Rows that this run changed or removed. */
  rowsChanged: number;
  /** The stored files that must leave storage (unfinished thesis only). Empty when none, or when they are gone. */
  pendingFiles: string[];
  /** The Neon Auth user to remove, or null. */
  authUserId: string | null;
};

const ids = <T extends { id: string }>(rows: T[]) => rows.map((r) => r.id);
// Runs a read or write for a list of ids, or gives nothing for an empty list (`inArray` needs at least one id).
const none = <T,>(list: string[], run: (l: string[]) => Promise<T[]>) => (list.length ? run(list) : Promise.resolve([] as T[]));

// The thesis of a Student, and whether it is cleared (Milestone 3 is CLEARED).
async function thesisOf(db: Db, userId: string) {
  const [thesis] = await db.select({ id: thesisInstance.id }).from(thesisInstance).where(eq(thesisInstance.studentUserId, userId));
  if (!thesis) return null;
  const [final] = await db
    .select({ status: milestoneInstance.status })
    .from(milestoneInstance)
    .where(and(eq(milestoneInstance.thesisInstanceId, thesis.id), eq(milestoneInstance.milestoneCode, "final")));
  return { id: thesis.id, cleared: final?.status === "CLEARED" };
}

// Every id that the clear steps and the file list need, for one thesis.
async function reach(db: Db, thesisId: string) {
  const milestones = ids(await db.select({ id: milestoneInstance.id }).from(milestoneInstance).where(eq(milestoneInstance.thesisInstanceId, thesisId)));
  const prs = ids(await none(milestones, (m) => db.select({ id: submissionPr.id }).from(submissionPr).where(inArray(submissionPr.milestoneInstanceId, m))));
  const commits = await none(prs, (p) => db.select({ id: manuscriptCommit.id, key: manuscriptCommit.fileKey }).from(manuscriptCommit).where(inArray(manuscriptCommit.submissionPrId, p)));
  const records = ids(await none(milestones, (m) => db.select({ id: documentRecord.id }).from(documentRecord).where(inArray(documentRecord.milestoneInstanceId, m))));
  const files = await none(records, (r) => db.select({ id: documentFile.id, key: documentFile.fileKey }).from(documentFile).where(inArray(documentFile.documentRecordId, r)));
  const attempts = ids(await none(milestones, (m) => db.select({ id: defenseAttempt.id }).from(defenseAttempt).where(inArray(defenseAttempt.milestoneInstanceId, m))));
  const entries = await none(attempts, (a) => db.select({ id: evaluationEntry.id, key: evaluationEntry.sheetFileKey }).from(evaluationEntry).where(inArray(evaluationEntry.defenseAttemptId, a)));
  const threads = ids(await none(ids(commits), (c) => db.select({ id: critiqueThread.id }).from(critiqueThread).where(inArray(critiqueThread.commitId, c))));
  return { milestones, commits, files, attempts, entries, threads };
}

// The stored files of an unfinished thesis, from the rows that stay (INV-08). A cleared thesis keeps its files.
export async function pendingFilesOf(db: Db, userId: string): Promise<string[]> {
  const thesis = await thesisOf(db, userId);
  if (!thesis || thesis.cleared) return [];
  const r = await reach(db, thesis.id);
  return [...r.commits.map((c) => c.key), ...r.files.map((f) => f.key), ...r.entries.map((e) => e.key).filter((k): k is string => !!k)];
}

// The typed text of an unfinished thesis (the `clear` rules). Returns the number of rows changed.
async function clearThesisText(tx: Db, thesisId: string): Promise<number> {
  const r = await reach(tx, thesisId);
  const count = async (rows: Promise<unknown[]>) => (await rows).length;
  let n = 0;
  n += await count(tx.update(thesisInstance).set({ title: null, comprehensiveExamDate: null }).where(eq(thesisInstance.id, thesisId)).returning({ id: thesisInstance.id }));
  n += await count(none(r.milestones, (m) => tx.update(milestoneInstance).set({ returnReason: sql`case when ${milestoneInstance.returnReason} is null then null else ${DELETED_TEXT} end` }).where(inArray(milestoneInstance.id, m)).returning({ id: milestoneInstance.id })));
  n += await count(none(r.threads, (t) => tx.update(critiqueThread).set({ body: DELETED_TEXT }).where(inArray(critiqueThread.id, t)).returning({ id: critiqueThread.id })));
  n += await count(none(r.threads, (t) => tx.update(threadReply).set({ body: DELETED_TEXT }).where(inArray(threadReply.critiqueThreadId, t)).returning({ id: threadReply.id })));
  const commitIds = r.commits.map((c) => c.id);
  const fileIds = r.files.map((f) => f.id);
  const target = [commitIds.length ? inArray(documentComment.commitId, commitIds) : undefined, fileIds.length ? inArray(documentComment.documentFileId, fileIds) : undefined].filter((x) => x !== undefined);
  if (target.length) n += await count(tx.update(documentComment).set({ body: DELETED_TEXT }).where(or(...target)).returning({ id: documentComment.id }));
  n += await count(tx.update(booking).set({ agenda: null }).where(eq(booking.thesisInstanceId, thesisId)).returning({ id: booking.id }));
  n += await count(none(r.milestones, (m) => tx.update(consultationLogEntry).set({ placeOrPlatform: null, topic: null, recommendations: null }).where(inArray(consultationLogEntry.milestoneInstanceId, m)).returning({ id: consultationLogEntry.id })));
  n += await count(none(r.attempts, (a) => tx.update(defenseAttempt).set({ roomOrLink: null }).where(inArray(defenseAttempt.id, a)).returning({ id: defenseAttempt.id })));
  n += await count(none(ids(r.entries), (e) => tx.update(evaluationComment).set({ body: DELETED_TEXT }).where(inArray(evaluationComment.evaluationEntryId, e)).returning({ id: evaluationComment.evaluationEntryId })));
  n += await count(none(r.attempts, (a) => tx.update(minutes).set({ body: DELETED_TEXT }).where(inArray(minutes.defenseAttemptId, a)).returning({ id: minutes.id })));
  n += await count(none(r.attempts, (a) => tx.update(revisionItem).set({ body: DELETED_TEXT }).where(inArray(revisionItem.defenseAttemptId, a)).returning({ id: revisionItem.id })));
  return n;
}

/**
 * FR-PRV-05: make a blocked account anonymous and clear its typed text. The final, approved step of a privacy request.
 * `typedEmail` is what the Coordinator typed to confirm. A second call on a deleted account changes nothing.
 */
export async function deleteUserData(
  ctx: DataContext,
  userId: string,
  request: PrivacyRequestInput,
  typedEmail: string,
  now: Date = new Date(),
): Promise<DeleteResult> {
  const subject = await requirePrivacyActor(ctx, userId, "delete");
  if (subject.anonymizedAt) {
    return { alreadyDeleted: true, rowsChanged: 0, pendingFiles: await pendingFilesOf(ctx.db, userId), authUserId: subject.authUserId };
  }
  if (subject.notInUseReason !== "privacy_block" || !subject.notInUseAt) {
    throw new InputProblem("Block this account first. A deletion follows a privacy block.");
  }
  if (!isDeleteAllowed(subject.notInUseAt, now)) {
    throw new InputProblem(`You can delete this account from ${formatPhtDate(deleteAllowedFrom(subject.notInUseAt))}. The waiting period has not ended.`);
  }
  if (typedEmail.trim().toLowerCase() !== subject.email) throw new InputProblem("The email address you typed does not match this account.");

  const pendingFiles = await pendingFilesOf(ctx.db, userId);
  const outcome: PrivacyOutcome = pendingFiles.length > 0 ? "files_pending" : subject.authUserId ? "auth_pending" : "done";
  const rowsChanged = await ctx.db.transaction(async (tx) => {
    // The guard read before this transaction. Check again here (agent-r note 1 on #141).
    await keepACoordinator(tx, ctx.actor.userId, userId);
    let n = 0;
    const thesis = subject.role === "student" ? await thesisOf(tx, userId) : null;
    if (thesis && !thesis.cleared) n += await clearThesisText(tx, thesis.id);
    n += (await tx.delete(notificationPreference).where(eq(notificationPreference.userId, userId)).returning({ id: notificationPreference.userId })).length;
    n += (await tx.update(slot).set({ meetingLink: null }).where(eq(slot.ownerUserId, userId)).returning({ id: slot.id })).length;
    const anonymous = await tx
      .update(appUser)
      .set({ fullName: deletedName(userId), email: deletedEmail(userId), anonymizedAt: now })
      // Still blocked by a privacy request, with the wait over, and not deleted yet. An Unblock or a second Delete at
      // the same moment may have changed the row since the guard read it (agent-r notes on 39188ec and 3282da5).
      .where(
        and(
          eq(appUser.id, userId),
          isNull(appUser.anonymizedAt),
          eq(appUser.notInUseReason, "privacy_block"),
          lte(appUser.notInUseAt, new Date(now.getTime() - DELETE_WAIT_DAYS * 24 * 60 * 60 * 1000)),
        ),
      )
      .returning({ id: appUser.id });
    if (anonymous.length === 0) {
      // This transaction rolls back. A new press finishes the open steps of a deletion that won.
      const [cur] = await tx.select({ anonymizedAt: appUser.anonymizedAt }).from(appUser).where(eq(appUser.id, userId));
      throw new InputProblem(
        cur?.anonymizedAt ? "This account is already deleted. Press Delete again to finish." : "This account is no longer blocked. Block it first. A deletion follows a privacy block.",
      );
    }
    n += anonymous.length;
    await recordAudit({ db: tx, actor: ctx.actor }, { action: "privacy.delete", targetTable: "app_user", targetId: userId });
    await recordPrivacyRequest(tx, { ...request, kind: "delete", subjectUserId: userId, actorUserId: ctx.actor.userId, outcome, itemCount: n });
    return n;
  });
  return { alreadyDeleted: false, rowsChanged, pendingFiles, authUserId: subject.authUserId };
}

// ---- The steps outside the database (FR-PRV-05, issue #130) ----
// Order: database, then files, then Neon Auth. The latest `delete` row of the log is the state:
// files_pending (files and sign-in open), auth_pending (sign-in open), done. A second call finishes what is open.

export type DeletionPorts = {
  /** `deleteStoredFile` in src/server/files/storage.ts. Idempotent. */
  deleteFile: (key: string) => Promise<void>;
  /** `neonRemoveAuthUser` in src/server/auth/admin.ts. Idempotent. */
  removeAuthUser: RemoveAuthUser;
};

export const FILES_NOT_REMOVED = (n: number) =>
  `The account is deleted in the database, but ${n} stored file${n === 1 ? "" : "s"} did not leave storage. Press Delete again to finish.`;
export const AUTH_NOT_REMOVED =
  "The account is deleted in the database and the files are gone, but the sign-in was not removed. Press Delete again to finish, or tell the owner.";
export const DELETE_DONE = "Deleted. The account is anonymous, the typed text and the stored files are gone, and the sign-in is removed. Nobody can undo this.";

async function latestDeleteOutcome(db: Db, userId: string): Promise<PrivacyOutcome | null> {
  const [row] = await db
    .select({ outcome: privacyRequest.outcome })
    .from(privacyRequest)
    .where(and(eq(privacyRequest.subjectUserId, userId), eq(privacyRequest.kind, "delete")))
    .orderBy(desc(privacyRequest.createdAt))
    .limit(1);
  return row?.outcome ?? null;
}

/**
 * The whole deletion: the database part, then the files, then Neon Auth. A failed outside step throws a message
 * for the Coordinator and leaves a state that a second call finishes. Each step that finishes is logged (counts only).
 */
export async function deleteUser(
  ctx: DataContext,
  userId: string,
  request: PrivacyRequestInput,
  typedEmail: string,
  ports: DeletionPorts,
  now: Date = new Date(),
): Promise<void> {
  const base = await deleteUserData(ctx, userId, request, typedEmail, now);
  let state = (await latestDeleteOutcome(ctx.db, userId)) ?? "done";
  // Each finished outside step writes its audit row and its log row together (agent-r note 2 on #141).
  const log = (outcome: PrivacyOutcome, itemCount: number, change?: (tx: Db) => Promise<unknown>) =>
    ctx.db.transaction(async (tx) => {
      await change?.(tx);
      await recordAudit({ db: tx, actor: ctx.actor }, { action: "privacy.delete_finish", targetTable: "app_user", targetId: userId });
      await recordPrivacyRequest(tx, { ...request, kind: "delete", subjectUserId: userId, actorUserId: ctx.actor.userId, outcome, itemCount });
    });

  if (state === "files_pending") {
    let failed = 0;
    for (const key of base.pendingFiles) {
      try {
        await ports.deleteFile(key);
      } catch {
        failed += 1;
      }
    }
    if (failed > 0) throw new InputProblem(FILES_NOT_REMOVED(failed));
    state = base.authUserId ? "auth_pending" : "done";
    await log(state, base.pendingFiles.length);
  }
  if (state === "auth_pending") {
    if (base.authUserId) {
      try {
        await ports.removeAuthUser(base.authUserId);
      } catch (e) {
        if (e instanceof InputProblem) throw e;
        throw new InputProblem(AUTH_NOT_REMOVED);
      }
    }
    state = "done";
    // The Neon Auth id leaves the row in the same transaction as the log row that says "done".
    await log("done", base.authUserId ? 1 : 0, base.authUserId ? (tx) => tx.update(appUser).set({ authUserId: null }).where(eq(appUser.id, userId)) : undefined);
  }
}
