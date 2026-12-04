// The link that a signed-out user opened (issue #93, FR-ACC-01, FR-ACC-02, NFR-01, D-23). The proxy saves it in a
// short-lived cookie, and the sign-in (email or Google) goes back to it. Server only.
// A cookie, not `?next=`: the Google sign-in leaves the app. The value comes from the browser, so check it here.
import "server-only";
import { cookies } from "next/headers";
import { PORTAL } from "./session";

export const RETURN_COOKIE = "return_to";

const ORIGIN = "http://app.invalid";
// A backslash, a control character, or an encoded control character.
const UNSAFE = /[\\\x00-\x1f\x7f]|%([01][0-9a-f]|7f)/i;

/** The path and query of `value` when it is a safe path in the portal of `home`, else null (OWASP open redirect). */
export function safeReturnPath(value: string | undefined, home: string): string | null {
  if (!value?.startsWith("/") || value.startsWith("//") || UNSAFE.test(value)) return null;
  const url = new URL(value, ORIGIN);
  const portal = home.slice(0, home.indexOf("/", 1) + 1); // "/student/"
  // The check reads the parsed path, so `..` and `%2e%2e` cannot leave the portal.
  return url.origin === ORIGIN && url.pathname.startsWith(portal) ? url.pathname + url.search : null;
}

/** Where a sign-in goes: the saved link when it is safe, else `home`. One use: the cookie goes away. */
export async function returnTo(home: string): Promise<string> {
  const store = await cookies();
  const saved = store.get(RETURN_COOKIE)?.value;
  store.delete(RETURN_COOKIE);
  if (!Object.values(PORTAL).includes(home)) return home; // For example `/login?error=...`.
  return safeReturnPath(saved, home) ?? home;
}
