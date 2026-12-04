// R7d.2 with issue #93 (FR-ACC-01, D-23): both sign-in paths carry `next` to `afterSignInPath`, which checks it
// (`safeNext`). The email path sends it in the form; the Google path puts it on the return link.
import { describe, expect, it, vi } from "vitest";

const afterSignInPath = vi.fn(async (_user?: unknown, next?: unknown) => `/checked${String(next)}`);
vi.mock("@/server/auth/session", () => ({ afterSignInPath }));
const redirect = vi.fn((to: string) => {
  throw new Error(`redirect:${to}`);
});
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("server-only", () => ({}));
vi.mock("@/server/auth/neon-auth", () => ({ getAuth: () => ({}) }));
vi.mock("@/server/auth/admin", () => ({ neonSendSetLink: async () => {} }));
vi.mock("@/server/data/db", () => ({ getDb: () => ({}) }));
vi.mock("@/server/data/sign-in-limit", () => ({ clientIp: () => "1.2.3.4", withSignInLimit: async () => ({ kind: "ok", user: { id: "a", email: "s@example.test" } }) }));

describe("the next link on the sign-in paths (issue #93)", () => {
  it("the form reads next from the address, and the Google return link carries it", async () => {
    const { nextFromSearch, googleCallbackURL } = await import("@/app/(auth)/login/next-link");
    expect(nextFromSearch("?next=%2Fstudent%2Fpr%2Fabc%3Fcommit%3D2")).toBe("/student/pr/abc?commit=2");
    expect(nextFromSearch("?error=no_account")).toBeNull();
    expect(googleCallbackURL("/student/pr/abc?commit=2")).toBe("/auth/after-sign-in?next=%2Fstudent%2Fpr%2Fabc%3Fcommit%3D2");
    expect(googleCallbackURL(null)).toBe("/auth/after-sign-in");
  });

  it("the Google return passes next to afterSignInPath", async () => {
    const { GET } = await import("@/app/auth/after-sign-in/route");
    const { NextRequest } = await import("next/server");
    const res = await GET(new NextRequest("https://app.example.test/auth/after-sign-in?next=%2Fstudent%2Fdashboard"));
    expect(afterSignInPath).toHaveBeenCalledWith(undefined, "/student/dashboard");
    expect(res.headers.get("location")).toBe("https://app.example.test/checked/student/dashboard");
  });

  it("the email sign-in passes the form's next to afterSignInPath", async () => {
    const { signInWithEmail } = await import("@/app/(auth)/login/actions");
    const form = new FormData();
    form.set("email", "s@example.test");
    form.set("password", "pw");
    form.set("next", "/student/pr/abc");
    await expect(signInWithEmail({}, form)).rejects.toThrow("redirect:/checked/student/pr/abc");
    expect(afterSignInPath).toHaveBeenLastCalledWith({ id: "a", email: "s@example.test" }, "/student/pr/abc");
  });
});
