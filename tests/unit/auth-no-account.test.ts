// A Google sign-in with no app account leaves no Neon Auth user behind (FR-ACC-04, D-23, AD-A-005).
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/navigation", () => ({ redirect: () => {} }));
const user = { id: "auth-1", email: "stranger@example.test", emailVerified: true };
const signOut = vi.fn(async () => ({}));
vi.mock("@/server/auth/neon-auth", () => ({ getAuth: () => ({ getSession: async () => ({ data: { user } }), signOut }) }));
vi.mock("@/server/data/db", () => ({ getDb: () => ({}) }));
let actor: unknown = null;
const removeUnknownGoogleUser = vi.fn<(db: unknown, authUserId: string) => Promise<void>>();
vi.mock("@/server/data/actors", () => ({ resolveActor: async () => actor, removeUnknownGoogleUser }));
const { afterSignInPath } = await import("@/server/auth/session");

beforeEach(() => {
  actor = null;
  signOut.mockClear();
  removeUnknownGoogleUser.mockReset().mockResolvedValue(undefined);
});

describe("a sign-in with no app account", () => {
  // The Google return passes no user, so the id comes from the session.
  it.each([["the Google return", undefined], ["the email form", user]])("signs out, then removes the user after %s", async (_name, given) => {
    expect(await afterSignInPath(given)).toBe("/login?error=no_account");
    expect(removeUnknownGoogleUser).toHaveBeenCalledWith(expect.anything(), "auth-1");
    expect(signOut.mock.invocationCallOrder[0]).toBeLessThan(removeUnknownGoogleUser.mock.invocationCallOrder[0]!);
  });

  it("still shows the reason when the delete fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    removeUnknownGoogleUser.mockRejectedValue(new Error("x"));
    expect(await afterSignInPath()).toBe("/login?error=no_account");
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });

  it.each([
    ["deactivated", { isActive: false, isBlocked: false }],
    ["blocked", { isActive: true, isBlocked: true }],
  ])("keeps the user of a %s account (FR-ACC-06)", async (error, flags) => {
    actor = { userId: "u1", role: "student", ...flags };
    expect(await afterSignInPath()).toBe(`/login?error=${error}`);
    expect(removeUnknownGoogleUser).not.toHaveBeenCalled();
  });
});
