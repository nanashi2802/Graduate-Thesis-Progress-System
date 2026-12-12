// Account creation by the Coordinator (FR-ACC-05, BR-03, D-23). Server only.
import "server-only";
import { randomBytes } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { AccessDeniedError, requireActive, type DataContext } from "./access";
import { InputProblem } from "./coordinator";
import { appLink } from "@/server/notify/link";
import { sendEmail } from "@/server/notify/email";
import { notifyEvent, type EmailPort } from "./notifications";
import { appUser, type AppUser, type UserRole } from "./schema";

export class DuplicateEmailError extends Error {
  constructor() {
    super("An account with this email address already exists.");
    this.name = "DuplicateEmailError";
  }
}

export type NewAccount = { fullName: string; email: string; role: UserRole };

// Makes the Neon Auth user. In the app this calls `admin.createUser` with the Coordinator's
// session (AD-A-006). Tests pass a fake.
export type CreateAuthUser = (input: {
  name: string;
  email: string;
  password: string;
}) => Promise<{ authUserId: string }>;

// E1 and the set-password link run after the account commits. A failure never undoes the account (INV-30).
// `sendSetLink` asks Neon Auth to email the set-password link (AD-A-034). `sendMail` is the E1 email port.
export type AfterCreate = { sendSetLink?: (email: string) => Promise<void>; sendMail?: EmailPort | null };

// Open sign-up is off, so only this path makes an account (FR-ACC-04, FR-ACC-05).
export async function createAccount(
  ctx: DataContext,
  input: NewAccount,
  createAuthUser: CreateAuthUser,
  password: string = randomBytes(24).toString("base64url"),
  after: AfterCreate = {},
): Promise<AppUser> {
  requireActive(ctx.actor);
  if (ctx.actor.role !== "coordinator") {
    throw new AccessDeniedError("only the Coordinator makes accounts");
  }
  const email = input.email.trim().toLowerCase();
  // Check first, so a duplicate email leaves no Neon Auth user without an account.
  const [taken] = await ctx.db.select({ id: appUser.id }).from(appUser).where(eq(appUser.email, email));
  if (taken) throw new DuplicateEmailError();
  await removeStrayAuthUser(ctx, email);
  const { authUserId } = await createAuthUser({ name: input.fullName, email, password });
  const [row] = await ctx.db
    .insert(appUser)
    .values({ fullName: input.fullName, email, role: input.role, authUserId })
    .returning();
  await afterAccountCreated(ctx, row!.id, email, after);
  return row!;
}

// Issue #91, issue 7 (owner decision, 4 Dec 2026, option C): only one Coordinator manages accounts.
// Neon Auth lets only the role `admin` call admin paths (AD-A-006), and that role also allows delete,
// impersonate, ban and set-role on the Neon Auth host (FR-ACC-06). So no other Coordinator gets it.
// This check reads the role, so the screens show the reason before any Neon Auth call (BR-18).
export type AccountRights = { canManage: true } | { canManage: false; reason: string };

export async function accountRights(ctx: DataContext): Promise<AccountRights> {
  requireActive(ctx.actor);
  if (ctx.actor.role !== "coordinator") throw new AccessDeniedError("only the Coordinator manages accounts");
  let managers: { id: string; full_name: string }[];
  try {
    const result = await ctx.db.execute(sql`
      select au.id, au.full_name from app.app_user au
      join neon_auth."user" nu on nu.id::text = au.auth_user_id
      where au.role = 'coordinator' and au.is_active and 'admin' = any(string_to_array(coalesce(nu.role, ''), ','))
      order by au.created_at`);
    managers = (result as unknown as { rows: { id: string; full_name: string }[] }).rows;
  } catch (e) {
    // Without the role, the action goes on. Neon Auth still refuses a non-admin, and adminStep maps the 403.
    console.error("The account rights check could not read the Neon Auth role.", e instanceof Error ? e.message : "");
    return { canManage: true };
  }
  if (managers.some((m) => m.id === ctx.actor.userId)) return { canManage: true };
  const ask = managers.length > 0 ? managers.map((m) => m.full_name).join(" or ") : "the Coordinator who set up the system";
  return { canManage: false, reason: `Only the account manager can add users or change sign-in addresses. Ask ${ask}.` };
}

