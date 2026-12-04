// Neon Auth's middleware turns `neon_auth_session_verifier` into the session cookie after a
// Google sign-in (FR-ACC-01, D-23, issue #53). On the portals it also sends a user whose session
// ended to /login. A page render cannot write cookies, so without this an ended session
// crashes the page (FR-ACC-02, issue #91). Portal pages keep their own role checks (NFR-01).
// A portal link that goes to /login is saved, so the sign-in returns to it (issue #93).
import type { NextRequest } from "next/server";
import { getAuth } from "@/server/auth/neon-auth";
import { RETURN_COOKIE } from "@/server/auth/return-to";

export async function proxy(request: NextRequest) {
  const response = await getAuth().middleware({ loginUrl: "/login" })(request);
  const { pathname, search } = request.nextUrl;
  const location = response.headers.get("location");
  // Not the Google return: a failed one must not replace the link that the user opened.
  if (location && new URL(location, request.url).pathname === "/login" && !pathname.startsWith("/auth/")) {
    // Append the header. `response.cookies.set` writes the others again and drops their `Max-Age=0`, so the
    // cookies of an ended session would stay (issue #91). `Lax` survives the Google redirect, a top-level GET.
    const secure = process.env.NODE_ENV === "development" ? "" : "; Secure";
    const value = encodeURIComponent(pathname + search);
    response.headers.append("set-cookie", `${RETURN_COOKIE}=${value}; Path=/; Max-Age=600; HttpOnly; SameSite=Lax${secure}`);
  }
  return response;
}

export const config = {
  matcher: ["/auth/after-sign-in", "/student/:path*", "/adviser/:path*", "/panel/:path*", "/coordinator/:path*"],
};
