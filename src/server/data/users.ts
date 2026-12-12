// Reads and Coordinator edits of `app_user` (ERD §4.1, FR-ACC-05, FR-ACC-06, C9).
// Each function checks access first (NFR-01).
import "server-only";
import { and, asc, eq, ne, or } from "drizzle-orm";
import { AccessDeniedError, requireActive, type DataContext } from "./access";
import { deleteGoogleLink, DuplicateEmailError, passwordResetNotice, removeStrayAuthUser, unfinishedMove, type MoveAuthEmail, type ResetAuthPassword } from "./accounts";
import { recordAudit } from "./audit";
import { InputProblem, requireCoordinator } from "./coordinator";
import { notBlocked } from "./privacy-filter";
import { requireInUse } from "./privacy-guard";
import { appUser, auditRecord, committeeMember, defenseSubstitute, thesisInstance, type AppUser, type UserRole } from "./schema";

// ERD §8: the Coordinator reads all rows. Other roles read their own account only.
export async function getUser(ctx: DataContext, userId: string): Promise<AppUser | null> {
  requireActive(ctx.actor);
  if (ctx.actor.role !== "coordinator" && ctx.actor.userId !== userId) {
    throw new AccessDeniedError("only the Coordinator reads other accounts");
  }
  const [row] = await ctx.db.select().from(appUser).where(eq(appUser.id, userId));
  return row ?? null;
}

// The user table on C9.
export async function listUsers(ctx: DataContext): Promise<AppUser[]> {
  requireCoordinator(ctx, "reads the user table");
  return ctx.db.select().from(appUser).orderBy(asc(appUser.role), asc(appUser.fullName));
}

// The active users of one role, for pickers (for example the Adviser on C2).
export async function listActiveUsers(ctx: DataContext, role: UserRole): Promise<Pick<AppUser, "id" | "fullName">[]> {
  requireCoordinator(ctx, "reads the user table");
  return ctx.db
    .select({ id: appUser.id, fullName: appUser.fullName })
    .from(appUser)
    .where(and(eq(appUser.role, role), eq(appUser.isActive, true), notBlocked()))
    .orderBy(asc(appUser.fullName));
}

// AD-A-016: a row names the user in their role, so the role cannot change.
async function roleInUse(ctx: DataContext, userId: string): Promise<boolean> {
  const checks = await Promise.all([
    ctx.db
      .select({ id: thesisInstance.id })
      .from(thesisInstance)
      .where(
        or(
          eq(thesisInstance.studentUserId, userId),
          eq(thesisInstance.adviserUserId, userId),
          eq(thesisInstance.createdByUserId, userId),
        ),
      )
      .limit(1),
    ctx.db.select({ id: committeeMember.id }).from(committeeMember).where(eq(committeeMember.memberUserId, userId)).limit(1),
    ctx.db
      .select({ id: defenseSubstitute.id })
      .from(defenseSubstitute)
      .where(eq(defenseSubstitute.substituteUserId, userId))
      .limit(1),
    ctx.db.select({ id: auditRecord.id }).from(auditRecord).where(eq(auditRecord.actorUserId, userId)).limit(1),
  ]);
  return checks.some((rows) => rows.length > 0);
}

export type UserEdit = { fullName?: string; email?: string; role?: UserRole };

