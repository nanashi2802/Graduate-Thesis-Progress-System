// A fresh in-memory Postgres with the real migrations (AD-A-002).
// The migrations run once for each test file; each call gets a copy of that database (about 0.5 s, not 3 s).
// The slow build in a beforeEach hook passed the 10 s hook limit on a busy machine (flaky HookTimeoutError).
// `close-test-dbs.ts` closes every database, so no test file holds its databases in memory to the end of the run.
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { Db } from "@/server/data/db";
import * as schema from "@/server/data/schema";

let migrated: Promise<Blob | File> | undefined;

async function buildMigrated() {
  const client = new PGlite();
  await migrate(drizzle({ client, schema }), { migrationsFolder: "db/migrations" });
  // Neon Auth owns these tables, so no migration makes them. The app reads the role, deletes a
  // Google link and removes a stray sign-in (AD-A-005). Only the columns the app uses are here.
  await client.exec(`
    create schema neon_auth;
    create table neon_auth."user" (id uuid primary key, email text, role text);
    create table neon_auth.account ("userId" text, "providerId" text);`);
  const dump = await client.dumpDataDir("none");
  await client.close();
  return dump;
}

let inTest = false;
const testDbs = new Set<() => Promise<void>>();
const fileDbs = new Set<() => Promise<void>>();

/** For `close-test-dbs.ts`: a database made in a test or its beforeEach closes after that test, else at the end of the file. */
export const testDbLifecycle = {
  startTest: () => {
    inTest = true;
  },
  endTest: () => closeAll(testDbs).finally(() => (inTest = false)),
  endFile: () => closeAll(fileDbs),
};

async function closeAll(set: Set<() => Promise<void>>) {
  const all = [...set];
  set.clear();
  await Promise.all(all.map((close) => close()));
}

/** `onQuery` runs for each statement, so a test can count the database trips of a read (issue #97). */
export async function makeTestDb(onQuery?: (query: string) => void): Promise<{ db: Db; close: () => Promise<void> }> {
  migrated ??= buildMigrated();
  const client = new PGlite({ loadDataDir: await migrated });
  const db = drizzle({ client, schema, logger: onQuery ? { logQuery: onQuery } : false });
  // Safe to call twice: a test file may close its database, and the lifecycle closes it again.
  const close = () => (client.closed ? Promise.resolve() : client.close());
  (inTest ? testDbs : fileDbs).add(close);
  return { db, close };
}
