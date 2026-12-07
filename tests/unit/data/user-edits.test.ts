// P1-E03-T04: Coordinator edits of users (FR-ACC-05, FR-ACC-06, BR-03, AD-A-016).
import { eq, sql } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AccessDeniedError, type Actor } from "@/server/data/access";
import { deleteGoogleLink, DuplicateEmailError, type MoveAuthEmail, type ResetAuthPassword } from "@/server/data/accounts";
import { InputProblem } from "@/server/data/coordinator";
import type { Db } from "@/server/data/db";
import * as s from "@/server/data/schema";
import { listActiveUsers, listUsers, resetUserPassword, setUserActive, updateUser } from "@/server/data/users";
import { makeThesisChain, makeUser } from "../../support/fixtures";
import { makeTestDb } from "../../support/test-db";

let db: Db;
let c: Awaited<ReturnType<typeof makeThesisChain>>;
let coordinator: Actor;
let move: ReturnType<typeof vi.fn<MoveAuthEmail>>;

beforeEach(async () => {
  ({ db } = await makeTestDb());
  c = await makeThesisChain(db);
  coordinator = { userId: c.coordinator.id, role: "coordinator", isActive: true };
  move = vi.fn<MoveAuthEmail>(async () => {});
  // Neon Auth owns this table. The app only deletes a Google link from it.
  await db.execute(sql`create schema if not exists neon_auth`);
  await db.execute(sql`create table neon_auth.account ("userId" text, "providerId" text)`);
});

describe("updateUser", () => {
  it("changes the name and email with an audit record", async () => {
    const row = await updateUser({ db, actor: coordinator }, c.adviser.id, { fullName: "New Name", email: "New@Example.test" }, move);
    expect(row).toMatchObject({ fullName: "New Name", email: "new@example.test" });
    const [audit] = await db.select().from(s.auditRecord);
    expect(audit).toMatchObject({ action: "user.update", targetId: c.adviser.id });
  });

  it("refuses an email that another account uses", async () => {
    await expect(updateUser({ db, actor: coordinator }, c.adviser.id, { email: c.student.email }, move)).rejects.toThrow(
      DuplicateEmailError,
    );
  });

  it("changes the role of an account that no row names", async () => {
    const fresh = await makeUser(db, "adviser");
    const row = await updateUser({ db, actor: coordinator }, fresh.id, { role: "panel_member" }, move);
    expect(row.role).toBe("panel_member");
  });

  it("refuses a role change for a user with a thesis or a seat (AD-A-016)", async () => {
    await expect(updateUser({ db, actor: coordinator }, c.adviser.id, { role: "panel_member" }, move)).rejects.toThrow(/BR-03/);
    await expect(updateUser({ db, actor: coordinator }, c.student.id, { role: "adviser" }, move)).rejects.toThrow(InputProblem);
    const member = await makeUser(db, "panel_member");
    const [com] = await db.insert(s.committee).values({ thesisInstanceId: c.thesis.id, kind: "evaluation_committee" }).returning();
    await db.insert(s.committeeMember).values({ committeeId: com!.id, memberUserId: member.id });
    await expect(updateUser({ db, actor: coordinator }, member.id, { role: "adviser" }, move)).rejects.toThrow(InputProblem);
  });

  it("refuses a change to Student, even for an account that no row names (FR-ACC-04)", async () => {
    const fresh = await makeUser(db, "adviser");
    await expect(updateUser({ db, actor: coordinator }, fresh.id, { role: "student" }, move)).rejects.toThrow(/Accounts page/);
  });

  it("refuses a change of the Coordinator's own role", async () => {
    await expect(updateUser({ db, actor: coordinator }, coordinator.userId, { role: "adviser" }, move)).rejects.toThrow(/own role/);
  });
});

describe("setUserActive", () => {
  it("deactivates and reactivates an account with audit records", async () => {
    await setUserActive({ db, actor: coordinator }, c.adviser.id, false);
    let [u] = await db.select().from(s.appUser).where(eq(s.appUser.id, c.adviser.id));
    expect(u!.isActive).toBe(false);
    expect(await listActiveUsers({ db, actor: coordinator }, "adviser")).toEqual([]);
    await setUserActive({ db, actor: coordinator }, c.adviser.id, true);
    [u] = await db.select().from(s.appUser).where(eq(s.appUser.id, c.adviser.id));
    expect(u!.isActive).toBe(true);
    expect((await db.select().from(s.auditRecord)).map((a) => a.action)).toEqual(["user.deactivate", "user.reactivate"]);
  });

  it("refuses to deactivate the Coordinator's own account", async () => {
    await expect(setUserActive({ db, actor: coordinator }, coordinator.userId, false)).rejects.toThrow(/own account/);
  });

  it("denies every role except the Coordinator", async () => {
    const adviser: Actor = { userId: c.adviser.id, role: "adviser", isActive: true };
    await expect(setUserActive({ db, actor: adviser }, c.student.id, false)).rejects.toThrow(AccessDeniedError);
    await expect(updateUser({ db, actor: adviser }, c.student.id, { fullName: "X" }, move)).rejects.toThrow(AccessDeniedError);
    await expect(listUsers({ db, actor: adviser })).rejects.toThrow(AccessDeniedError);
  });
});

