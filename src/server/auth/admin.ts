// The Neon Auth side of account creation (FR-ACC-05, AD-A-006). Server only.
// It runs with the signed-in Coordinator's session. Only the account manager has the Neon Auth role `admin`
// (issue 7): `accountRights` (src/server/data/accounts.ts) refuses the others first. adminStep maps a 403 as a fallback.
import "server-only";
import { randomBytes } from "node:crypto";
import { PASSWORD_MAX, PASSWORD_MIN } from "@/lib/account";
import { passwordResetNotice, unfinishedMove, type CreateAuthUser, type MoveAuthEmail, type ResetAuthPassword } from "@/server/data/accounts";
import { InputProblem } from "@/server/data/coordinator";
import type { EndAuthSessions, RemoveAuthUser } from "@/server/data/privacy";
import { appLink } from "@/server/notify/link";
import { getAuth } from "./neon-auth";

type AdminResult = Promise<{ error: { status?: number; message?: string } | null }>;

type AdminApi = {
  updateUser(input: { userId: string; data: Record<string, unknown> }): AdminResult;
  setUserPassword(input: { userId: string; newPassword: string }): AdminResult;
  revokeUserSessions(input: { userId: string }): AdminResult;
  removeUser(input: { userId: string }): AdminResult;
  createUser(input: { name: string; email: string; password: string; role: string; data?: Record<string, unknown> }): Promise<{
    data: { user?: { id?: string } } | null;
    error: { message?: string } | null;
  }>;
};

export const neonCreateAuthUser: CreateAuthUser = async ({ name, email, password }) => {
  // The SDK types `admin` as unknown. The endpoint is `admin/create-user` (the seed script uses it).
  const admin = getAuth().admin as unknown as AdminApi;
  // `emailVerified: true`: Better Auth links a Google sign-in to an existing user only when the local email
  // is verified (`requireLocalEmailVerified`, default on). Here only the Coordinator makes accounts, open
  // sign-up is off, and nobody knows the random password, so no one can claim the address first.
  // Google proves the address at each Google sign-in (D-23, FR-ACC-01).
  const { data, error } = await admin.createUser({ name, email, password, role: "user", data: { emailVerified: true } });
  const id = data?.user?.id;
  if (error || !id) throw new Error(`Neon Auth did not make the user: ${error?.message ?? "no user id"}`);
  return { authUserId: id };
};

// Neon Auth sends the set-password email itself and returns no token (AD-A-034).
export async function neonSendSetLink(email: string): Promise<void> {
  const { error } = await getAuth().requestPasswordReset({ email, redirectTo: appLink("/login/reset") });
  if (error) throw new Error("Neon Auth did not send the link.");
}

async function adminStep(step: string, call: AdminResult): Promise<void> {
  const { error } = await call;
  if (!error) return;
  // The SDK drops this server code and keeps the message (tests/unit/auth-sdk-errors.test.ts).
  if (error.status === 400 && /already exists/i.test(error.message ?? "")) {
    throw new InputProblem("Neon Auth already has a sign-in with this email address.");
  }
  if (error.status === 403) throw new InputProblem("Your sign-in cannot change sign-in accounts. Ask the first Coordinator.");
  throw new Error(`Neon Auth did not ${step}: HTTP ${error.status ?? "unknown"}`);
}

// C9 "Reset password" (FR-ACC-05, FR-ACC-08, D-32): the password becomes the default one from the server secret
// `RESET_DEFAULT_PASSWORD`, then the open sessions end. The Coordinator never sees it. The user changes it later in
// Account settings or with Forgot password. The secret stays out of the code, the logs and every message.
export const neonResetPassword: ResetAuthPassword = async ({ authUserId: userId, onPasswordSet }) => {
  const newPassword = process.env.RESET_DEFAULT_PASSWORD;
  if (!newPassword || newPassword.length < PASSWORD_MIN || newPassword.length > PASSWORD_MAX) {
    throw new InputProblem("The default password is not set on the server. Ask the owner to set it.");
  }
  const admin = getAuth().admin as unknown as AdminApi;
  await adminStep("reset the password", admin.setUserPassword({ userId, newPassword }));
  // The audit record comes first. If it fails, the sessions still end, so the old password cannot stay in use.
  // The audit failure is the one that the Coordinator reads, even when ending the sessions fails too (BR-19).
  let unrecorded = false;
  await onPasswordSet().catch(() => {
    unrecorded = true;
  });
  await adminStep("end the sessions", admin.revokeUserSessions({ userId })).catch((e) => {
    if (!unrecorded) throw e;
  });
  if (unrecorded) throw new InputProblem("The password was reset, but the audit record was not saved. Tell the owner.");
};

// A privacy block ends the open sessions of the user (FR-PRV-04). Idempotent: a user with no session is fine.
export const neonEndSessions: EndAuthSessions = async (authUserId) => {
  const admin = getAuth().admin as unknown as AdminApi;
  await adminStep("end the sessions", admin.revokeUserSessions({ userId: authUserId }));
};

// FR-PRV-05: remove the Neon Auth user: the sign-in, the password hash, the sessions and the Google link.
// Idempotent: a user that is already gone is a success, so a second run can finish (issue #130).
export const neonRemoveAuthUser: RemoveAuthUser = async (authUserId) => {
  const admin = getAuth().admin as unknown as AdminApi;
  const { error } = await admin.removeUser({ userId: authUserId });
  if (!error) return;
  if (error.status === 404 || /not found/i.test(error.message ?? "")) return;
  if (error.status === 403) throw new InputProblem("Your sign-in cannot remove sign-in accounts. Ask the account manager.");
  throw new Error(`Neon Auth did not remove the user: HTTP ${error.status ?? "unknown"}`);
};

// A C9 email change (FR-ACC-05, FR-NTF-08, D-23, issue #91). The old password stays valid with a
// new address, so a random one replaces it. Then the open sessions end. The user sets a new
// password through the link that the action sends.
export const neonMoveAuthEmail: MoveAuthEmail = async ({ authUserId: userId, email, previousEmail, revokeAccess, sendSetLink }) => {
  const admin = getAuth().admin as unknown as AdminApi;
  const setEmail = (to: string) =>
    adminStep("change the email address", admin.updateUser({ userId, data: { email: to, emailVerified: true } }));
  // A failed link must not hide the result. The notice tells the user to use Forgot password.
  const sendLink = (to: string) => neonSendSetLink(to).catch(() => undefined);
  await setEmail(email);
  if (sendSetLink) await sendLink(email);
  if (!revokeAccess) return;
  let replaced = false;
  try {
    await adminStep("replace the password", admin.setUserPassword({ userId, newPassword: randomBytes(24).toString("base64url") }));
    replaced = true;
    await adminStep("end the sessions", admin.revokeUserSessions({ userId }));
  } catch (e) {
    // The app still shows the old address, so the sign-in must use it too. Else nobody can see why
    // the user cannot sign in.
    await setEmail(previousEmail).catch(() => {
      throw new InputProblem(unfinishedMove(email));
    });
    if (!replaced) throw e;
    // Nobody knows the new password, so the user needs a link at the address that stays (issue #91).
    await sendLink(previousEmail);
    throw new InputProblem(passwordResetNotice(previousEmail));
  }
};
