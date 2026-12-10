// Block and unblock a person's data (FR-PRV-04, FR-PRV-06, BR-18, issue #129). Server only.
// Each action runs the guard first. The change, the audit row and the request log row commit together.
import "server-only";
import { and, desc, eq, isNull } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { DataContext } from "./access";
import { recordAudit } from "./audit";
import { InputProblem, requireCoordinator } from "./coordinator";
import { keepACoordinator, requirePrivacyActor } from "./privacy-guard";
import { recordPrivacyRequest } from "./privacy-log";
import { appUser, privacyRequest, thesisInstance, type AppUser, type IdentityCheck, type PrivacyKind, type PrivacyOutcome, type ThesisInstance } from "./schema";

// The facts of the request that the Coordinator wrote down. Codes and a date only (INV-35).
export type PrivacyRequestInput = { receivedOn: string; identityCheck: IdentityCheck; approvalRef: string };

// Ends the open Neon Auth sessions of a user. A fake in tests (`neonEndSessions` in src/server/auth/admin.ts).
export type EndAuthSessions = (authUserId: string) => Promise<void>;

// Removes the Neon Auth user, its sessions and its Google link. Idempotent (`neonRemoveAuthUser`).
export type RemoveAuthUser = (authUserId: string) => Promise<void>;

export const SESSION_END_FAILED =
  "The account is blocked and the request is logged, but the open sessions did not end. Tell the owner. The user cannot open a new session.";

// FR-PRV-04: a blocked account cannot sign in, and its data leaves the lists. Nothing is deleted.
export async function blockUser(
  ctx: DataContext,
  userId: string,
  request: PrivacyRequestInput,
  endSessions: EndAuthSessions,
): Promise<void> {
  const subject = await requirePrivacyActor(ctx, userId, "block");
  if (subject.notInUseAt) throw new InputProblem("This account is already blocked.");
  await ctx.db.transaction(async (tx) => {
    // The guard read before this transaction. Check again here, so a second call at the same moment is refused.
    await keepACoordinator(tx, ctx.actor.userId, userId);
    const set = await tx
      .update(appUser)
      .set({ notInUseAt: new Date(), notInUseReason: "privacy_block" })
      .where(and(eq(appUser.id, userId), isNull(appUser.notInUseAt)))
      .returning({ id: appUser.id });
    if (set.length === 0) throw new InputProblem("This account is already blocked.");
    await recordAudit({ db: tx, actor: ctx.actor }, { action: "privacy.block", targetTable: "app_user", targetId: userId });
    await recordPrivacyRequest(tx, { ...request, kind: "block", subjectUserId: userId, actorUserId: ctx.actor.userId, outcome: "done" });
  });
  // The record comes first (D-32). A failed end of the sessions leaves the block in place, and the Coordinator reads it.
  if (subject.authUserId) {
    try {
      await endSessions(subject.authUserId);
    } catch {
      throw new InputProblem(SESSION_END_FAILED);
    }
  }
}

// FR-PRV-04: one action clears the block. A deleted account stays deleted (the guard refuses it).
export async function unblockUser(ctx: DataContext, userId: string, request: PrivacyRequestInput): Promise<void> {
  const subject = await requirePrivacyActor(ctx, userId, "unblock");
  if (!subject.notInUseAt) throw new InputProblem("This account is not blocked.");
  if (subject.notInUseReason !== "privacy_block") {
    throw new InputProblem("This account is not in use for another reason. Only a privacy block is cleared here.");
  }
  await ctx.db.transaction(async (tx) => {
    const set = await tx
      .update(appUser)
      .set({ notInUseAt: null, notInUseReason: null })
      // Not on a deleted account: a Delete at the same moment may have won (INV-36, agent-r note on 3282da5).
      .where(and(eq(appUser.id, userId), eq(appUser.notInUseReason, "privacy_block"), isNull(appUser.anonymizedAt)))
      .returning({ id: appUser.id });
    if (set.length === 0) {
      const [cur] = await tx.select({ anonymizedAt: appUser.anonymizedAt }).from(appUser).where(eq(appUser.id, userId));
      throw new InputProblem(cur?.anonymizedAt ? "This account is deleted. Nobody can undo this." : "This account is not blocked.");
    }
    await recordAudit({ db: tx, actor: ctx.actor }, { action: "privacy.unblock", targetTable: "app_user", targetId: userId });
    await recordPrivacyRequest(tx, { ...request, kind: "unblock", subjectUserId: userId, actorUserId: ctx.actor.userId, outcome: "done" });
  });
}

