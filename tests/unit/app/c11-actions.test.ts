// Issue #129 (FR-PRV-01, INV-35, NFR-01): C11 actions read the request fields, and call the data layer only.
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
const blockUser = vi.fn(async () => {});
const unblockUser = vi.fn(async () => {});
vi.mock("@/server/data/privacy", () => ({ blockUser, unblockUser }));
const deleteUser = vi.fn(async () => {});
vi.mock("@/server/data/privacy-delete", () => ({ deleteUser, DELETE_DONE: "Deleted. Nobody can undo this." }));
vi.mock("@/server/files/storage", () => ({ deleteStoredFile: async () => {} }));
const requireAccountRights = vi.fn(async () => {});
vi.mock("@/server/data/accounts", () => ({ requireAccountRights, DuplicateEmailError: class extends Error {} }));
vi.mock("@/server/auth/admin", () => ({ neonEndSessions: async () => {}, neonRemoveAuthUser: async () => {} }));
let signedIn = true;
vi.mock("@/server/auth/session", () => ({
  getSessionState: async () => (signedIn ? { status: "ok", actor: { userId: "c1", role: "coordinator", isActive: true } } : { status: "signed_out" }),
  getRoleState: async () => ({ status: "signed_out" }),
}));
vi.mock("@/server/data/db", () => ({ getDb: () => ({}) }));
const { blockAction, unblockAction, deleteAction } = await import("@/app/coordinator/users/privacy/actions");

const form = (over: Record<string, string> = {}) => {
  const f = new FormData();
  for (const [k, v] of Object.entries({ userId: "u1", receivedOn: "2026-12-01", identityCheck: "id_in_person", approvalRef: "PUP-PO-2026-014", ...over })) f.set(k, v);
  return f;
};

beforeEach(() => {
  signedIn = true;
  vi.clearAllMocks();
});

describe("blockAction", () => {
  it("passes the request fields to the data layer", async () => {
    const res = await blockAction({}, form());
    expect(res.ok).toMatch(/blocked/);
    expect(requireAccountRights).toHaveBeenCalled();
    expect(blockUser).toHaveBeenCalledWith(expect.anything(), "u1", { receivedOn: "2026-12-01", identityCheck: "id_in_person", approvalRef: "PUP-PO-2026-014" }, expect.any(Function));
  });

  it.each([
    ["receivedOn", "tomorrow"],
    ["identityCheck", "my own words"],
    ["approvalRef", "Juan <juan@example.test>"],
    ["approvalRef", ""],
  ])("refuses a bad %s with a message and no data call", async (key, value) => {
    const res = await blockAction({}, form({ [key]: value }));
    expect(res.error).toBeTruthy();
    expect(blockUser).not.toHaveBeenCalled();
  });

  it("refuses a signed-out user with no data call", async () => {
    signedIn = false;
    const res = await blockAction({}, form());
    expect(res.error).toMatch(/Only an active Coordinator/);
    expect(blockUser).not.toHaveBeenCalled();
  });
});

describe("unblockAction", () => {
  it("passes the request fields and needs no Neon Auth rights", async () => {
    expect((await unblockAction({}, form())).ok).toMatch(/unblocked/);
    expect(unblockUser).toHaveBeenCalled();
    expect(requireAccountRights).not.toHaveBeenCalled();
  });
});

describe("deleteAction", () => {
  it("passes the typed email and the ports to the data layer, after the account-rights check", async () => {
    const res = await deleteAction({}, form({ typedEmail: "s1@example.test" }));
    expect(res.ok).toMatch(/Nobody can undo this/);
    expect(requireAccountRights).toHaveBeenCalled();
    expect(deleteUser).toHaveBeenCalledWith(expect.anything(), "u1", expect.objectContaining({ approvalRef: "PUP-PO-2026-014" }), "s1@example.test", {
      deleteFile: expect.any(Function),
      removeAuthUser: expect.any(Function),
    });
  });
  it("refuses a bad request field and a signed-out user with no data call", async () => {
    expect((await deleteAction({}, form({ approvalRef: "Juan <j@example.test>" }))).error).toBeTruthy();
    signedIn = false;
    expect((await deleteAction({}, form())).error).toMatch(/Only an active Coordinator/);
    expect(deleteUser).not.toHaveBeenCalled();
  });
});