describe("updateUser and the sign-in account (issue #91, FR-ACC-05, FR-NTF-08, D-23)", () => {
  const as = () => ({ db, actor: coordinator });
  const linked = async (authUserId = "auth-adviser") => {
    await db.update(s.appUser).set({ authUserId }).where(eq(s.appUser.id, c.adviser.id));
    return authUserId;
  };
  const emailOf = async (id: string) => (await db.select().from(s.appUser).where(eq(s.appUser.id, id)))[0]!.email;
  const links = async () =>
    ((await db.execute(sql`select "userId", "providerId" from neon_auth.account order by "userId", "providerId"`)) as { rows: unknown[] }).rows;

  it("moves the sign-in email and removes the old access", async () => {
    const authUserId = await linked();
    await updateUser(as(), c.adviser.id, { email: "New@Example.test" }, move);
    expect(move).toHaveBeenCalledWith({ authUserId, email: "new@example.test", previousEmail: c.adviser.email, revokeAccess: true });
  });

  it("removes only the old Google link of that user", async () => {
    await linked();
    await db.execute(sql`insert into neon_auth.account values
      ('auth-adviser', 'credential'), ('auth-adviser', 'google'), ('auth-other', 'google')`);
    await updateUser(as(), c.adviser.id, { email: "new@example.test" }, move);
    expect(await links()).toEqual([
      { userId: "auth-adviser", providerId: "credential" },
      { userId: "auth-other", providerId: "google" },
    ]);
  });

  it("changes the email of an account with no sign-in account, with no call", async () => {
    await updateUser(as(), c.adviser.id, { email: "new@example.test" }, move);
    expect(move).not.toHaveBeenCalled();
    expect(await emailOf(c.adviser.id)).toBe("new@example.test");
  });

  it("makes no call for a name change", async () => {
    await linked();
    await updateUser(as(), c.adviser.id, { fullName: "New Name", email: c.adviser.email }, move);
    expect(move).not.toHaveBeenCalled();
  });

  it("keeps the old email on a failure, and a second save completes the change", async () => {
    await linked();
    move.mockRejectedValueOnce(new Error("revoke failed"));
    await expect(updateUser(as(), c.adviser.id, { email: "new@example.test" }, move)).rejects.toThrow("revoke failed");
    expect(await emailOf(c.adviser.id)).toBe(c.adviser.email);
    expect(await db.select().from(s.auditRecord)).toEqual([]);
    await updateUser(as(), c.adviser.id, { email: "new@example.test" }, move);
    expect(await emailOf(c.adviser.id)).toBe("new@example.test");
  });

  // Issue 5: the move replaced the password, so the put-back also sends a password link.
  it("puts the sign-in address back with a password link when the app save fails", async () => {
    const authUserId = await linked();
    await db.execute(sql`drop table neon_auth.account`); // The transaction fails.
    await expect(updateUser(as(), c.adviser.id, { email: "new@example.test" }, move)).rejects.toThrow(
      `The save did not finish, and the address is still ${c.adviser.email}. The old password no longer works`,
    );
    expect(move).toHaveBeenLastCalledWith({
      authUserId,
      email: c.adviser.email,
      previousEmail: "new@example.test",
      revokeAccess: false,
      sendSetLink: true,
    });
    expect(await emailOf(c.adviser.id)).toBe(c.adviser.email);
  });

  // Issue 6: the two addresses differ, so the Coordinator must see what to do.
  it("tells the Coordinator to save again when the put-back also fails", async () => {
    await linked();
    await db.execute(sql`drop table neon_auth.account`);
    move.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("down"));
    await expect(updateUser(as(), c.adviser.id, { email: "new@example.test" }, move)).rejects.toThrow(
      "The sign-in address is now new@example.test, but the save did not finish. Save new@example.test again.",
    );
  });

  it("sends no link and keeps the database error when the Coordinator's own save fails", async () => {
    await db.update(s.appUser).set({ authUserId: "auth-self" }).where(eq(s.appUser.id, coordinator.userId));
    await db.execute(sql`drop table neon_auth.account`);
    const err = await updateUser(as(), coordinator.userId, { email: "me@example.test" }, move).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error).message).not.toContain("The save did not finish");
    expect(move).toHaveBeenLastCalledWith(expect.objectContaining({ revokeAccess: false, sendSetLink: false }));
  });

  it("keeps the password and sessions of the Coordinator's own account", async () => {
    await db.update(s.appUser).set({ authUserId: "auth-self" }).where(eq(s.appUser.id, coordinator.userId));
    await updateUser(as(), coordinator.userId, { email: "me@example.test" }, move);
    expect(move).toHaveBeenCalledWith(expect.objectContaining({ authUserId: "auth-self", revokeAccess: false }));
  });

  it("checks every input before it calls Neon Auth", async () => {
    await linked();
    await expect(updateUser(as(), c.adviser.id, { email: "new@example.test", role: "panel_member" }, move)).rejects.toThrow(/BR-03/);
    expect(move).not.toHaveBeenCalled();
  });

  it("lets only the Coordinator delete a Google link", async () => {
    const actor: Actor = { userId: c.adviser.id, role: "adviser", isActive: true };
    await expect(deleteGoogleLink({ db, actor }, "auth-adviser")).rejects.toThrow(AccessDeniedError);
  });
});