// C11: the one read of a blocked person's data. Coordinator only, and only for a blocked account (FR-PRV-04).
// Every other read path hides this person (`privacy-filter.ts`).
export async function readBlockedPerson(
  ctx: DataContext,
  userId: string,
): Promise<{ user: AppUser; thesis: ThesisInstance | null }> {
  requireCoordinator(ctx, "reads a blocked person");
  const [user] = await ctx.db.select().from(appUser).where(eq(appUser.id, userId));
  if (!user) throw new InputProblem("This user does not exist.");
  if (!user.notInUseAt) throw new InputProblem("This account is not blocked.");
  const [thesis] = user.role === "student" ? await ctx.db.select().from(thesisInstance).where(eq(thesisInstance.studentUserId, userId)) : [];
  return { user, thesis: thesis ?? null };
}

// C11: every account with its privacy state. Coordinator only (FR-PRV-04). The row has no thesis data.
export type PrivacyPersonRow = Pick<AppUser, "id" | "fullName" | "email" | "role" | "isActive" | "notInUseAt" | "notInUseReason" | "anonymizedAt"> & {
  /** The outcome of the latest Delete row: files_pending, auth_pending or done. Null when none. */
  deleteOutcome: PrivacyOutcome | null;
};

export async function listPrivacyPeople(ctx: DataContext): Promise<PrivacyPersonRow[]> {
  requireCoordinator(ctx, "reads the privacy screen");
  const deletes = await ctx.db
    .select({ subject: privacyRequest.subjectUserId, outcome: privacyRequest.outcome })
    .from(privacyRequest)
    .where(eq(privacyRequest.kind, "delete"))
    .orderBy(privacyRequest.createdAt);
  const latest = new Map(deletes.map((d) => [d.subject, d.outcome])); // the last row of each subject wins
  const people = await ctx.db
    .select({
      id: appUser.id,
      fullName: appUser.fullName,
      email: appUser.email,
      role: appUser.role,
      isActive: appUser.isActive,
      notInUseAt: appUser.notInUseAt,
      notInUseReason: appUser.notInUseReason,
      anonymizedAt: appUser.anonymizedAt,
    })
    .from(appUser)
    .orderBy(appUser.fullName);
  return people.map((p) => ({ ...p, deleteOutcome: latest.get(p.id) ?? null }));
}

export type PrivacyLogRow = {
  id: string;
  kind: PrivacyKind;
  subjectName: string;
  actorName: string;
  receivedOn: string;
  identityCheck: IdentityCheck;
  approvalRef: string;
  outcome: PrivacyOutcome;
  createdAt: Date;
};

// C11: the request log, newest first. Names come from the account rows, never from the log (INV-35).
export async function listPrivacyRequests(ctx: DataContext, limit = 100): Promise<PrivacyLogRow[]> {
  requireCoordinator(ctx, "reads the privacy log");
  const subject = alias(appUser, "subject");
  const actor = alias(appUser, "actor");
  return ctx.db
    .select({
      id: privacyRequest.id,
      kind: privacyRequest.kind,
      subjectName: subject.fullName,
      actorName: actor.fullName,
      receivedOn: privacyRequest.receivedOn,
      identityCheck: privacyRequest.identityCheck,
      approvalRef: privacyRequest.approvalRef,
      outcome: privacyRequest.outcome,
      createdAt: privacyRequest.createdAt,
    })
    .from(privacyRequest)
    .innerJoin(subject, eq(subject.id, privacyRequest.subjectUserId))
    .innerJoin(actor, eq(actor.id, privacyRequest.actorUserId))
    .orderBy(desc(privacyRequest.createdAt))
    .limit(limit);
}
