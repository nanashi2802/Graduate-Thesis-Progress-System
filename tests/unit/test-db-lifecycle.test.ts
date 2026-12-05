// The PGlite test databases (tests/support/test-db.ts): each call gets a migrated copy, and the setup file closes it
// after its test (made in beforeEach or the test) or at the end of the file (made in beforeAll). Memory, flaky hooks.
// Each test works alone and in any order (agent-r note 2, PR #111): the "closed after its test" check is in afterAll.
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/server/data/db";
import { makeTestDb } from "../support/test-db";

const fileDb: { db?: Db } = {};
const perTest: Db[] = [];

beforeAll(async () => {
  ({ db: fileDb.db } = await makeTestDb());
});

beforeEach(async () => {
  perTest.push((await makeTestDb()).db);
});

const count = async (db: Db, q: ReturnType<typeof sql>) => ((await db.execute(q)) as unknown as { rows: { n: number }[] }).rows[0]!.n;

const current = () => perTest.at(-1)!;

const isOpen = async (db: Db) => {
  try {
    await db.execute(sql`select 1`);
    return true;
  } catch {
    return false;
  }
};

describe("makeTestDb lifecycle", () => {
  it("gives a copy with the migrated schema", async () => {
    expect(await count(current(), sql`select count(*)::int as n from information_schema.tables where table_schema = 'app'`)).toBeGreaterThan(30);
  });

  it("keeps this test's beforeEach database open during the test", async () => {
    expect(await isOpen(current())).toBe(true);
  });

  it("keeps the beforeAll database open across tests", async () => {
    expect(await isOpen(fileDb.db!)).toBe(true);
  });

  it("gives each call its own database: a write in one is not in another", async () => {
    const a = (await makeTestDb()).db;
    const b = (await makeTestDb()).db;
    await a.execute(sql`create table app.zz_probe (x int)`);
    expect(await count(b, sql`select count(*)::int as n from information_schema.tables where table_name = 'zz_probe'`)).toBe(0);
  });
});

afterAll(async () => {
  // Every test's afterEach has run, so each beforeEach database is closed. The setup file's afterAll runs after this
  // one (sequence.hooks "stack"), so the beforeAll database is still open here.
  expect(perTest.length).toBeGreaterThan(0);
  for (const db of perTest) expect(await isOpen(db)).toBe(false);
  expect(await isOpen(fileDb.db!)).toBe(true);
});
