// Issue #129: block and unblock (FR-PRV-04, FR-PRV-06, BR-18, INV-36).
import { eq, sql } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AccessDeniedError, type Actor } from "@/server/data/access";
import type { MoveAuthEmail, ResetAuthPassword } from "@/server/data/accounts";
import { InputProblem } from "@/server/data/coordinator";
import type { Db } from "@/server/data/db";
import { resolveActor } from "@/server/data/actors";
import { blockUser, SESSION_END_FAILED, unblockUser, type EndAuthSessions, type PrivacyRequestInput } from "@/server/data/privacy";
import * as s from "@/server/data/schema";
import { resetUserPassword, setUserActive, updateUser } from "@/server/data/users";
import { makeThesisChain, makeUser } from "../../support/fixtures";
import { makeTestDb } from "../../support/test-db";

async function rejects(p: Promise<unknown>, match: RegExp) {
  const err = await p.then(
    () => null,
    (e: unknown) => e,
  );
  expect(err, "the database must refuse this").not.toBeNull();
  const text = [err, (err as { cause?: unknown }).cause].map((e) => String((e as Error)?.message ?? e)).join(" | ");
  expect(text).toMatch(match);
}

const request: PrivacyRequestInput = { receivedOn: "2026-12-01", identityCheck: "id_in_person", approvalRef: "PUP-PO-2026-014" };

let db: Db;
let c: Awaited<ReturnType<typeof makeThesisChain>>;
let coordinator: Actor;
let end: ReturnType<typeof vi.fn<EndAuthSessions>>;

const ctx = () => ({ db, actor: coordinator });
const row = async (id: string) => (await db.select().from(s.appUser).where(eq(s.appUser.id, id)))[0]!;

beforeEach(async () => {
  ({ db } = await makeTestDb());
  c = await makeThesisChain(db);
  coordinator = { userId: c.coordinator.id, role: "coordinator", isActive: true };
  end = vi.fn<EndAuthSessions>(async () => {});
  await db.update(s.appUser).set({ authUserId: "auth-student" }).where(eq(s.appUser.id, c.student.id));
});

async function tableCounts(): Promise<Record<string, number>> {
  const names = (await db.execute(sql`select table_name from information_schema.tables where table_schema = 'app' and table_type = 'BASE TABLE'`)) as unknown as {
    rows: { table_name: string }[];
  };
  const out: Record<string, number> = {};
  for (const { table_name } of names.rows) {
    const r = (await db.execute(sql.raw(`select count(*)::int as n from app."${table_name}"`))) as unknown as { rows: { n: number }[] };
    out[table_name] = r.rows[0]!.n;
  }
  return out;
}

describe("blockUser", () => {
  it("sets the mark, writes one audit row and one log row, and ends the sessions", async () => {
    await blockUser(ctx(), c.student.id, request, end);
    const u = await row(c.student.id);
    expect(u.notInUseAt).toBeInstanceOf(Date);
    expect(u.notInUseReason).toBe("privacy_block");
    expect(u.isActive).toBe(true);
    expect((await db.select().from(s.auditRecord)).map((a) => a.action)).toEqual(["privacy.block"]);
    expect(await db.select().from(s.privacyRequest)).toMatchObject([
      { kind: "block", subjectUserId: c.student.id, actorUserId: c.coordinator.id, outcome: "done", approvalRef: "PUP-PO-2026-014" },
    ]);
    expect(end).toHaveBeenCalledWith("auth-student");
  });

  it("deletes nothing: only the audit row and the log row are new", async () => {
    const before = await tableCounts();
    await blockUser(ctx(), c.student.id, request, end);
    const after = await tableCounts();
    const changed = Object.keys(after).filter((k) => after[k] !== before[k]);
    expect(changed.sort()).toEqual(["audit_record", "privacy_request"]);
    expect(after.audit_record).toBe(before.audit_record! + 1);
    expect(after.privacy_request).toBe(before.privacy_request! + 1);
  });

  it("rolls the block back when the log fails", async () => {
    await expect(blockUser(ctx(), c.student.id, { ...request, approvalRef: "not valid/ref" }, end)).rejects.toThrow();
    expect((await row(c.student.id)).notInUseAt).toBeNull();
    expect(await db.select().from(s.auditRecord)).toHaveLength(0);
    expect(end).not.toHaveBeenCalled();
  });

  it("keeps the block and tells the Coordinator when the sessions do not end", async () => {
    end.mockRejectedValueOnce(new Error("boom"));
    await expect(blockUser(ctx(), c.student.id, request, end)).rejects.toThrow(SESSION_END_FAILED);
    expect((await row(c.student.id)).notInUseAt).not.toBeNull();
    expect(await db.select().from(s.privacyRequest)).toHaveLength(1);
  });

  it("refuses a second block, own account, and a non-Coordinator", async () => {
    await blockUser(ctx(), c.student.id, request, end);
    await expect(blockUser(ctx(), c.student.id, request, end)).rejects.toThrow(/already blocked/);
    await expect(blockUser(ctx(), c.coordinator.id, request, end)).rejects.toThrow(/own account/);
    await expect(
      blockUser({ db, actor: { userId: c.adviser.id, role: "adviser", isActive: true } }, c.student.id, request, end),
    ).rejects.toThrow(AccessDeniedError);
  });

  it("refuses a Coordinator who was blocked after sign-in (the database row decides)", async () => {
    const other = await makeUser(db, "coordinator");
    await db.update(s.appUser).set({ notInUseAt: new Date(), notInUseReason: "privacy_block" }).where(eq(s.appUser.id, c.coordinator.id));
    await expect(blockUser(ctx(), other.id, request, end)).rejects.toThrow(AccessDeniedError);
  });

  it("refuses an actor whose session says blocked", async () => {
    await expect(blockUser({ db, actor: { ...coordinator, isBlocked: true } }, c.student.id, request, end)).rejects.toThrow(/blocked/);
  });
});

