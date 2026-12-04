// R7d.2 with issue #93 (FR-ACC-01, D-23): after a sign-in, the app opens the link the user opened when it is a safe
// path in the user's own portal. Else the home page of the role. The no-account and deactivated rules do not change.
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/navigation", () => ({ redirect: () => {} }));
vi.mock("@/server/auth/neon-auth", () => ({ getAuth: () => ({ getSession: async () => ({ data: null }), signOut: async () => ({}) }) }));
vi.mock("@/server/data/db", () => ({ getDb: () => ({}) }));
vi.mock("@/server/data/actors", () => ({ resolveActor: async () => ({ userId: "u1", role: "student", isActive: true }) }));
const { afterSignInPath } = await import("@/server/auth/session");

const user = { id: "a", email: "s@example.test", emailVerified: true };

describe("afterSignInPath with next (issue #93)", () => {
  it("goes to a safe link in the own portal, with its query", async () => {
    expect(await afterSignInPath(user, "/student/pr/abc?commit=2")).toBe("/student/pr/abc?commit=2");
  });

  it.each([undefined, "/adviser/dashboard", "//evil.example/student", "https://evil.example/student/dashboard", "/login"])(
    "goes to the role home page for next = %s",
    async (next) => {
      expect(await afterSignInPath(user, next)).toBe("/student/dashboard");
    },
  );
});
