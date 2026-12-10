// A Coordinator-made account gets a verified email in Neon Auth, so a Google sign-in with the
// same address links to it (D-23, FR-ACC-01, FR-ACC-05, Google linking finding of 30 Nov 2026).
// Better Auth refuses to link when the local email is not verified (`requireLocalEmailVerified`).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InputProblem } from "@/server/data/coordinator";

const createUser = vi.fn();
const updateUser = vi.fn();
const setUserPassword = vi.fn();
const revokeUserSessions = vi.fn();
const requestPasswordReset = vi.fn();
vi.mock("@/server/auth/neon-auth", () => ({ getAuth: () => ({ admin: { createUser, updateUser, setUserPassword, revokeUserSessions }, requestPasswordReset }) }));
const { neonCreateAuthUser, neonMoveAuthEmail, neonResetPassword } = await import("@/server/auth/admin");

describe("neonCreateAuthUser", () => {
  beforeEach(() => createUser.mockReset());

  it("makes the Neon Auth user with a verified email address", async () => {
    createUser.mockResolvedValue({ data: { user: { id: "auth-1" } }, error: null });
    await expect(neonCreateAuthUser({ name: "A", email: "a@example.test", password: "p" })).resolves.toEqual({ authUserId: "auth-1" });
    expect(createUser).toHaveBeenCalledWith(
      expect.objectContaining({ email: "a@example.test", role: "user", data: { emailVerified: true } }),
    );
  });

  it("throws when Neon Auth makes no user", async () => {
    createUser.mockResolvedValue({ data: null, error: { message: "no" } });
    await expect(neonCreateAuthUser({ name: "A", email: "a@example.test", password: "p" })).rejects.toThrow(/did not make the user/);
  });
});

describe("neonMoveAuthEmail (issue #91, FR-ACC-05, D-23)", () => {
  const input = { authUserId: "auth-1", email: "new@example.test", previousEmail: "old@example.test", revokeAccess: true };
  const ok = { data: {}, error: null };
  const refused = (status: number, code: string, message = "x") => ({ data: null, error: { status, code, message } });

  beforeEach(() => {
    for (const f of [updateUser, setUserPassword, revokeUserSessions]) f.mockReset().mockResolvedValue(ok);
  });

  it("sets the new address as verified", async () => {
    await neonMoveAuthEmail(input);
    expect(updateUser).toHaveBeenCalledWith({ userId: "auth-1", data: { email: "new@example.test", emailVerified: true } });
  });

  it("replaces the password with a random one, then ends the sessions", async () => {
    await neonMoveAuthEmail(input);
    await neonMoveAuthEmail(input);
    const [first, second] = setUserPassword.mock.calls.map((call) => call[0] as { userId: string; newPassword: string });
    expect(first).toEqual({ userId: "auth-1", newPassword: expect.stringMatching(/^[\w-]{32}$/) });
    expect(second!.newPassword).not.toBe(first!.newPassword);
    expect(revokeUserSessions).toHaveBeenCalledWith({ userId: "auth-1" });
    expect(setUserPassword.mock.invocationCallOrder[0]).toBeLessThan(revokeUserSessions.mock.invocationCallOrder[0]!);
  });

  it("keeps the password and sessions when it must not remove the access", async () => {
    await neonMoveAuthEmail({ ...input, revokeAccess: false });
    expect(setUserPassword).not.toHaveBeenCalled();
    expect(revokeUserSessions).not.toHaveBeenCalled();
  });

  it("gives the reason for an address that another sign-in uses", async () => {
    updateUser.mockResolvedValue(refused(400, "validation_failed", "User already exists. Use another email."));
    await expect(neonMoveAuthEmail(input)).rejects.toThrow("Neon Auth already has a sign-in with this email address.");
    await expect(neonMoveAuthEmail(input)).rejects.toThrow(InputProblem);
    expect(setUserPassword).not.toHaveBeenCalled();
  });

  it("gives the reason for a Coordinator with no admin right", async () => {
    updateUser.mockResolvedValue(refused(403, "feature_not_supported"));
    await expect(neonMoveAuthEmail(input)).rejects.toThrow("Your sign-in cannot change sign-in accounts. Ask the first Coordinator.");
  });

  // After a session error the password is already new, so the error is the notice (issue #91).
  it.each([
    ["password", setUserPassword, "Neon Auth did not"],
    ["session", revokeUserSessions, "The save did not finish"],
  ])("stops on a %s error", async (_name, call, message) => {
    call.mockResolvedValue(refused(500, "INTERNAL_ERROR"));
    await expect(neonMoveAuthEmail(input)).rejects.toThrow(message);
  });
});

