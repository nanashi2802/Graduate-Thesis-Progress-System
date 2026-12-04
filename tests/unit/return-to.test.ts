// Issue #93: a signed-out portal link returns to that link after the sign-in, with the safe-path rule
// (OWASP open redirect). FR-ACC-01, FR-ACC-02, NFR-01, D-23.
import { appendMutableCookies, MutableRequestCookiesAdapter } from "next/dist/server/web/spec-extension/adapters/request-cookies";
import { RequestCookies } from "next/dist/server/web/spec-extension/cookies";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

// The real cookie store of a Next route handler, so the test sees what reaches the response.
let store: ReturnType<typeof MutableRequestCookiesAdapter.wrap>;
const open = (value?: string) => {
  const headers = new Headers(value ? { cookie: `return_to=${encodeURIComponent(value)}` } : {});
  store = MutableRequestCookiesAdapter.wrap(new RequestCookies(headers));
};
vi.mock("next/headers", () => ({ cookies: async () => store }));

const session = vi.hoisted(() => ({ afterSignInPath: vi.fn() }));
vi.mock("@/server/auth/session", () => ({
  ...session,
  PORTAL: { student: "/student/dashboard", adviser: "/adviser/dashboard", panel_member: "/panel/dashboard", coordinator: "/coordinator/dashboard" },
}));

const { returnTo, safeReturnPath } = await import("@/server/auth/return-to");
const HOME = "/student/dashboard";

/** The `Set-Cookie` header that Next adds to the answer of a route handler. */
const sent = (headers = new Headers()) => {
  appendMutableCookies(headers, store);
  return headers.get("set-cookie") ?? "";
};

describe("safeReturnPath (issue #93)", () => {
  it.each([
    ["/student/schedule?x=1", "/student/schedule?x=1"],
    ["/student/dashboard", "/student/dashboard"],
  ])("keeps %s", (value, result) => expect(safeReturnPath(value, HOME)).toBe(result));

  it.each([
    "/coordinator/users",
    "//evil.example",
    "/\\evil.example",
    "\\evil",
    "https://evil.example",
    "javascript:alert(1)",
    "/%2F%2Fevil.example",
    "/student/%0d%0aX",
    "/student/\r\nX",
    "/student/\tX",
    "/student/%7f",
    "/student/../coordinator/users",
    "/student/%2e%2e/coordinator/users",
    "/studentx/schedule",
    "student/schedule",
    "",
    undefined,
  ])("refuses %j", (value) => expect(safeReturnPath(value, HOME)).toBeNull());
});

describe("returnTo (issue #93)", () => {
  it("gives the saved link and deletes the cookie", async () => {
    open("/student/schedule?from=test");
    await expect(returnTo(HOME)).resolves.toBe("/student/schedule?from=test");
    expect(sent()).toMatch(/return_to=;.*Expires=Thu, 01 Jan 1970/);
  });

  it("gives the home page for an unsafe link, and still deletes the cookie", async () => {
    open("//evil.example");
    await expect(returnTo(HOME)).resolves.toBe(HOME);
    expect(sent()).toMatch(/return_to=;/);
  });

  it("keeps a home page that is no portal, and still deletes the cookie", async () => {
    open("/student/schedule");
    await expect(returnTo("/login?error=no_account")).resolves.toBe("/login?error=no_account");
    expect(sent()).toMatch(/return_to=;/);
  });

  it("gives the home page with no cookie", async () => {
    open();
    await expect(returnTo(HOME)).resolves.toBe(HOME);
  });
});

describe("the Google return (D-23, issue #93)", () => {
  const google = async () => {
    const { GET } = await import("@/app/auth/after-sign-in/route");
    return GET(new NextRequest("http://localhost:3000/auth/after-sign-in"));
  };
  beforeEach(() => session.afterSignInPath.mockResolvedValue(HOME));

  it("goes to the saved link, and the answer deletes the cookie", async () => {
    open("/student/schedule?from=test");
    const response = await google();
    expect(response.headers.get("location")).toBe("http://localhost:3000/student/schedule?from=test");
    expect(sent(new Headers(response.headers))).toMatch(/return_to=;/);
  });

  it("goes to the home page for another role's link", async () => {
    open("/coordinator/users");
    expect((await google()).headers.get("location")).toBe(`http://localhost:3000${HOME}`);
  });
});
