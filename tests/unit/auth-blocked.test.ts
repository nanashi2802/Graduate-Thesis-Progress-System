// Issue #129 (FR-PRV-04): a blocked account is signed out with error=blocked and has no portal.
import { describe, expect, it, vi } from "vitest";
import { loginErrorMessage } from "@/app/(auth)/login/errors";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/navigation", () => ({ redirect: () => {} }));
const signOut = vi.fn(async () => ({}));
vi.mock("@/server/auth/neon-auth", () => ({ getAuth: () => ({ getSession: async () => ({ data: null }), signOut }) }));
vi.mock("@/server/data/db", () => ({ getDb: () => ({}) }));
let actor = { userId: "u1", role: "student", isActive: true, isBlocked: false };
vi.mock("@/server/data/actors", () => ({ resolveActor: async () => actor }));
const { afterSignInPath, roleDecision } = await import("@/server/auth/session");

const user = { id: "a", email: "s@example.test", emailVerified: true };

describe("a blocked sign-in", () => {
  it("signs out and goes to /login?error=blocked", async () => {
    actor = { userId: "u1", role: "student", isActive: true, isBlocked: true };
    signOut.mockClear();
    expect(await afterSignInPath(user)).toBe("/login?error=blocked");
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it("a deactivated account keeps its own message, even when also blocked", async () => {
    actor = { userId: "u1", role: "student", isActive: false, isBlocked: true };
    expect(await afterSignInPath(user)).toBe("/login?error=deactivated");
  });

  it("an unblocked account goes to its portal", async () => {
    actor = { userId: "u1", role: "student", isActive: true, isBlocked: false };
    expect(await afterSignInPath(user)).toBe("/student/dashboard");
  });

  it("has no portal access", () => {
    expect(roleDecision({ status: "ok", actor: { userId: "u1", role: "student", isActive: true, isBlocked: true } }, "student")).toEqual({
      ok: false,
      home: null,
    });
  });

  it("shows a fixed message on /login", () => {
    expect(loginErrorMessage("blocked")).toMatch(/blocked after a privacy request/);
  });
});
