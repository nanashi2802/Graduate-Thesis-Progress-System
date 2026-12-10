// The one guard for every privacy action (FR-PRV-06, BR-18, NFR-01). Server only.
// Call it first, before any data call. It returns the subject row.
import "server-only";
import { and, count, eq, isNull, ne } from "drizzle-orm";
import { AccessDeniedError, requireActive, type DataContext } from "./access";
import { InputProblem } from "./coordinator";
import type { Db } from "./db";
import { appUser, type AppUser, type PrivacyKind } from "./schema";

// These actions take an account out of use (FR-PRV-04, FR-PRV-05).
const TAKES_OUT_OF_USE: ReadonlySet<PrivacyKind> = new Set(["block", "delete"]);

export async function requirePrivacyActor(ctx: DataContext, subjectUserId: string, kind: PrivacyKind): Promise<AppUser> {
  requireActive(ctx.actor);
  if (ctx.actor.role !== "coordinator") throw new AccessDeniedError("only the Coordinator runs a privacy action");
  // The actor row in the database decides, not the session: a block after sign-in must stop the action.
  const [actorRow] = await ctx.db.select({ notInUseAt: appUser.notInUseAt }).from(appUser).where(eq(appUser.id, ctx.actor.userId));
  if (actorRow?.notInUseAt) throw new AccessDeniedError("the account is blocked");
  if (subjectUserId === ctx.actor.userId) {
    throw new InputProblem("You cannot run a privacy action on your own account. Ask another Coordinator.");
  }
  const [subject] = await ctx.db.select().from(appUser).where(eq(appUser.id, subjectUserId));
  if (!subject) throw new InputProblem("This user does not exist.");
  // A second Delete finishes the steps that are still open (FR-PRV-05). Every other action refuses a deleted account.
  if (subject.anonymizedAt && kind !== "delete") throw new InputProblem("This account is already deleted.");
  if (TAKES_OUT_OF_USE.has(kind) && subject.role === "coordinator") {
    const [others] = await ctx.db
      .select({ n: count() })
      .from(appUser)
      .where(and(eq(appUser.role, "coordinator"), eq(appUser.isActive, true), isNull(appUser.notInUseAt), ne(appUser.id, subjectUserId)));
    if (!others || others.n === 0) throw new InputProblem(LAST_COORDINATOR);
  }
  return subject;
}

const LAST_COORDINATOR = "This is the last active Coordinator. Another Coordinator must stay in use.";

// Call inside the transaction of a Block or a Delete (agent-r note 1 on #141). The guard above reads before the
// transaction, so two Coordinators who block each other at the same moment both pass it. This locks the Coordinator
// rows, so the second transaction waits, then checks again: the actor is still in use, and another Coordinator stays.
export async function keepACoordinator(tx: Db, actorUserId: string, subjectUserId: string): Promise<void> {
  const rows = await tx
    .select({ id: appUser.id, isActive: appUser.isActive, notInUseAt: appUser.notInUseAt })
    .from(appUser)
    .where(eq(appUser.role, "coordinator"))
    .orderBy(appUser.id) // one lock order for every caller, so two transactions cannot deadlock
    .for("update");
  if (rows.find((r) => r.id === actorUserId)?.notInUseAt) throw new AccessDeniedError("the account is blocked");
  if (!rows.some((r) => r.id !== subjectUserId && r.isActive && !r.notInUseAt)) throw new InputProblem(LAST_COORDINATOR);
}

// Other write paths refuse a blocked or deleted account (FR-PRV-04, BR-18). Only Unblock clears the mark.
export function requireInUse(user: Pick<AppUser, "notInUseAt" | "anonymizedAt">, what: string): void {
  if (user.anonymizedAt) throw new InputProblem(`This account is deleted. You cannot ${what}.`);
  if (user.notInUseAt) throw new InputProblem(`This account is blocked. Unblock it first to ${what}.`);
}