describe("neonMoveAuthEmail after a half-finished change (issue #91, BR-18)", () => {
  const input = { authUserId: "auth-1", email: "new@example.test", previousEmail: "old@example.test", revokeAccess: true };
  const ok = { data: {}, error: null };
  const fail = { data: null, error: { status: 500, message: "x" } };
  const addresses = () => updateUser.mock.calls.map((call) => (call[0] as { data: { email: string } }).data.email);

  beforeEach(() => {
    for (const f of [updateUser, setUserPassword, revokeUserSessions]) f.mockReset().mockResolvedValue(ok);
  });

  it.each([
    ["password", setUserPassword, "Neon Auth did not"],
    ["session", revokeUserSessions, "The save did not finish"],
  ])("puts the old address back after a %s error", async (_name, call, message) => {
    call.mockResolvedValue(fail);
    await expect(neonMoveAuthEmail(input)).rejects.toThrow(message);
    expect(addresses()).toEqual(["new@example.test", "old@example.test"]);
  });

  it("changes nothing back when the address change itself fails", async () => {
    updateUser.mockResolvedValue(fail);
    await expect(neonMoveAuthEmail(input)).rejects.toThrow("Neon Auth did not");
    expect(addresses()).toEqual(["new@example.test"]);
  });

  // Issue 5: the password is gone once it is replaced, so the user needs a link at the address that stays.
  it("sends a password link to the old address when the save fails after the password changed", async () => {
    requestPasswordReset.mockReset().mockResolvedValue({ error: null });
    revokeUserSessions.mockResolvedValue(fail);
    await expect(neonMoveAuthEmail(input)).rejects.toThrow(InputProblem);
    await expect(neonMoveAuthEmail(input)).rejects.toThrow(
      "The save did not finish, and the address is still old@example.test. The old password no longer works, so a password link went to old@example.test. If it does not arrive, tell the user to use Forgot password.",
    );
    expect(requestPasswordReset).toHaveBeenCalledWith(expect.objectContaining({ email: "old@example.test" }));
  });

  it("gives the same notice when the link itself fails", async () => {
    requestPasswordReset.mockReset().mockResolvedValue({ error: { message: "x" } });
    revokeUserSessions.mockResolvedValue(fail);
    await expect(neonMoveAuthEmail(input)).rejects.toThrow("tell the user to use Forgot password");
  });

  it("sends no link when the password did not change", async () => {
    requestPasswordReset.mockReset().mockResolvedValue({ error: null });
    setUserPassword.mockResolvedValue(fail);
    await expect(neonMoveAuthEmail(input)).rejects.toThrow("Neon Auth did not");
    expect(requestPasswordReset).not.toHaveBeenCalled();
  });

  it("sends a password link to the address it puts back, when asked", async () => {
    requestPasswordReset.mockReset().mockResolvedValue({ error: null });
    await neonMoveAuthEmail({ ...input, revokeAccess: false, sendSetLink: true });
    expect(requestPasswordReset).toHaveBeenCalledWith(expect.objectContaining({ email: "new@example.test" }));
  });

  it("tells the Coordinator what to do when the old address cannot go back", async () => {
    revokeUserSessions.mockResolvedValue(fail);
    updateUser.mockResolvedValueOnce(ok).mockResolvedValue(fail);
    await expect(neonMoveAuthEmail(input)).rejects.toThrow(
      "The sign-in address is now new@example.test, but the save did not finish. Save new@example.test again.",
    );
  });
});

