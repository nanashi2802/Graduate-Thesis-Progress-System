// Issue #93 (FR-ACC-01, D-23): the link the user opened, from `/login?next=…`. The sign-in paths send it on, and
// `afterSignInPath` checks it (`safeNext`). The LOGIN page stays static, so the form reads it from the address.

/** The raw `next` value of a query string, or null. The server checks it. */
export function nextFromSearch(search: string): string | null {
  return new URLSearchParams(search).get("next");
}

/** The Google sign-in return link, with `next` when there is one. */
export function googleCallbackURL(next: string | null): string {
  return next ? `/auth/after-sign-in?next=${encodeURIComponent(next)}` : "/auth/after-sign-in";
}
