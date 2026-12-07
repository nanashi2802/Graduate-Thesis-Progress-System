// Issue #129 (FR-PRV-01, INV-35, NFR-01): C11 actions read the request fields, and call the data layer only.
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
const blockUser = vi.fn(async () => {});
const unblockUser = vi.fn(async () => {});
vi.mock("@/server/data/privacy", () => ({ blockUser, unblockUser }));
const requireAccountRights = vi.fn(async () => {});
vi.mock("@/server/data/accounts", () => ({ requireAccountRights, DuplicateEmailError: class extends Error {} }));
vi.mock("@/server/auth/admin", () => ({ neonEndSessions: async () => {} }));
let signedIn = true;
vi.mock("@/server/auth/session", () => ({
  getSessionState: async () => (signedIn ? { status: "ok", actor: { userId: "c1", role: "coordinator", isActive: true } } : { status: "signed_out" }),
  getRoleState: async () => ({ status: "signed_out" }),
}));
vi.mock("@/server/data/db", () => ({ getDb: () => ({}) }));
const { blockAction, unblockAction } = await import("@/app/coordinator/privacy/actions");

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