// FR-ACC-05: the Coordinator edits a user. FR-ACC-06, BR-03: one role, and a role in use stays.
export async function updateUser(ctx: DataContext, userId: string, edit: UserEdit, moveAuthEmail: MoveAuthEmail): Promise<AppUser> {
  requireCoordinator(ctx, "edits users");
  const [user] = await ctx.db.select().from(appUser).where(eq(appUser.id, userId));
  if (!user) throw new InputProblem("This user does not exist.");
  requireInUse(user, "edit it");
  const set: Partial<typeof appUser.$inferInsert> = {};
  const detail: Record<string, string> = {};

  if (edit.fullName !== undefined && edit.fullName.trim() !== user.fullName) {
    if (!edit.fullName.trim()) throw new InputProblem("Enter the name.");
    set.fullName = edit.fullName.trim();
    detail.fullName = "changed";
  }
  if (edit.email !== undefined) {
    const email = edit.email.trim().toLowerCase();
    if (email !== user.email) {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new InputProblem("Enter a valid email address.");
      const [taken] = await ctx.db
        .select({ id: appUser.id })
        .from(appUser)
        .where(and(eq(appUser.email, email), ne(appUser.id, userId)));
      if (taken) throw new DuplicateEmailError();
      set.email = email;
      detail.email = "changed";
    }
  }
  if (edit.role !== undefined && edit.role !== user.role) {
    if (userId === ctx.actor.userId) throw new InputProblem("You cannot change your own role.");
    // FR-ACC-04: a Student account comes only with its Thesis Instance, from the Accounts page.
    if (edit.role === "student") throw new InputProblem("Make Student accounts on the Accounts page (FR-ACC-04).");
    if (await roleInUse(ctx, userId)) {
      throw new InputProblem(
        "This account already acts in its role. Deactivate it and make a new account for the other role (BR-03).",
      );
    }
    set.role = edit.role;
    detail.role = edit.role;
  }
  if (Object.keys(set).length === 0) return user;

  const save = () =>
    ctx.db.transaction(async (tx) => {
      if (move) await deleteGoogleLink({ db: tx, actor: ctx.actor }, move.authUserId);
      const [row] = await tx.update(appUser).set(set).where(eq(appUser.id, userId)).returning();
      await recordAudit({ db: tx, actor: ctx.actor }, { action: "user.update", targetTable: "app_user", targetId: userId, detail });
      return row!;
    });

  // Neon Auth goes first. If a step fails, both places keep the old address.
  // The Coordinator keeps their own password and session, so a typing error cannot lock them out.
  const move =
    set.email && user.authUserId
      ? { authUserId: user.authUserId, email: set.email, previousEmail: user.email, revokeAccess: userId !== ctx.actor.userId }
      : null;
  if (!move) return save();
  await removeStrayAuthUser(ctx, move.email);
  await moveAuthEmail(move);
  try {
    return await save();
  } catch (e) {
    // The move replaced the password, so the put-back sends a password link (issue #91).
    await moveAuthEmail({
      authUserId: move.authUserId,
      email: user.email,
      previousEmail: move.email,
      revokeAccess: false,
      sendSetLink: move.revokeAccess,
    }).catch(() => {
      throw new InputProblem(unfinishedMove(move.email));
    });
    throw move.revokeAccess ? new InputProblem(passwordResetNotice(user.email)) : e;
  }
}

// FR-ACC-05, FR-ACC-08, D-32: the Coordinator resets the password of a user who cannot reach their email. The password
// becomes the default one (a server secret that the Coordinator does not see), and the sessions end. The audit record
// names the user and holds no password. A Coordinator keeps their own password: they use Account settings.
export async function resetUserPassword(ctx: DataContext, userId: string, reset: ResetAuthPassword): Promise<void> {
  requireCoordinator(ctx, "resets passwords");
  if (userId === ctx.actor.userId) throw new InputProblem("You cannot reset your own password here. Use Account settings.");
  const [user] = await ctx.db.select().from(appUser).where(eq(appUser.id, userId));
  if (!user) throw new InputProblem("This user does not exist.");
  requireInUse(user, "reset its password");
  if (!user.authUserId) throw new InputProblem("This account has no sign-in to reset.");
  // The record is written when the password changes, so a failed end of the sessions leaves a trace (BR-19).
  const onPasswordSet = () =>
    recordAudit({ db: ctx.db, actor: ctx.actor }, { action: "user.password_reset", targetTable: "app_user", targetId: userId });
  await reset({ authUserId: user.authUserId, onPasswordSet });
}

// FR-ACC-05, FR-ACC-06: deactivate or reactivate. A deactivated account can do nothing.
export async function setUserActive(ctx: DataContext, userId: string, isActive: boolean): Promise<void> {
  requireCoordinator(ctx, "deactivates users");
  if (!isActive && userId === ctx.actor.userId) throw new InputProblem("You cannot deactivate your own account.");
  if (isActive) {
    // Reactivate never clears a block (FR-PRV-04). Only Unblock does.
    const [user] = await ctx.db.select().from(appUser).where(eq(appUser.id, userId));
    if (user) requireInUse(user, "reactivate it");
  }
  await ctx.db.transaction(async (tx) => {
    const rows = await tx.update(appUser).set({ isActive }).where(eq(appUser.id, userId)).returning({ id: appUser.id });
    if (!rows.length) throw new InputProblem("This user does not exist.");
    await recordAudit(
      { db: tx, actor: ctx.actor },
      { action: isActive ? "user.reactivate" : "user.deactivate", targetTable: "app_user", targetId: userId },
    );
  });
}
