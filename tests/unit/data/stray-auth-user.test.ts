// A Google sign-in with an address that has no account makes a Neon Auth user (AD-A-005). That stray
// user holds the address, so Neon Auth refused a new account or an email change to it (FR-ACC-05, D-23).
import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Actor } from "@/server/data/access";
import { createAccount, removeStrayAuthUser, type CreateAuthUser, type MoveAuthEmail } from "@/server/data/accounts";
import { removeUnknownGoogleUser } from "@/server/data/actors";
import type { Db } from "@/server/data/db";
import { appUser } from "@/server/data/schema";
import { createStudent } from "@/server/data/students";
import { updateUser } from "@/server/data/users";
import { makeUser } from "../../support/fixtures";
import { makeTestDb } from "../../support/test-db";

let db: Db;
let coordinator: Actor;
const STRAY = "33333333-3333-4333-8333-333333333333";
const LINKED = "44444444-4444-4444-8444-444444444444";

const authEmails = async () =>
  ((await db.execute(sql`select id::text, email from neon_auth."user" order by email`)) as unknown as { rows: { id: string; email: string }[] }).rows;

beforeEach(async () => {
  ({ db } = await makeTestDb());
  const c = await makeUser(db, "coordinator");
  coordinator = { userId: c.id, role: "coordinator", isActive: true };
  await db.execute(sql`insert into neon_auth."user" (id, email) values (${STRAY}::uuid, 'stranger@example.test')`);
});

describe("removeStrayAuthUser", () => {
  it("removes a Neon Auth user that no account names, for any letter case", async () => {
    await removeStrayAuthUser({ db, actor: coordinator }, " Stranger@Example.test ");
    expect(await authEmails()).toEqual([]);
  });

  it("keeps a Neon Auth user that an account names", async () => {
    await db.execute(sql`insert into neon_auth."user" (id, email) values (${LINKED}::uuid, 'linked@example.test')`);
    const user = await makeUser(db, "adviser");
    await db.execute(sql`update app.app_user set auth_user_id = ${LINKED} where id = ${user.id}`);
    await removeStrayAuthUser({ db, actor: coordinator }, "linked@example.test");
    expect((await authEmails()).map((r) => r.email)).toContain("linked@example.test");
  });

  // Two requests for one address: the Neon Auth user of the first exists before its account row (FR-ACC-05).
  it("keeps the sign-in of an account that another request is making", async () => {
    const input = { fullName: "Fake New", email: "new@example.test", role: "adviser" as const };
    const second = vi.fn<CreateAuthUser>().mockRejectedValue(new Error("already exists"));
    const row = await createAccount({ db, actor: coordinator }, input, async ({ email }) => {
      await db.execute(sql`insert into neon_auth."user" (id, email) values (${LINKED}::uuid, ${email})`);
      await db.execute(sql`insert into neon_auth.account values (${LINKED}, 'credential')`);
      await expect(createAccount({ db, actor: coordinator }, input, second)).rejects.toThrow("already exists");
      return { authUserId: LINKED };
    });
    expect((await authEmails()).map((r) => r.id)).toContain(row.authUserId);
  });

  it("is for the Coordinator only (NFR-01)", async () => {
    const adviser = await makeUser(db, "adviser");
    await expect(removeStrayAuthUser({ db, actor: { userId: adviser.id, role: "adviser", isActive: true } }, "stranger@example.test")).rejects.toThrow();
    expect(await authEmails()).toHaveLength(1);
  });
});

describe("removeUnknownGoogleUser (at sign-in)", () => {
  const link = (id: string, provider: string) => db.execute(sql`insert into neon_auth.account values (${id}, ${provider})`);

  it("removes only the Google user that signed in", async () => {
    await db.execute(sql`insert into neon_auth."user" (id, email) values (${LINKED}::uuid, 'other@example.test')`);
    await link(STRAY, "google");
    await link(LINKED, "google");
    await removeUnknownGoogleUser(db, STRAY);
    expect((await authEmails()).map((r) => r.id)).toEqual([LINKED]);
  });

  it("keeps a Google user that an account names", async () => {
    await link(STRAY, "google");
    const user = await makeUser(db, "adviser");
    await db.execute(sql`update app.app_user set auth_user_id = ${STRAY} where id = ${user.id}`);
    await removeUnknownGoogleUser(db, STRAY);
    expect(await authEmails()).toHaveLength(1);
  });

  // The Coordinator makes the Neon Auth user, with a password, just before the account row.
  it("keeps a user with a password, so it cannot break an account that is being made", async () => {
    await link(STRAY, "google");
    await link(STRAY, "credential");
    await removeUnknownGoogleUser(db, STRAY);
    expect(await authEmails()).toHaveLength(1);
  });
});

describe("the Coordinator uses an address that a stray sign-in holds", () => {
  it("removes the stray user before the account is made", async () => {
    const createAuth = vi.fn<CreateAuthUser>(async () => {
      expect(await authEmails()).toEqual([]);
      return { authUserId: LINKED };
    });
    await createAccount({ db, actor: coordinator }, { fullName: "Fake New", email: "stranger@example.test", role: "adviser" }, createAuth);
    expect(createAuth).toHaveBeenCalled();
  });

  it("removes the stray user before the Student account is made (FR-ACC-04)", async () => {
    const adviser = await makeUser(db, "adviser");
    const createAuth = vi.fn<CreateAuthUser>(async () => {
      expect(await authEmails()).toEqual([]);
      return { authUserId: LINKED };
    });
    const input = {
      fullName: "Fake Student", email: "stranger@example.test", adviserUserId: adviser.id, degreeLevel: "masters" as const,
      programStartTerm: "2026-1", comprehensiveExamDate: "2026-06-01", writing1Course: "RSH_641" as const, title: "Fake Title",
    };
    await createStudent({ db, actor: coordinator }, input, createAuth);
    expect(createAuth).toHaveBeenCalled();
  });

  it("removes the stray user before the email change", async () => {
    await db.execute(sql`insert into neon_auth."user" (id, email) values (${LINKED}::uuid, 'old@example.test')`);
    const [user] = await db.insert(appUser).values({ fullName: "Fake Old", email: "old@example.test", role: "adviser", authUserId: LINKED }).returning();
    const move = vi.fn<MoveAuthEmail>(async () => {
      expect((await authEmails()).map((r) => r.id)).toEqual([LINKED]);
    });
    await updateUser({ db, actor: coordinator }, user!.id, { email: "stranger@example.test" }, move);
    expect(move).toHaveBeenCalled();
  });
});
