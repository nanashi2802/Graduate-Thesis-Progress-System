// P0-E03: each portal is open to its role only (FR-ACC-02, FR-ACC-06, BR-03).
import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/auth/neon-auth", () => ({ getAuth: () => ({}) }));
vi.mock("@/server/data/db", () => ({ getDb: () => ({}) }));
const { roleDecision } = await import("@/server/auth/session");

const actor = { userId: "u1", role: "student" as const, isActive: true };

describe("roleDecision", () => {
  it("opens the route to its role", () => {
    expect(roleDecision({ status: "ok", actor }, "student")).toEqual({ ok: true, actor });
  });

  // Issue #94: a refusal carries no reason, so the page cannot name a role. It carries the user's own home page.
  it.each(["adviser", "panel_member", "coordinator"] as const)("denies a Student the %s route, with their own home page", (role) => {
    expect(roleDecision({ status: "ok", actor }, role)).toEqual({ ok: false, home: "/student/dashboard" });
  });

  it("denies a sign-in with no account, with no home page", () => {
    expect(roleDecision({ status: "no_account" }, "student")).toEqual({ ok: false, home: null });
  });

  it("denies a deactivated account, with no home page", () => {
    expect(roleDecision({ status: "ok", actor: { ...actor, isActive: false } }, "student")).toEqual({ ok: false, home: null });
  });
});
