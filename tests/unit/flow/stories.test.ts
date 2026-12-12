// Each demo Student stops at the right place, and the live step of the demo works from there (demo/DEMO_SCRIPT.md).
// The story runs on PGlite with the real text and the real file kit. The file store is a fake.
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import type { DataContext } from "@/server/data/access";
import { verifyClearanceItem, clearanceView } from "@/server/data/clearance";
import type { Db } from "@/server/data/db";
import { commonDefenseWindows } from "@/server/data/consultations";
import { proposeDefenseDate } from "@/server/data/defense";
import { listThreads } from "@/server/data/manuscript";
import { listRevisionItems } from "@/server/data/revisions";
import * as s from "@/server/data/schema";
import { manuscriptAccessEnded } from "@/server/data/scope";
import { cast, type Story } from "../../support/demo-cast";
import { kitFor } from "../../support/demo-kit";
import { ctxOf, makeStaff, publishDefenseTimes, runStory } from "../../support/story";
import { studentTracker } from "@/server/data/tracker";
import { makeTestDb } from "../../support/test-db";

let n = 0;
const store = { createUploadLink: async (r: { kind: string; contentType: string }) => ({ key: `demo/${r.kind}/${++n}.${r.contentType === "application/pdf" ? "pdf" : "jpg"}`, url: "https://store.test", headers: {} }), checkStoredFile: async () => true };
const auth = async () => ({ authUserId: crypto.randomUUID() });

async function play(story: Story) {
  const { db } = await makeTestDb();
  const [coordinator] = await db.insert(s.appUser).values({ fullName: cast.coordinator.fullName, email: cast.coordinator.email, role: "coordinator" }).returning();
  const staff = await makeStaff(db, coordinator!, auth);
  await publishDefenseTimes(db, staff);
  const student = cast.students.find((x) => x.story === story)!;
  const r = await runStory({ db, staff, student, kit: kitFor(student.slug, store), createAuth: auth, order: 0 });
  const as = (u: s.AppUser): DataContext => ctxOf(db, u);
  return { db, r, as, coordinator: coordinator!, student, adviser: staff.advisers[student.adviser]!, panel: staff.panelMembers };
}
const milestones = async (db: Db, thesisId: string) => Object.fromEntries((await db.select().from(s.milestoneInstance).where(eq(s.milestoneInstance.thesisInstanceId, thesisId))).map((m) => [m.milestoneCode, m]));
/** The Philippine date `d` days from now. */
const day = (d: number) => new Date(Date.now() + d * 86_400_000 + 8 * 3_600_000).toISOString().slice(0, 10);

/** Stored files: commits, document scans and sheet scans. */
async function storedFiles(db: Db) {
  const sheets = await db.select().from(s.evaluationEntry);
  return (await db.select().from(s.manuscriptCommit)).length + (await db.select().from(s.documentFile)).length + sheets.filter((e) => e.sheetFileKey).length;
}

describe("demo stories", () => {
  it("one Adviser and one Panel Member sit with all 3 Students, so 6 people sign in", () => {
    for (const x of cast.students) {
      expect(x.adviser).toBe(0);
      expect([x.committee.lead, x.finalPanel?.chair ?? 0]).toEqual([0, 0]);
    }
  });

  it("m1_gate1b: the next 3 days are blocked, and the Student can propose a common free day (BR-09, FR-SCH-08)", async () => {
    const { db, r, as } = await play("m1_gate1b");
    const m = (await milestones(db, r.thesisId)).proposal!;
    expect(m.status).toBe("COMMITTEE_ENDORSED");
    expect((await studentTracker(as(r.student)))!.keyDates.earliestDefenseDate).toBe(day(4));
    const free = await commonDefenseWindows(as(r.student), r.thesisId);
    const after = free.filter((f) => f.start.getTime() > Date.now() + 5 * 86_400_000);
    expect(after.length).toBeGreaterThanOrEqual(20);
    await expect(proposeDefenseDate(as(r.student), m.id, day(2))).rejects.toThrow();
    await proposeDefenseDate(as(r.student), m.id, after[0]!.start.toISOString().slice(0, 10));
    expect((await milestones(db, r.thesisId)).proposal!.status).toBe("DATE_PROPOSED");
    expect(await storedFiles(db)).toBe(8);
  });

  it("m2_review: Milestone 1 is complete and Milestone 2 waits for the Adviser", async () => {
    const { db, r, as, adviser } = await play("m2_review");
    const m = await milestones(db, r.thesisId);
    expect([m.proposal!.status, m.pre_final!.status]).toEqual(["CERTIFIED", "READY"]);
    const [attempt] = await db.select().from(s.defenseAttempt).where(eq(s.defenseAttempt.milestoneInstanceId, m.proposal!.id));
    expect(attempt!.verdict).toBe("approved_with_revisions");
    expect((await listRevisionItems(as(r.student), attempt!.id)).map((i) => [i.allAccepted, i.linkedCommitOrdinal])).toEqual([[true, 3], [true, 3]]);
    expect((await listThreads(as(adviser), m.pre_final!.id)).filter((t) => t.thread.state === "OPEN")).toHaveLength(3);
    expect(await storedFiles(db)).toBe(17);
  });

  it("m3_clearance: 5 of 7 items are done, and the Coordinator can verify the final copy (FR-CLR-03)", async () => {
    const { db, r, as, coordinator } = await play("m3_clearance");
    const m = (await milestones(db, r.thesisId)).final!;
    expect(m.status).toBe("FINAL_APPROVED");
    const rows = (await clearanceView(as(r.student), m.id)).rows;
    expect(rows.filter((x) => !x.done).map((x) => [x.kind, x.evidence!.state])).toEqual([["final_copy", "locked_as_submitted"], ["journal_pub", "not_started"]]);
    expect(rows).toHaveLength(7);
    expect(await manuscriptAccessEnded(as(coordinator), r.thesisId)).toBe(false);
    expect(await storedFiles(db)).toBe(47);
    await verifyClearanceItem(as(coordinator), { milestoneId: m.id, kind: "final_copy", matchesApproved: true });
  });
});
