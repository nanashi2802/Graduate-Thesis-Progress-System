"use server";
// Email and password sign-in (FR-ACC-01).
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { neonSendSetLink } from "@/server/auth/admin";
import { getAuth } from "@/server/auth/neon-auth";
import { afterSignInPath } from "@/server/auth/session";
import { getDb } from "@/server/data/db";
import { clientIp, withSignInLimit } from "@/server/data/sign-in-limit";
import { mailDomainProblem } from "@/server/notify/mail-domain";

export type SignInState = { error?: string; message?: string };

export async function signInWithEmail(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email address and your password." };
  // The app's own rate limit (issue #57): Neon Auth sees only the server address.
  const outcome = await withSignInLimit(getDb(), { email, ip: clientIp(await headers()) }, async () => {
    const { data, error } = await getAuth().signIn.email({ email, password });
    return error || !data?.user ? { status: error?.status ?? 401 } : { user: data.user };
  });
  if (outcome.kind === "limited") {
    return { error: "Too many sign-in attempts. Wait 15 minutes, then try again, or sign in with Google." };
  }
  if (outcome.kind === "unavailable") return { error: "Sign-in is not available now. Try again in a few minutes." };
  if (outcome.kind === "wrong") return { error: "The email address or the password is not correct." };
  // Issue #93: the link the user opened; `afterSignInPath` checks it.
  redirect(await afterSignInPath(outcome.user, formData.get("next")));
}

export async function signOut(): Promise<void> {
  await getAuth().signOut();
  redirect("/login");
}

/**
 * Ends the session and gives the page to load, with no redirect. The top-bar menu then loads /login in full, so the
 * client router drops every kept page and its state (a form message of the old session stays otherwise).
 */
export async function endSession(): Promise<string> {
  await getAuth().signOut();
  return "/login";
}

const SENT = "If this address has an account, an email with a reset link is on its way.";

// The same message for a known and an unknown address (FR-ACC-08). Neon Auth sends the email.
export async function requestReset(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email) return { error: "Enter your email address." };
  // The answer depends on the domain only, so it tells nothing about accounts.
  const problem = await mailDomainProblem(email);
  if (problem) return { error: problem };
  try {
    await neonSendSetLink(email);
  } catch {
    // Show no difference to the user.
  }
  return { message: SENT };
}

export async function setNewPassword(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const token = String(formData.get("token") ?? "");
  const newPassword = String(formData.get("password") ?? "");
  if (!token) return { error: "This reset link is not valid. Ask for a new one." };
  if (newPassword.length < 8) return { error: "Use at least 8 characters." };
  const { error } = await getAuth().resetPassword({ newPassword, token });
  if (error) return { error: "This reset link is not valid or has expired. Ask for a new one." };
  redirect("/login");
}
