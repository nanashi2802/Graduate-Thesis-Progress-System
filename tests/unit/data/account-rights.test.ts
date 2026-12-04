// Issue #91, issue 7: only the account manager adds users or changes sign-in addresses
// (FR-ACC-05, FR-ACC-06, BR-18, NFR-01). The owner decided on 4 Dec 2026 (option C): only the
// Coordinator whose Neon Auth user has the role `admin` manages accounts (AD-A-006).
import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { AccessDeniedError, type Actor } from "@/server/data/access";
import { accountRights, requireAccountRights } from "@/server/data/accounts";
import { InputProblem } from "@/server/data/coordinator";
import type { Db } from "@/server/data/db";
import { appUser } from "@/server/data/schema";
import { makeTestDb } from "../../support/test-db";

let db: Db;
const as = (u: { id: string; role: Actor["role"] }, isActive = true) => ({ db, actor: { userId: u.id, role: u.role, isActive } });

async function coordinator(name: string, authUserId: string | null, neonRole: string | null) {
  const [u] = await db
    .insert(appUser)
    .values({ fullName: name, email: `${name.toLowerCase().replace(/ /g, ".")}@example.test`, role: "coordinator", authUserId })
    .returning();
  if (authUserId) await db.execute(sql`insert into neon_auth."user" (id, role) values (${authUserId}::uuid, ${neonRole})`);
  return u!;
}

const FIRST = "11111111-1111-4111-8111-111111111111";
const SECOND = "22222222-2222-4222-8222-222222222222";

beforeEach(async () => {
  ({ db } = await makeTestDb());
  // Neon Auth owns this table. The app only reads the role.
  await db.execute(sql`create schema if not exists neon_auth`);
  await db.execute(sql`create table neon_auth."user" (id uuid primary key, role text)`);
});

describe("accountRights", () => {
  it("gives the right to the Coordinator with the Neon Auth role admin", async () => {
    const first = await coordinator("Fake First", FIRST, "admin");
    await expect(accountRights(as(first))).resolves.toEqual({ canManage: true });
  });

  it("reads a role list such as user,admin", async () => {
    const first = await coordinator("Fake First", FIRST, "user,admin");
    await expect(accountRights(as(first))).resolves.toEqual({ canManage: true });
  });

  it("refuses another Coordinator, and names the account manager", async () => {
    await coordinator("Fake First", FIRST, "admin");
    const second = await coordinator("Fake Second", SECOND, "user");
    await expect(accountRights(as(second))).resolves.toEqual({
      canManage: false,
      reason: "Only the account manager can add users or change sign-in addresses. Ask Fake First.",
    });
  });

  it("refuses a Coordinator with no sign-in yet", async () => {
    await coordinator("Fake First", FIRST, "admin");
    const third = await coordinator("Fake Third", null, null);
    expect((await accountRights(as(third))).canManage).toBe(false);
  });

  it("does not name a deactivated account manager", async () => {
    const first = await coordinator("Fake First", FIRST, "admin");
    await db.update(appUser).set({ isActive: false }).where(sql`${appUser.id} = ${first.id}`);
    const second = await coordinator("Fake Second", SECOND, "user");
    await expect(accountRights(as(second))).resolves.toEqual({
      canManage: false,
      reason: "Only the account manager can add users or change sign-in addresses. Ask the Coordinator who set up the system.",
    });
  });

  // A failed read must not lock the account manager out. The 403 mapping in adminStep stays the guard.
  it("does not block when the role cannot be read", async () => {
    const first = await coordinator("Fake First", FIRST, "admin");
    await db.execute(sql`drop table neon_auth."user"`);
    await expect(accountRights(as(first))).resolves.toEqual({ canManage: true });
  });

  it("denies every other role (NFR-01)", async () => {
    const [adviser] = await db.insert(appUser).values({ fullName: "A", email: "a@example.test", role: "adviser" }).returning();
    await expect(accountRights(as(adviser!))).rejects.toThrow(AccessDeniedError);
  });

  it("requireAccountRights throws the reason as an input problem", async () => {
    await coordinator("Fake First", FIRST, "admin");
    const second = await coordinator("Fake Second", SECOND, "user");
    await expect(requireAccountRights(as(second))).rejects.toThrow(InputProblem);
    await expect(requireAccountRights(as(second))).rejects.toThrow("Ask Fake First.");
  });
});
