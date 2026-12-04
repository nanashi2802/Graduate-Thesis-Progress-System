// The account settings rules that the browser and the server share (issue #91, FR-ACC-01).

export type AccountResult = { ok?: string; error?: string };

export type PasswordInput = { currentPassword: string; newPassword: string; confirm: string; signOutOthers: boolean };

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128; // The Neon Auth (Better Auth) limit.

export function passwordProblem({ currentPassword, newPassword, confirm }: PasswordInput): string | null {
  if (!currentPassword) return "Enter your current password.";
  if (newPassword.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (newPassword.length > PASSWORD_MAX) return `Use ${PASSWORD_MAX} characters or fewer.`;
  if (newPassword !== confirm) return "The new passwords do not match.";
  return null;
}
