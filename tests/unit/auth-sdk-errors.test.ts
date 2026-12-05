// The Neon Auth SDK rewrites the error codes of the auth server. These tests run the real SDK
// against a fake server answer, so the app matches what the SDK gives (issue #91, FR-ACC-01, BR-18).
// The fake answers are the ones that Neon Auth gave on the development branch on 1 Dec 2026.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Db } from "@/server/data/db";
import { makeTestDb } from "../support/test-db";

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ origin: "http://localhost:3000" }),
  cookies: async () => ({ getAll: () => [], get: () => undefined, set: () => {} }),
}));

const answer = (status: number, code: string, message: string) =>
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ code, message }, { status })));

let db: Db;
beforeAll(async () => {
  vi.stubEnv("NEON_AUTH_BASE_URL", "https://auth.example.test/db/auth");
  vi.stubEnv("NEON_AUTH_COOKIE_SECRET", "fake-secret-for-tests-only-0123456789");
  ({ db } = await makeTestDb());
});
afterAll(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const input = { currentPassword: "old password", newPassword: "new password", confirm: "new password", signOutOthers: false };

describe("changeOwnPassword through the SDK", () => {
  const change = async (userId: string) => {
    const { changeOwnPassword } = await import("@/server/auth/account");
    return changeOwnPassword(db, { userId }, input);
  };

  it("names a wrong current password", async () => {
    answer(400, "INVALID_PASSWORD", "Invalid password");
    await expect(change("00000000-0000-4000-8000-00000000000a")).resolves.toEqual({
      error: "The current password is not correct.",
      field: "currentPassword",
    });
  });

  it("does not blame the password for an ended session", async () => {
    answer(401, "UNAUTHORIZED", "Unauthorized");
    await expect(change("00000000-0000-4000-8000-00000000000b")).resolves.toEqual({
      error: "The system could not change the password. Sign in again, then try again.",
    });
  });
});

describe("neonMoveAuthEmail through the SDK", () => {
  const move = async () => {
    const { neonMoveAuthEmail } = await import("@/server/auth/admin");
    return neonMoveAuthEmail({ authUserId: "auth-1", email: "new@example.test", previousEmail: "old@example.test", revokeAccess: true });
  };

  it("gives the reason for an address that another sign-in uses", async () => {
    answer(400, "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL", "User already exists. Use another email.");
    await expect(move()).rejects.toThrow("Neon Auth already has a sign-in with this email address.");
  });

  it("gives the reason for a Coordinator with no admin right", async () => {
    answer(403, "YOU_ARE_NOT_ALLOWED_TO_UPDATE_USERS", "You are not allowed to update users");
    await expect(move()).rejects.toThrow("Your sign-in cannot change sign-in accounts. Ask the first Coordinator.");
  });
});
