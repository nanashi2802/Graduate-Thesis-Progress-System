// The signed-in user changes their own password (issue #91, FR-ACC-01, NFR-01). Server only.
import "server-only";
import { passwordProblem, type AccountResult, type PasswordInput } from "@/lib/account";
import type { Db } from "@/server/data/db";
import { withAccountCheckLimit } from "@/server/data/sign-in-limit";
import { getAuth } from "./neon-auth";

const UNAVAILABLE = "The password change is not available now. Try again in a few minutes.";

// A wrong current password is a password guess, so it counts (issue #57). The auth proxy blocks the
// direct call, so each try comes through here. Issue 10: it has its own count for each user, so
// wrong tries here do not lock the email sign-in on /login.
export async function changeOwnPassword(db: Db, who: { userId: string }, input: PasswordInput): Promise<AccountResult> {
  const problem = passwordProblem(input);
  if (problem) return problem;
  const { currentPassword, newPassword, signOutOthers } = input;
  let wrongPassword = false;
  try {
    const outcome = await withAccountCheckLimit(db, who.userId, async () => {
      const { error } = await getAuth().changePassword({ currentPassword, newPassword, revokeOtherSessions: signOutOthers });
      // The SDK rewrites the server codes. A wrong password and an ended session both get
      // `invalid_credentials`, so the message tells them apart (tests/unit/auth-sdk-errors.test.ts).
      wrongPassword = error?.code === "invalid_credentials" && error.message === "Invalid email or password";
      return error ? { status: error.status ?? 500 } : { user: true };
    });
    if (outcome.kind === "ok") return { ok: signOutOthers ? "Password changed. Other devices are signed out." : "Password changed." };
    if (outcome.kind === "limited") return { error: "Too many attempts. Wait 15 minutes, then try again." };
    if (outcome.kind === "unavailable") return { error: UNAVAILABLE };
  } catch (e) {
    console.error("Password change failed.", e instanceof Error ? e.name : "");
    return { error: UNAVAILABLE };
  }
  if (wrongPassword) return { error: "The current password is not correct.", field: "currentPassword" };
  return { error: "The system could not change the password. Sign in again, then try again." };
}
