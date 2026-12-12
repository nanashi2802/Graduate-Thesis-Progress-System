// The demo seed: the cast of demo/cast.json, each Student at their story point, with real files. Not part of CI.
// Run: pnpm db:seed-demo. It reads .env.prod-seed (git-ignored). Fake people only (AGENTS.md §11).
// It runs one time on an empty database. Commits, scans and audit records cannot be deleted (BR-19), so to seed again,
// first restore the Neon branch to an empty state. To go back to the start of the demo, use `pnpm db:reset-demo`.
import { expect, test } from "vitest";
import { getDb } from "@/server/data/db";
import * as s from "@/server/data/schema";
import { checkStoredFile, createUploadLink } from "@/server/files/storage";
import { cast } from "../support/demo-cast";
import { kitFor } from "../support/demo-kit";
import { makeStaff, publishDefenseTimes, runStory } from "../support/story";
import { bootstrapCoordinator } from "./neon-auth";
import { assertDemoTarget } from "./target";

async function send(link: { url: string; headers: Record<string, string> }, bytes: Uint8Array<ArrayBuffer>) {
  const res = await fetch(link.url, { method: "PUT", headers: link.headers, body: bytes });
  if (!res.ok) throw new Error(`upload: HTTP ${res.status} ${await res.text()}`);
}

test("seed the demo cast", { timeout: 3_600_000 }, async () => {
  process.loadEnvFile(".env.prod-seed");
  assertDemoTarget(process.env);
  const db = getDb();
  if ((await db.select({ id: s.appUser.id }).from(s.appUser).limit(1)).length) throw new Error("the prod branch is not empty: the demo seed runs one time only");
  if ((await db.select().from(s.templateVersion)).length !== 3) throw new Error("copy the template rows first");

  const { authUserId, createAuth } = await bootstrapCoordinator(db, cast.coordinator);
  const [coordinator] = await db.insert(s.appUser).values({ authUserId, fullName: cast.coordinator.fullName, email: cast.coordinator.email, role: "coordinator" }).returning();
  const staff = await makeStaff(db, coordinator!, createAuth);
  await publishDefenseTimes(db, staff);
  for (const [order, student] of cast.students.entries()) {
    await runStory({ db, staff, student, kit: kitFor(student.slug, { createUploadLink, checkStoredFile }, send), createAuth, order });
    console.log(`${student.email}: ${student.story}`);
  }
  expect(await db.select().from(s.thesisInstance)).toHaveLength(cast.students.length);
});
