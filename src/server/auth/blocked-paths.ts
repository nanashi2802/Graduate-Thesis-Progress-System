// Auth API paths that the browser never needs (FR-ACC-06, BR-19, D-23, AD-A-010).
// Admin calls (for example remove-user or impersonate) would break "accounts are deactivated,
// never deleted". Sign-up is off. The server calls `admin/create-user` directly (AD-A-006).
// Email sign-in goes only through the server action `signInWithEmail`, so the app's own
// rate limit always runs (issue #57). The password change goes only through a server action
// for the same reason (issue #91). A user never changes their own name or email address, because
// emails go to the address the Coordinator entered (FR-NTF-08). Google links at sign-in, so the
// app uses no link or unlink call. The browser uses this proxy for Google sign-in only.
const BLOCKED_HEADS = new Set(["admin", "delete-user", "change-password", "change-email", "update-user", "unlink-account", "link-social"]);

export function isBlockedAuthPath(path: string[]): boolean {
  const [head, next] = path;
  return BLOCKED_HEADS.has(head ?? "") || (next === "email" && (head === "sign-up" || head === "sign-in"));
}
