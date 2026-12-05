// A fresh in-memory Postgres with the real migrations (AD-A-002).
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { Db } from "@/server/data/db";
import * as schema from "@/server/data/schema";

/** `onQuery` runs for each statement, so a test can count the database trips of a read (issue #97). */
export async function makeTestDb(onQuery?: () => void): Promise<{ db: Db; close: () => Promise<void> }> {
  const client = new PGlite();
  const db = drizzle({ client, schema, logger: onQuery ? { logQuery: onQuery } : false });
  await migrate(db, { migrationsFolder: "db/migrations" });
  return { db, close: () => client.close() };
}
