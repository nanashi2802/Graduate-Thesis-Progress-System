// The account settings rules that the browser and the server share (issue #91, FR-ACC-01).

/** The password fields. A refusal names one, so the form shows the error there and moves the focus (issue 11). */
export type PasswordField = "currentPassword" | "newPassword" | "confirm";

export type AccountResult = { ok?: string; error?: string; field?: PasswordField };

export type PasswordInput = { currentPassword: string; newPassword: string; confirm: string; signOutOthers: boolean };

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128; // The Neon Auth (Better Auth) limit.

export function passwordProblem({ currentPassword, newPassword, confirm }: PasswordInput): Required<Pick<AccountResult, "error" | "field">> | null {
  if (!currentPassword) return { error: "Enter your current password.", field: "currentPassword" };
  if (newPassword.length < PASSWORD_MIN) return { error: `Use at least ${PASSWORD_MIN} characters.`, field: "newPassword" };
  if (newPassword.length > PASSWORD_MAX) return { error: `Use ${PASSWORD_MAX} characters or fewer.`, field: "newPassword" };
  if (newPassword !== confirm) return { error: "The new passwords do not match.", field: "confirm" };
  return null;
}
