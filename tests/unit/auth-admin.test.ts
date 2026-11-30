// A Coordinator-made account gets a verified email in Neon Auth, so a Google sign-in with the
// same address links to it (D-23, FR-ACC-01, FR-ACC-05, Google linking finding of 30 Nov 2026).
// Better Auth refuses to link when the local email is not verified (`requireLocalEmailVerified`).
import { beforeEach, describe, expect, it, vi } from "vitest";

const createUser = vi.fn();
vi.mock("@/server/auth/neon-auth", () => ({ getAuth: () => ({ admin: { createUser } }) }));
const { neonCreateAuthUser } = await import("@/server/auth/admin");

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