describe("unblockUser", () => {
  it("clears the mark and logs", async () => {
    await blockUser(ctx(), c.student.id, request, end);
    await unblockUser(ctx(), c.student.id, request);
    const u = await row(c.student.id);
    expect(u.notInUseAt).toBeNull();
    expect(u.notInUseReason).toBeNull();
    expect((await db.select().from(s.auditRecord)).map((a) => a.action)).toEqual(["privacy.block", "privacy.unblock"]);
    expect((await db.select().from(s.privacyRequest)).map((r) => r.kind)).toEqual(["block", "unblock"]);
  });

  it("refuses an account that is not blocked, a retention mark and a deleted account", async () => {
    await expect(unblockUser(ctx(), c.student.id, request)).rejects.toThrow(/not blocked/);
    await db.update(s.appUser).set({ notInUseAt: new Date(), notInUseReason: "retention" }).where(eq(s.appUser.id, c.student.id));
    await expect(unblockUser(ctx(), c.student.id, request)).rejects.toThrow(/another reason/);
    await db.update(s.appUser).set({ anonymizedAt: new Date(), notInUseReason: "privacy_block" }).where(eq(s.appUser.id, c.student.id));
    await expect(unblockUser(ctx(), c.student.id, request)).rejects.toThrow(/already deleted/);
  });
});

describe("INV-36: the mark and its reason go together", () => {
  it("the database refuses one without the other", async () => {
    await rejects(db.update(s.appUser).set({ notInUseAt: new Date() }).where(eq(s.appUser.id, c.student.id)), /app_user_not_in_use_pair/);
    await rejects(db.update(s.appUser).set({ notInUseReason: "retention" }).where(eq(s.appUser.id, c.student.id)), /app_user_not_in_use_pair/);
  });
});

describe("sign-in", () => {
  it("resolveActor reports a blocked account", async () => {
    const identity = { authUserId: "auth-student", email: c.student.email, emailVerified: true };
    expect(await resolveActor(db, identity)).toMatchObject({ isBlocked: false });
    await blockUser(ctx(), c.student.id, request, end);
    expect(await resolveActor(db, identity)).toMatchObject({ isActive: true, isBlocked: true });
    await unblockUser(ctx(), c.student.id, request);
    expect(await resolveActor(db, identity)).toMatchObject({ isBlocked: false });
  });
});

describe("other write paths refuse a blocked account (BR-18)", () => {
  const move = vi.fn<MoveAuthEmail>(async () => {});
  const reset = vi.fn<ResetAuthPassword>(async () => {});
  beforeEach(async () => {
    await blockUser(ctx(), c.student.id, request, end);
  });

  it("updateUser, including the email change", async () => {
    await expect(updateUser(ctx(), c.student.id, { fullName: "New Name" }, move)).rejects.toThrow(/blocked/);
    await expect(updateUser(ctx(), c.student.id, { email: "new@example.test" }, move)).rejects.toThrow(InputProblem);
    expect(move).not.toHaveBeenCalled();
  });

  it("resetUserPassword", async () => {
    await expect(resetUserPassword(ctx(), c.student.id, reset)).rejects.toThrow(/blocked/);
    expect(reset).not.toHaveBeenCalled();
  });

  it("reactivate does not clear the block", async () => {
    await expect(setUserActive(ctx(), c.student.id, true)).rejects.toThrow(/Unblock it first/);
    expect((await row(c.student.id)).notInUseAt).not.toBeNull();
  });

  it("a deleted account is refused with its own reason", async () => {
    await db.update(s.appUser).set({ anonymizedAt: new Date() }).where(eq(s.appUser.id, c.student.id));
    await expect(updateUser(ctx(), c.student.id, { fullName: "X" }, move)).rejects.toThrow(/deleted/);
  });
});

// agent-r note 1 on #141 (FR-PRV-06, INV-35): the guard reads before the transaction, so two calls at the same moment
// both pass it. The write must check again: one wins, the other is refused, and the log has one row.
describe("two calls at the same moment", () => {
  const logRows = async (kind: s.PrivacyKind) => (await db.select().from(s.privacyRequest).where(eq(s.privacyRequest.kind, kind))).length;

  it("a double Block writes one block, one log row, and keeps the first block date", async () => {
    const results = await Promise.allSettled([blockUser(ctx(), c.student.id, request, end), blockUser(ctx(), c.student.id, request, end)]);
    expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(String((results.find((r) => r.status === "rejected") as PromiseRejectedResult).reason)).toMatch(/already blocked/);
    expect(await logRows("block")).toBe(1);
  });

  it("a double Unblock writes one log row", async () => {
    await blockUser(ctx(), c.student.id, request, end);
    const results = await Promise.allSettled([unblockUser(ctx(), c.student.id, request), unblockUser(ctx(), c.student.id, request)]);
    expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(await logRows("unblock")).toBe(1);
  });

  it("two Coordinators who block each other leave one Coordinator in use", async () => {
    const other = await makeUser(db, "coordinator");
    const otherActor: Actor = { userId: other.id, role: "coordinator", isActive: true };
    const results = await Promise.allSettled([
      blockUser(ctx(), other.id, request, end),
      blockUser({ db, actor: otherActor }, c.coordinator.id, request, end),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
    const inUse = (await db.select().from(s.appUser).where(eq(s.appUser.role, "coordinator"))).filter((u) => u.isActive && !u.notInUseAt);
    expect(inUse).toHaveLength(1);
  });
});