export async function requireAccountRights(ctx: DataContext): Promise<void> {
  const rights = await accountRights(ctx);
  if (!rights.canManage) throw new InputProblem(rights.reason);
}

// The Resend port for E1, when the keys are set. Without keys there is only the in-app row.
export function accountMailPort(): EmailPort | null {
  const { RESEND_API_KEY, EMAIL_FROM } = process.env;
  if (!RESEND_API_KEY || !EMAIL_FROM) return null;
  return (to, msg) => sendEmail(to, msg, { apiKey: RESEND_API_KEY, from: EMAIL_FROM });
}

export async function afterAccountCreated(ctx: DataContext, userId: string, email: string, after: AfterCreate): Promise<void> {
  requireActive(ctx.actor);
  if (ctx.actor.role !== "coordinator") throw new AccessDeniedError("only the Coordinator makes accounts");
  try {
    await after.sendSetLink?.(email);
  } catch {
    console.error("Set-password link failed for a new account.");
  }
  try {
    // The email holds the event, the next step and a link only. It never holds a password (FR-NTF-03).
    await notifyEvent(ctx, { code: "E1", recipientUserIds: [userId], link: appLink("/login") }, after.sendMail ?? null);
  } catch {
    console.error("Notice for event E1 failed.");
  }
}

// Moves the sign-in address of a Neon Auth user. With `revokeAccess`, the old password and
// sessions end. If a later step fails, it puts `previousEmail` back before it throws.
// With `sendSetLink`, a password link goes to `email` after the move (a put-back after the
// password was replaced, issue #91). In the app this is `neonMoveAuthEmail`. Tests pass a fake.
export type MoveAuthEmail = (input: {
  authUserId: string;
  email: string;
  previousEmail: string;
  revokeAccess: boolean;
  sendSetLink?: boolean;
}) => Promise<void>;

// Sets the default password on one Neon Auth user and ends the open sessions (C9 "Reset password", D-32).
// `onPasswordSet` runs once the password has changed, before the sessions end. A later failure then still leaves
// an audit record (BR-19). In the app this is `neonResetPassword`. Tests pass a fake.
export type ResetAuthPassword = (input: { authUserId: string; onPasswordSet: () => Promise<void> }) => Promise<void>;

// The Coordinator's messages for a half-finished email change (issue #91, BR-18).
export const passwordResetNotice = (email: string) =>
  `The save did not finish, and the address is still ${email}. The old password no longer works, so a password link went to ${email}. If it does not arrive, tell the user to use Forgot password.`;
export const unfinishedMove = (email: string) => `The sign-in address is now ${email}, but the save did not finish. Save ${email} again.`;

// Clears a Neon Auth user that holds the address but has no account, so the Coordinator can use the address
// (AD-A-005). Sign-in removes most of them (`removeUnknownGoogleUser`). Sessions and links go too (ON DELETE CASCADE).
// A Neon Auth user that an account names is never removed (FR-ACC-06).
export async function removeStrayAuthUser(ctx: DataContext, email: string): Promise<void> {
  requireActive(ctx.actor);
  if (ctx.actor.role !== "coordinator") throw new AccessDeniedError("only the Coordinator removes a stray sign-in");
  await ctx.db.execute(sql`
    delete from neon_auth."user" nu
    where lower(nu.email) = ${email.trim().toLowerCase()}
      and not exists (select 1 from app.app_user au where au.auth_user_id = nu.id::text)`);
}

// A Google link belongs to the Google account of the old address, so an email change removes it.
// The next Google sign-in with the new address links again (D-23). Neon Auth has no admin call
// for this, so it is a delete in its table (issue #91). The password sign-in stays.
export async function deleteGoogleLink(ctx: DataContext, authUserId: string): Promise<void> {
  requireActive(ctx.actor);
  if (ctx.actor.role !== "coordinator") throw new AccessDeniedError("only the Coordinator removes a Google link");
  await ctx.db.execute(sql`delete from neon_auth.account where "userId"::text = ${authUserId} and "providerId" = 'google'`);
}
