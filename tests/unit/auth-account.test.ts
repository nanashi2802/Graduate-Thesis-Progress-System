// A signed-in user changes their own password (issue #91, FR-ACC-01, NFR-01, issue #57).
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/server/data/db";
import * as s from "@/server/data/schema";
import { makeUser } from "../support/fixtures";
import { makeTestDb } from "../support/test-db";

const changePassword = vi.fn();
const signedIn = vi.fn();
let db: Db;
vi.mock("@/server/auth/neon-auth", () => ({ getAuth: () => ({ changePassword }) }));
vi.mock("@/server/auth/session", () => ({ getSessionState: () => signedIn() }));
vi.mock("@/server/data/db", () => ({ getDb: () => db }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-real-ip": "203.0.113.7" }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { changeOwnPassword } = await import("@/server/auth/account");
const { changePasswordAction } = await import("@/app/_lib/account-actions");

const who = { userId: "00000000-0000-4000-8000-000000000001" };
const input = { currentPassword: " old password ", newPassword: "new password", confirm: "new password", signOutOthers: true };
// The shapes that the SDK gives (see auth-sdk-errors.test.ts).
const refused = (status: number, code: string, message = "x") => ({ data: null, error: { status, code, message } });
const wrong = () => refused(401, "invalid_credentials", "Invalid email or password");

beforeEach(async () => {
  ({ db } = await makeTestDb());
  changePassword.mockReset().mockResolvedValue({ data: {}, error: null });
});

describe("changeOwnPassword", () => {
  // Issue 11: each refusal names its field, so the form moves the focus there.
  it.each([
    [{ currentPassword: "" }, "Enter your current password.", "currentPassword"],
    [{ newPassword: "short", confirm: "short" }, "Use at least 8 characters.", "newPassword"],
    [{ newPassword: "x".repeat(129), confirm: "x".repeat(129) }, "Use 128 characters or fewer.", "newPassword"],
    [{ confirm: "other password" }, "The new passwords do not match.", "confirm"],
  ])("refuses %o with no call", async (part, error, field) => {
    await expect(changeOwnPassword(db, who, { ...input, ...part })).resolves.toEqual({ error, field });
    expect(changePassword).not.toHaveBeenCalled();
  });

  it("sends the current password and signs out other devices", async () => {
    await expect(changeOwnPassword(db, who, input)).resolves.toEqual({ ok: "Password changed. Other devices are signed out." });
    expect(changePassword).toHaveBeenCalledWith({
      currentPassword: " old password ",
      newPassword: "new password",
      revokeOtherSessions: true,
    });
  });

  it("keeps the other sessions when the user does not ask", async () => {
    await expect(changeOwnPassword(db, who, { ...input, signOutOthers: false })).resolves.toEqual({ ok: "Password changed." });
    expect(changePassword).toHaveBeenCalledWith(expect.objectContaining({ revokeOtherSessions: false }));
  });

  it("refuses a wrong current password", async () => {
    changePassword.mockResolvedValue(wrong());
    await expect(changeOwnPassword(db, who, input)).resolves.toEqual({ error: "The current password is not correct.", field: "currentPassword" });
  });

  it("does not blame the password for another refusal", async () => {
    changePassword.mockResolvedValue(refused(401, "invalid_credentials", "Unauthorized"));
    await expect(changeOwnPassword(db, who, input)).resolves.toEqual({
      error: "The system could not change the password. Sign in again, then try again.",
    });
  });

  it("stops the 6th wrong try in 15 minutes before it reaches Neon Auth", async () => {
    changePassword.mockResolvedValue(wrong());
    for (let i = 0; i < 5; i++) await changeOwnPassword(db, who, input);
    await expect(changeOwnPassword(db, who, input)).resolves.toEqual({
      error: "Too many attempts. Wait 15 minutes, then try again.",
    });
    expect(changePassword).toHaveBeenCalledTimes(5);
  });

  // Issue 10: the account check has its own counter, so the email sign-in stays open.
  it("does not lock the email sign-in after 5 wrong current passwords", async () => {
    const { withSignInLimit } = await import("@/server/data/sign-in-limit");
    changePassword.mockResolvedValue(wrong());
    for (let i = 0; i < 6; i++) await changeOwnPassword(db, who, input);
    const signIn = await withSignInLimit(db, { email: "ana@example.test", ip: "203.0.113.7" }, async () => ({ user: true }));
    expect(signIn.kind).toBe("ok");
  });

  const unavailable = { error: "The password change is not available now. Try again in a few minutes." };

  it("says that the service is not available on a server error", async () => {
    changePassword.mockResolvedValue(refused(502, "NETWORK_ERROR"));
    await expect(changeOwnPassword(db, who, input)).resolves.toEqual(unavailable);
  });

  it("says that the service is not available when the call throws", async () => {
    changePassword.mockRejectedValue(new Error("fetch failed"));
    await expect(changeOwnPassword(db, who, input)).resolves.toEqual(unavailable);
  });
});

describe("changePasswordAction (NFR-01)", () => {
  const form = () => {
    const f = new FormData();
    for (const [k, v] of Object.entries({ ...input, signOutOthers: "on", userId: "someone-else", email: "other@example.test" })) {
      f.set(k, String(v));
    }
    return f;
  };

  it("acts on the signed-in account only, with the password as typed", async () => {
    const me = await makeUser(db, "student");
    signedIn.mockResolvedValue({ status: "ok", actor: { userId: me.id, role: "student", isActive: true } });
    await expect(changePasswordAction({}, form())).resolves.toEqual({ ok: "Password changed. Other devices are signed out." });
    expect(changePassword).toHaveBeenCalledWith({ currentPassword: " old password ", newPassword: "new password", revokeOtherSessions: true });
    expect(await db.select().from(s.signInAttempt)).toEqual([]);
  });

  it.each([
    ["a signed-out visitor", { status: "signed_out" }],
    ["a deactivated account", { status: "ok", actor: { userId: "00000000-0000-0000-0000-000000000001", role: "student", isActive: false } }],
  ])("refuses %s", async (_name, state) => {
    signedIn.mockResolvedValue(state);
    await expect(changePasswordAction({}, form())).resolves.toEqual({ error: "You cannot do this action." });
    expect(changePassword).not.toHaveBeenCalled();
  });
});
