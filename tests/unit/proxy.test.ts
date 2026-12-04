// R7d.2 (FR-ACC-01, NFR-01, NFR-04) and issue #93: the proxy runs on the 4 portals. A request with no session cookie
// goes to /login?next=<path and query> before any page renders. A request with a session cookie goes through the
// Neon Auth middleware, so a session refresh sets its cookies here and never inside a page render. The portal layouts
// and the data layer still check each request (NFR-01).
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const handler = vi.fn(async () => new Response(null, { status: 200, headers: { "x-from": "neon-auth" } }));
const middleware = vi.fn((config: { loginUrl: string }) => (void config, handler));
vi.mock("@/server/auth/neon-auth", () => ({ getAuth: () => ({ middleware }) }));
const { proxy, config } = await import("@/proxy");

const SESSION = "__Secure-neon-auth.session_token";
const req = (path: string, cookie?: string) => new NextRequest(new URL(path, "https://app.example.test"), cookie ? { headers: { cookie } } : undefined);

beforeEach(() => {
  middleware.mockClear();
  handler.mockClear();
});

describe("proxy (R7d.2, issue #93)", () => {
  it("matches the Google sign-in return and the 4 portals", () => {
    expect(config.matcher).toEqual(["/auth/after-sign-in", "/student/:path*", "/adviser/:path*", "/panel/:path*", "/coordinator/:path*"]);
  });

  it("sends a signed-out portal request to /login with the path and query in next, before any render", async () => {
    const res = await proxy(req("/student/pr/abc?commit=2&page=4"));
    expect(res.status).toBe(307);
    const to = new URL(res.headers.get("location")!);
    expect(to.pathname).toBe("/login");
    expect(to.searchParams.get("next")).toBe("/student/pr/abc?commit=2&page=4");
    expect([...to.searchParams.keys()]).toEqual(["next"]);
    expect(middleware).not.toHaveBeenCalled();
  });

  it("runs the Neon Auth middleware for a portal request with a session cookie, with the same next on its login link", async () => {
    const res = await proxy(req("/panel/defense/d1", `${SESSION}=abc`));
    expect(res.headers.get("x-from")).toBe("neon-auth");
    expect(middleware).toHaveBeenCalledWith({ loginUrl: "/login?next=%2Fpanel%2Fdefense%2Fd1" });
  });

  it("runs the middleware on the Google sign-in return with the plain login link", async () => {
    await proxy(req("/auth/after-sign-in?next=%2Fstudent%2Fdashboard", `${SESSION}=abc`));
    expect(middleware).toHaveBeenCalledWith({ loginUrl: "/login" });
  });
});
