// Neon Auth's middleware turns `neon_auth_session_verifier` into the session cookie after a
// Google sign-in (FR-ACC-01, D-23, issue #53). On the portals it also sends a user whose session
// ended to /login. A page render cannot write cookies, so without this an ended session
// crashes the page (FR-ACC-02, issue #91). Portal pages keep their own role checks (NFR-01).
import type { NextRequest } from "next/server";
import { getAuth } from "@/server/auth/neon-auth";

export function proxy(request: NextRequest) {
  return getAuth().middleware({ loginUrl: "/login" })(request);
}

export const config = {
  matcher: ["/auth/after-sign-in", "/student/:path*", "/adviser/:path*", "/panel/:path*", "/coordinator/:path*"],
};
