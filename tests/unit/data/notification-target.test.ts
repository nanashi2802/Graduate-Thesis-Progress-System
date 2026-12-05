// Issue #82 (FR-NTF-01, NFR-01): a click on a notification opens the page of the matter.
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { AccessDeniedError, type Actor } from "@/server/data/access";
import type { Db } from "@/server/data/db";
import { openNotification } from "@/server/data/notification-target";
import * as s from "@/server/data/schema";
import type { EventCode } from "@/server/notify/events";
import { seedMilestone1 } from "../../support/seed-m1";
import { makeTestDb } from "../../support/test-db";

let db: Db;
let seed: Awaited<ReturnType<typeof seedMilestone1>>;
let ids: { pr: string; commit: string; thread: string; first: string; last: string; revision: string };

const as = (u: { id: string; role: s.UserRole }) => ({ db, actor: { userId: u.id, role: u.role, isActive: true } as Actor });

beforeEach(async () => {
  ({ db } = await makeTestDb());
  seed = await seedMilestone1(db);
  const [pr] = await db.insert(s.submissionPr).values({ milestoneInstanceId: seed.milestone.id }).returning();
  const [commit] = await db
    .insert(s.manuscriptCommit)
    .values({ submissionPrId: pr!.id, ordinal: 1, fileKey: "test/82", sha256: "a".repeat(64), sizeBytes: 1, uploadedByUserId: seed.student.id })
    .returning();
  const [thread] = await db
    .insert(s.critiqueThread)
    .values({ commitId: commit!.id, authorUserId: seed.adviser.id, authorRole: "adviser", context: "iteration", body: "Fake comment" })
    .returning();
  const attempt = async (attemptNo: number) =>
    (await db.insert(s.defenseAttempt).values({ milestoneInstanceId: seed.milestone.id, attemptNo }).returning())[0]!.id;
  const first = await attempt(1);
  const last = await attempt(2);
  const [revision] = await db.insert(s.revisionItem).values({ defenseAttemptId: first, ordinal: 1, body: "Fake item" }).returning();
  ids = { pr: pr!.id, commit: commit!.id, thread: thread!.id, first, last, revision: revision!.id };
});

type Who = "student" | "adviser" | "coordinator" | "panel";
const user = (who: Who) => (who === "panel" ? seed.panel[0]! : seed[who]);

async function row(who: Who, eventCode: EventCode, targetTable: string | null, targetId: string | null) {
  const [n] = await db.insert(s.notification).values({ recipientUserId: user(who).id, eventCode, targetTable, targetId }).returning();
  return n!.id;
}
const readAt = async (id: string) => (await db.select().from(s.notification).where(eq(s.notification.id, id)))[0]!.readAt;

describe("openNotification (issue #82)", () => {
  const any = "11111111-1111-4111-8111-111111111111";
  // Functions, because the IDs exist only after `beforeEach`. The type stops a circular inference.
  const cases: [Who, EventCode, string, () => string, () => string][] = [
    ["student", "C1", "manuscript_commit", () => ids.commit, () => `/student/pr/${ids.pr}`],
    ["adviser", "C3", "critique_thread", () => ids.thread, () => `/adviser/pr/${ids.pr}`],
    ["panel", "A2", "milestone_instance", () => seed.milestone.id, () => `/panel/defense/${ids.last}`],
    ["student", "A6", "defense_attempt", () => ids.first, () => `/student/defense/${ids.first}`],
    ["student", "B4", "revision_item", () => ids.revision, () => `/student/defense/${ids.first}`],
    ["coordinator", "A1", "defense_attempt", () => ids.first, () => "/coordinator/schedule"],
    ["student", "A3", "milestone_instance", () => seed.milestone.id, () => "/student/schedule"],
    ["panel", "A3", "milestone_instance", () => seed.milestone.id, () => "/panel/dashboard"],
    ["student", "B3", "document_record", () => any, () => "/student/documents"],
    ["student", "B5", "milestone_instance", () => seed.milestone.id, () => "/student/clearance"],
    ["coordinator", "C6", "milestone_instance", () => seed.milestone.id, () => `/coordinator/submission/${seed.milestone.id}`],
    ["student", "C6", "milestone_instance", () => seed.milestone.id, () => "/student/dashboard"],
    ["coordinator", "E3", "committee", () => any, () => "/coordinator/committees"],
    ["student", "E3", "committee", () => any, () => "/student/dashboard"],
    ["adviser", "F1", "booking", () => any, () => "/adviser/consultations"],
    ["student", "F2", "booking", () => any, () => "/student/schedule"],
    ["adviser", "A4", "thesis_instance", () => seed.thesis.id, () => "/adviser/dashboard"],
    // Review Focus 2: a record that is not found.
    ["student", "C1", "manuscript_commit", () => any, () => "/student/dashboard"],
    ["student", "C2", "critique_thread", () => any, () => "/student/dashboard"],
    ["panel", "A2", "milestone_instance", () => any, () => "/panel/dashboard"],
  ];
  it.each(cases)("%s %s on %s", async (who, code, table, target, href) => {
    const id = await row(who, code, table, target());
    expect(await openNotification(as(user(who)), id)).toBe(href());
    expect(await readAt(id)).not.toBeNull();
  });

  it("gives no address for a row with no target, and still marks it read", async () => {
    const id = await row("student", "E1", null, null);
    expect(await openNotification(as(seed.student), id)).toBeNull();
    expect(await readAt(id)).not.toBeNull();
  });

  it("refuses another user's notification and marks nothing (NFR-01)", async () => {
    const id = await row("adviser", "F1", "booking", any);
    await expect(openNotification(as(seed.student), id)).rejects.toThrow(AccessDeniedError);
    expect(await readAt(id)).toBeNull();
  });
});
