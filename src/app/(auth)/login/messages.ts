// LOGIN text and feedback rules (R7d, issue #89; #88 adds account_not_linked and the general text).
import type { FormFeedbackState } from "@/components/patterns/form-feedback";
import type { SignInState } from "./actions";

export const LOGIN_TEXT = {
  headline: "One clear path, from proposal to clearance.",
  paragraph: "Students, Advisers, Panel Members and the Coordinator see the same status, the same version and the next step.",
  title: "Sign in",
  subtitle: "Use the account the Coordinator made for you.",
  note: "Accounts are made by the CpE Thesis Coordinator.",
  errors: {
    no_account: "This sign-in has no account. Only the Coordinator makes accounts. Ask the Coordinator.",
    deactivated: "Your account is deactivated. Ask the Coordinator.",
    account_not_linked:
      "This Google account is not linked to your account. Sign in with your email address and password, or ask the Coordinator.",
    other: "Sign-in did not complete. Try again, or ask the Coordinator.",
  },
} as const;

// One home for the `?error=` text: errors.ts (issue #88). It uses an own-key check, so `?error=constructor` gets the
// general text and not an Object.prototype value.
export { loginErrorMessage } from "./errors";

/** One slot for both errors. A new action result replaces the redirect error. */
export function signInFeedback(action: SignInState, redirectError: string | null, pending: boolean): FormFeedbackState {
  if (pending) return { status: "pending" };
  if (action.error) return { status: "error", message: action.error };
  if (redirectError) return { status: "error", message: redirectError };
  return { status: "idle" };
}

export function resetFeedback(state: SignInState, pending: boolean): FormFeedbackState {
  if (pending) return { status: "pending" };
  if (state.error) return { status: "error", message: state.error };
  if (state.message) return { status: "done", message: state.message };
  return { status: "idle" };
}