describe("neonResetPassword (D-32, FR-ACC-05)", () => {
  const ok = { data: {}, error: null };
  beforeEach(() => {
    for (const f of [setUserPassword, revokeUserSessions]) f.mockReset().mockResolvedValue(ok);
    vi.stubEnv("RESET_DEFAULT_PASSWORD", "fake-default-pass-123");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("sets the default password, then ends the sessions", async () => {
    const onPasswordSet = vi.fn(async () => {});
    await neonResetPassword({ authUserId: "auth-1", onPasswordSet });
    expect(setUserPassword).toHaveBeenCalledExactlyOnceWith({ userId: "auth-1", newPassword: "fake-default-pass-123" });
    expect(revokeUserSessions).toHaveBeenCalledExactlyOnceWith({ userId: "auth-1" });
    // Order: password, then the audit callback, then the sessions.
    expect(setUserPassword.mock.invocationCallOrder[0]).toBeLessThan(onPasswordSet.mock.invocationCallOrder[0]!);
    expect(onPasswordSet.mock.invocationCallOrder[0]).toBeLessThan(revokeUserSessions.mock.invocationCallOrder[0]!);
  });

  it("still ends the sessions when the audit callback fails", async () => {
    const onPasswordSet = vi.fn(async () => {
      throw new Error("audit down");
    });
    const e = await neonResetPassword({ authUserId: "auth-1", onPasswordSet }).catch((x) => x);
    expect(e).toBeInstanceOf(InputProblem);
    expect(String(e.message)).toMatch(/audit record was not saved/);
    expect(revokeUserSessions).toHaveBeenCalledExactlyOnceWith({ userId: "auth-1" });
  });

  it("names the audit failure when ending the sessions fails too", async () => {
    revokeUserSessions.mockResolvedValue({ data: null, error: { status: 500, message: "boom" } });
    const onPasswordSet = vi.fn(async () => {
      throw new Error("audit down");
    });
    const e = await neonResetPassword({ authUserId: "auth-1", onPasswordSet }).catch((x) => x);
    expect(String(e.message)).toMatch(/audit record was not saved/);
    expect(String(e.message)).not.toMatch(/end the sessions/);
  });

  it("names the session step when only ending the sessions fails", async () => {
    revokeUserSessions.mockResolvedValue({ data: null, error: { status: 500, message: "boom" } });
    await expect(neonResetPassword({ authUserId: "auth-1", onPasswordSet: async () => {} })).rejects.toThrow(/end the sessions/);
  });

  it("does not run the audit callback when the password step fails", async () => {
    setUserPassword.mockResolvedValue({ data: null, error: { status: 500, message: "boom" } });
    const onPasswordSet = vi.fn(async () => {});
    await expect(neonResetPassword({ authUserId: "auth-1", onPasswordSet })).rejects.toThrow();
    expect(onPasswordSet).not.toHaveBeenCalled();
  });

  it("changes nothing when the secret is missing or too short, and never names it in the message", async () => {
    for (const bad of ["", "short"]) {
      vi.stubEnv("RESET_DEFAULT_PASSWORD", bad);
      const e = await neonResetPassword({ authUserId: "auth-1", onPasswordSet: async () => {} }).catch((x) => x);
      expect(e).toBeInstanceOf(InputProblem);
      if (bad) expect(String(e.message)).not.toContain(bad);
    }
    expect(setUserPassword).not.toHaveBeenCalled();
    expect(revokeUserSessions).not.toHaveBeenCalled();
  });

  it("does not put the secret in the error when Neon Auth refuses", async () => {
    setUserPassword.mockResolvedValue({ data: null, error: { status: 500, message: "boom" } });
    const e = await neonResetPassword({ authUserId: "auth-1", onPasswordSet: async () => {} }).catch((x) => x);
    expect(String(e.message)).not.toContain("fake-default-pass-123");
    expect(revokeUserSessions).not.toHaveBeenCalled();
  });
});

describe("neonRemoveAuthUser (FR-PRV-05, issue #130)", () => {
  const removeUser = vi.fn();
  beforeEach(() => removeUser.mockReset());
  it("removes the user, and treats a user that is gone as done", async () => {
    vi.resetModules();
    vi.doMock("@/server/auth/neon-auth", () => ({ getAuth: () => ({ admin: { removeUser } }) }));
    const { neonRemoveAuthUser } = await import("@/server/auth/admin");
    removeUser.mockResolvedValueOnce({ data: {}, error: null });
    await expect(neonRemoveAuthUser("auth-1")).resolves.toBeUndefined();
    expect(removeUser).toHaveBeenCalledWith({ userId: "auth-1" });
    removeUser.mockResolvedValueOnce({ data: null, error: { status: 404, message: "User not found" } });
    await expect(neonRemoveAuthUser("auth-1")).resolves.toBeUndefined();
  });
  it("says why when the sign-in has no account-manager role, and throws on other errors", async () => {
    vi.resetModules();
    vi.doMock("@/server/auth/neon-auth", () => ({ getAuth: () => ({ admin: { removeUser } }) }));
    const { neonRemoveAuthUser } = await import("@/server/auth/admin");
    removeUser.mockResolvedValueOnce({ data: null, error: { status: 403, message: "x" } });
    await expect(neonRemoveAuthUser("a")).rejects.toThrow(/cannot remove sign-in accounts/);
    removeUser.mockResolvedValueOnce({ data: null, error: { status: 500, message: "x" } });
    await expect(neonRemoveAuthUser("a")).rejects.toThrow(/did not remove/);
  });
});
