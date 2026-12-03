// The proxy (FR-ACC-01, NFR-01, D-23). Neon Auth's middleware turns `neon_auth_session_verifier` into the session
// cookie after a Google sign-in (issue #53).
// R7d.2: it also runs on the 4 portals, so a session refresh sets its cookies here, not inside a page render (a page
// cannot set cookies: "This page couldn't load", React #441). Issue #93: a portal request with no session cookie goes
// to /login?next=<path and query> before any page renders. This is an optimistic check only: the portal layouts
// (`RoleGate`) and the data layer still check each request (NFR-01). `next` is checked again after the sign-in
// (`safeNext`).
import { NextResponse, type NextRequest } from "next/server";
import { getAuth } from "@/server/auth/neon-auth";

/** Neon Auth's session cookie (`NEON_AUTH_SESSION_COOKIE_NAME` in `@neon/auth`, not exported). */
const SESSION_COOKIE = "__Secure-neon-auth.session_token";
const AFTER_SIGN_IN = "/auth/after-sign-in";

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname === AFTER_SIGN_IN) return getAuth().middleware({ loginUrl: "/login" })(request);
  const next = pathname + search;
  if (!request.cookies.has(SESSION_COOKIE)) {
    const to = new URL("/login", request.url);
    to.searchParams.set("next", next);
    return NextResponse.redirect(to);
  }
  return getAuth().middleware({ loginUrl: `/login?next=${encodeURIComponent(next)}` })(request);
}

// Next.js reads the matcher without running this file: keep plain literals here.
export const config = { matcher: ["/auth/after-sign-in", "/student/:path*", "/adviser/:path*", "/panel/:path*", "/coordinator/:path*"] };
