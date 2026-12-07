// The message for `/login?error=...` (issue #88, FR-ACC-01, D-23, BR-18).
// The app sets `no_account`, `deactivated` and `blocked`. Neon Auth (Better Auth) sets the others after a Google sign-in.
// No sign-in error is silent, and the page never shows the raw error value.

const MESSAGES: Record<string, string> = {
  no_account: "This sign-in has no account. Only the Coordinator makes accounts. Ask the Coordinator.",
  deactivated: "Your account is deactivated. Ask the Coordinator.",
  blocked: "Your account is blocked after a privacy request. Ask the Coordinator.",
  account_not_linked:
    "This Google account is not linked to your account. Sign in with your email address and password, or ask the Coordinator.",
};

const GENERAL = "Sign-in did not complete. Try again, or ask the Coordinator.";

export function loginErrorMessage(error: string | string[] | undefined): string | null {
  if (typeof error !== "string" || error === "") return null;
  return Object.hasOwn(MESSAGES, error) ? MESSAGES[error]! : GENERAL;
}
