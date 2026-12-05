// The actions refuse a dead email domain and report a failed sign-in link (issue #91, FR-ACC-08, BR-18).
import { beforeEach, describe, expect, it, vi } from "vitest";

const DEAD = "This email domain does not exist or does not accept email. Check the address.";
const LINK_FAILED = "Account made. The system could not send the sign-in link. Tell the user to use Forgot password.";

const mocks = vi.hoisted(() => ({
  problem: vi.fn(),
  sendLink: vi.fn(),
  createAccount: vi.fn(),
  createStudent: vi.fn(),
  updateUser: vi.fn(),
  getUser: vi.fn(),
  requireRights: vi.fn(),
}));

vi.mock("@/server/notify/mail-domain", () => ({ DEAD_DOMAIN: DEAD, mailDomainProblem: mocks.problem }));
vi.mock("@/server/auth/admin", () => ({ neonSendSetLink: mocks.sendLink, neonCreateAuthUser: vi.fn(), neonMoveAuthEmail: vi.fn() }));
vi.mock("@/server/auth/neon-auth", () => ({ getAuth: () => ({}) }));
vi.mock("@/server/auth/session", () => ({
  getSessionState: async () => ({ status: "ok", actor: { userId: "c", role: "coordinator", isActive: true } }),
  getRoleState: vi.fn(),
  afterSignInPath: vi.fn(),
}));
vi.mock("@/server/data/db", () => ({ getDb: () => ({}) }));
vi.mock("@/server/data/accounts", () => ({
  createAccount: mocks.createAccount,
  accountMailPort: () => null,
  requireAccountRights: mocks.requireRights,
  DuplicateEmailError: class extends Error {},
}));
vi.mock("@/server/data/students", () => ({ createStudent: mocks.createStudent }));
vi.mock("@/server/data/users", () => ({ updateUser: mocks.updateUser, getUser: mocks.getUser, setUserActive: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ headers: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

const { requestReset } = await import("@/app/(auth)/login/actions");
const { addUserAction, updateUserAction } = await import("@/app/coordinator/users/actions");
const { createStudentAction } = await import("@/app/coordinator/students/actions");
const { InputProblem } = await import("@/server/data/coordinator");

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};
const staff = () => form({ fullName: "A", email: "a@example.org", role: "adviser" });

// The data functions run the set-link hook and swallow its error, as `afterAccountCreated` does.
const runsHook = (...args: unknown[]) => {
  const after = args.at(-1) as { sendSetLink: (e: string) => Promise<void> };
  return after.sendSetLink("a@example.org").catch(() => {});
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.problem.mockResolvedValue(null);
  mocks.requireRights.mockResolvedValue(undefined);
  mocks.sendLink.mockResolvedValue(undefined);
  mocks.createAccount.mockImplementation(runsHook);
  mocks.createStudent.mockImplementation(runsHook);
  mocks.getUser.mockResolvedValue({ email: "old@example.org" });
  mocks.updateUser.mockImplementation(async (_ctx, _id, edit: { email: string }) => ({ email: edit.email, authUserId: "auth-1" }));
});

describe("requestReset", () => {
  it("refuses a dead domain and sends nothing", async () => {
    mocks.problem.mockResolvedValue(DEAD);
    await expect(requestReset({}, form({ email: "a@dead.example" }))).resolves.toEqual({ error: DEAD });
    expect(mocks.sendLink).not.toHaveBeenCalled();
  });

  it("gives the same message when the send fails (FR-ACC-08)", async () => {
    const ok = await requestReset({}, form({ email: "a@example.org" }));
    mocks.sendLink.mockRejectedValue(new Error("x"));
    await expect(requestReset({}, form({ email: "b@example.org" }))).resolves.toEqual(ok);
    expect(ok.message).toMatch(/reset link/);
  });
});

describe("account creation", () => {
  it.each([
    ["addUserAction", () => addUserAction({}, staff()), mocks.createAccount],
    ["createStudentAction", () => createStudentAction({}, form({ email: "a@dead.example" })), mocks.createStudent],
  ] as const)("%s refuses a dead domain before it makes the account", async (_name, run, create) => {
    mocks.problem.mockResolvedValue(DEAD);
    await expect(run()).resolves.toEqual({ error: DEAD });
    expect(create).not.toHaveBeenCalled();
  });

  it.each([
    ["addUserAction", () => addUserAction({}, staff())],
    ["createStudentAction", () => createStudentAction({}, form({ email: "a@example.org" }))],
  ] as const)("%s says that the sign-in link failed", async (_name, run) => {
    mocks.sendLink.mockRejectedValue(new Error("x"));
    await expect(run()).resolves.toEqual({ ok: LINK_FAILED });
  });

  it("keeps the normal message when the link is sent", async () => {
    await expect(addUserAction({}, staff())).resolves.toEqual({ ok: "Account made. The user gets the sign-in email." });
  });
});

describe("updateUserAction", () => {
  it("refuses a new email on a dead domain", async () => {
    mocks.problem.mockResolvedValue(DEAD);
    await expect(updateUserAction({}, form({ userId: "u", email: "new@dead.example" }))).resolves.toEqual({ error: DEAD });
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });

  it("does not check an email that did not change", async () => {
    mocks.problem.mockResolvedValue(DEAD);
    await expect(updateUserAction({}, form({ userId: "u", email: " OLD@example.org " }))).resolves.toEqual({ ok: "Saved." });
    expect(mocks.problem).not.toHaveBeenCalled();
  });
});

describe("updateUserAction after an email change (issue #91, FR-ACC-08, BR-18)", () => {
  const change = () => updateUserAction({}, form({ userId: "u", email: "new@example.org" }));

  it("sends a password link to the new address", async () => {
    await expect(change()).resolves.toEqual({ ok: "Saved. A password link is on its way to the new address." });
    expect(mocks.sendLink).toHaveBeenCalledWith("new@example.org");
  });

  it("says when the link failed", async () => {
    mocks.sendLink.mockRejectedValue(new Error("x"));
    await expect(change()).resolves.toEqual({
      ok: "Saved. The system could not send the password link. Tell the user to use Forgot password.",
    });
  });

  // The confirm dialog tells the Coordinator "Your password stays the same", so no password link goes out.
  it("sends no link when the Coordinator changes their own email", async () => {
    await expect(updateUserAction({}, form({ userId: "c", email: "new@example.org" }))).resolves.toEqual({ ok: "Saved." });
    expect(mocks.sendLink).not.toHaveBeenCalled();
  });

  it("sends no link when the email did not change", async () => {
    await updateUserAction({}, form({ userId: "u", email: "old@example.org", fullName: "B" }));
    expect(mocks.sendLink).not.toHaveBeenCalled();
  });
});

// Issue 7 (owner decision, 4 Dec 2026, option C): a Coordinator without account rights gets the reason
// before any Neon Auth call (FR-ACC-05, BR-18).
describe("account rights (issue #91, issue 7)", () => {
  const NO_RIGHTS = "Only the account manager can add users or change sign-in addresses. Ask Fake First.";
  beforeEach(() => {
    mocks.requireRights.mockRejectedValue(new InputProblem(NO_RIGHTS));
  });

  it.each([
    ["addUserAction", () => addUserAction({}, staff()), mocks.createAccount],
    ["createStudentAction", () => createStudentAction({}, form({ email: "a@example.org" })), mocks.createStudent],
    ["updateUserAction with a new email", () => updateUserAction({}, form({ userId: "u", email: "new@example.org" })), mocks.updateUser],
  ] as const)("%s gives the reason and makes no Neon Auth call", async (_name, run, write) => {
    await expect(run()).resolves.toEqual({ error: NO_RIGHTS });
    expect(write).not.toHaveBeenCalled();
    expect(mocks.sendLink).not.toHaveBeenCalled();
  });

  it("lets the Coordinator change a name or role with the same email", async () => {
    await expect(updateUserAction({}, form({ userId: "u", email: "old@example.org", fullName: "B" }))).resolves.toEqual({ ok: "Saved." });
    expect(mocks.requireRights).not.toHaveBeenCalled();
  });
});