describe("resetUserPassword (D-32, FR-ACC-05, NFR-01)", () => {
  let reset: ReturnType<typeof vi.fn<ResetAuthPassword>>;
  beforeEach(async () => {
    // Like the real one: the password changes, then the audit callback runs.
    reset = vi.fn<ResetAuthPassword>(async ({ onPasswordSet }) => onPasswordSet());
    await db.update(s.appUser).set({ authUserId: "auth-adviser" }).where(eq(s.appUser.id, c.adviser.id));
  });

  it("resets the password of another user and writes an audit record with no password", async () => {
    await resetUserPassword({ db, actor: coordinator }, c.adviser.id, reset);
    expect(reset).toHaveBeenCalledExactlyOnceWith({ authUserId: "auth-adviser", onPasswordSet: expect.any(Function) });
    const [audit] = await db.select().from(s.auditRecord).where(eq(s.auditRecord.action, "user.password_reset"));
    expect(audit).toMatchObject({ targetTable: "app_user", targetId: c.adviser.id, actorUserId: c.coordinator.id });
    expect(JSON.stringify(audit)).not.toMatch(/password"?\s*:/i);
  });

  it("refuses every role except the Coordinator, and makes no Neon Auth call", async () => {
    for (const u of [c.adviser, c.student]) {
      const actor: Actor = { userId: u.id, role: u.role, isActive: true };
      await expect(resetUserPassword({ db, actor }, c.adviser.id, reset)).rejects.toBeInstanceOf(AccessDeniedError);
    }
    await expect(resetUserPassword({ db, actor: { ...coordinator, isActive: false } }, c.adviser.id, reset)).rejects.toBeInstanceOf(AccessDeniedError);
    expect(reset).not.toHaveBeenCalled();
  });

  it("refuses your own account, an unknown user and an account with no sign-in", async () => {
    await expect(resetUserPassword({ db, actor: coordinator }, c.coordinator.id, reset)).rejects.toThrow(/Account settings/);
    await expect(resetUserPassword({ db, actor: coordinator }, "00000000-0000-4000-8000-000000000000", reset)).rejects.toThrow(/does not exist/);
    await db.update(s.appUser).set({ authUserId: null }).where(eq(s.appUser.id, c.adviser.id));
    await expect(resetUserPassword({ db, actor: coordinator }, c.adviser.id, reset)).rejects.toThrow(/no sign-in/);
    expect(reset).not.toHaveBeenCalled();
  });

  it("keeps the audit record when ending the sessions fails after the password changed (BR-19)", async () => {
    reset.mockImplementation(async ({ onPasswordSet }) => {
      await onPasswordSet();
      throw new Error("could not end the sessions");
    });
    await expect(resetUserPassword({ db, actor: coordinator }, c.adviser.id, reset)).rejects.toThrow("could not end the sessions");
    const rows = await db.select().from(s.auditRecord).where(eq(s.auditRecord.action, "user.password_reset"));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ targetId: c.adviser.id, actorUserId: c.coordinator.id });
  });

  it("writes no audit record when the password does not change", async () => {
    reset.mockRejectedValue(new Error("down"));
    await expect(resetUserPassword({ db, actor: coordinator }, c.adviser.id, reset)).rejects.toThrow("down");
    expect(await db.select().from(s.auditRecord).where(eq(s.auditRecord.action, "user.password_reset"))).toHaveLength(0);
  });
});
