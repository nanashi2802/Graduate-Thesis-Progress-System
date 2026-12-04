import { ResponseCookies } from "next/dist/server/web/spec-extension/cookies";
import { NextRequest, NextResponse } from "next/server";
import { describe, expect, it, vi } from "vitest";

// The fake middleware sends a request with no `session` cookie to /login, as Neon Auth does. With it, Neon Auth
// clears the cookies of an ended session.
const CLEARED = "__Secure-neon-auth.session_token=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax";
vi.mock("@/server/auth/neon-auth", () => ({
  getAuth: () => ({
    middleware: () => async (request: NextRequest) =>
      request.cookies.has("session")
        ? NextResponse.next()
        : NextResponse.redirect(new URL("/login", request.url), { headers: { "set-cookie": CLEARED } }),
  }),
}));

const run = async (path: string, cookie = "") => {
  const { proxy } = await import("@/proxy");
  return proxy(new NextRequest(`http://localhost:3000${path}`, { headers: { cookie } }));
};

// The cookie as the browser reads it from the answer.
const saved = (response: Response) => new ResponseCookies(response.headers).get("return_to");

describe("proxy matcher (FR-ACC-01, FR-ACC-02, issues #53 and #91)", () => {
  // The middleware can write cookies. A page render cannot, so an ended session must be
  // cleared here, before a portal page renders, or the page crashes.
  it("covers the Google return and the four portals only", async () => {
    const { config } = await import("@/proxy");
    expect(config.matcher).toEqual([
      "/auth/after-sign-in",
      "/student/:path*",
      "/adviser/:path*",
      "/panel/:path*",
      "/coordinator/:path*",
    ]);
  });
});

describe("the return link (FR-ACC-01, NFR-01, issue #93)", () => {
  it("saves the path and the query of a signed-out portal request", async () => {
    const response = await run("/student/schedule?from=test");
    expect(response.headers.get("location")).toBe("http://localhost:3000/login");
    expect(saved(response)).toMatchObject({
      value: "/student/schedule?from=test",
      httpOnly: true,
      sameSite: "lax",
      secure: true,
      path: "/",
      maxAge: 600,
    });
  });

  it("keeps the cookies that clear an ended session (issue #91)", async () => {
    // The exact text: a lost `Max-Age=0` leaves the cookie in the browser.
    expect((await run("/student/schedule")).headers.getSetCookie()).toContain(CLEARED);
  });

  it("saves nothing for a request with a session", async () => {
    expect(saved(await run("/student/schedule", "session=1"))).toBeUndefined();
  });

  // A failed Google return must not replace the link that the user opened.
  it("saves nothing for the Google return", async () => {
    expect(saved(await run("/auth/after-sign-in"))).toBeUndefined();
  });
});
