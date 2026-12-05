// C9 text (issue #91, FR-ACC-05, FR-NTF-07, BR-18). Plain data, so the server page and the client form share it.
import type { ConfirmCopy } from "@/components/patterns/dialog/copy";
import { formatPht } from "@/lib/date";

// Issue 4: a refusal by the email service (for example a sender domain that is not verified) is not a wrong address.
export function emailProblemLine({ at, service }: { at: Date; service: boolean }): string {
  const first = `The last email to this user did not send (${formatPht(at)}).`;
  return service ? `${first} The email service refused it. The address is likely correct.` : `${first} Check the email address.`;
}

// Issue 1: an email change asks once more, and says what it does.
export function emailChangeCopy({ self, hasSignIn }: { self: boolean; hasSignIn: boolean }): ConfirmCopy {
  const body = !hasSignIn
    ? "The user's emails go to the new address."
    : self
      ? "Your password stays the same. Sign in with the new address from now on."
      : "The user is signed out on all devices. Their password and Google sign-in stop working. A password link goes to the new address.";
  return { title: "Change the email address?", body, confirmLabel: "Change address" };
}
