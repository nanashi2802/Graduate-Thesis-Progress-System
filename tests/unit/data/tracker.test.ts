// P1-E11-T02: the Student tracker data (FR-TRK-01, FR-TRK-05, NFR-01, NFR-04, BR-09, BR-17).
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { AccessDeniedError, type Actor } from "@/server/data/access";
import type { Db } from "@/server/data/db";
import * as s from "@/server/data/schema";
import { readinessChecklist, studentTracker } from "@/server/data/tracker";
import { seedMilestone1 } from "../../support/seed-m1";
import { makeTestDb } from "../../support/test-db";

let db: Db;
let seed: Awaited<ReturnType<typeof seedMilestone1>>;
const actorOf = (u: { id: string; role: s.UserRole }): Actor => ({ userId: u.id, role: u.role, isActive: true });
const asStudent = () => ({ db, actor: actorOf(seed.student) });

let queries = 0;

beforeEach(async () => {
  ({ db } = await makeTestDb(() => queries++));
  seed = await seedMilestone1(db);
});

describe("studentTracker", () => {
  it("gives the regions for a new Student: DRAFT, an upload next action and an empty checklist", async () => {
    const t = (await studentTracker(asStudent()))!;
    expect(t.identity).toMatchObject({ degreeLevel: seed.thesis.degreeLevel, committeeNames: [], titleEditable: true });
    expect(t.identity.adviserName).toBe(seed.adviser.fullName);
    expect(t.stepper.map((x) => x.code)).toEqual(["proposal"]);
    expect(t.current).toMatchObject({ milestoneId: seed.milestone.id, code: "proposal", status: "DRAFT" });
    expect(t.next).toMatchObject({ actor: "student", action: "Open the manuscript" });
    expect(t.checklist.length).toBeGreaterThan(0);
    expect(t.checklist.every((i) => !i.done)).toBe(true);
    expect(t.outside).toMatchObject({ ethics: "NOT_SUBMITTED", ipmo: "NOT_SUBMITTED" });
    expect(t.defense).toBeNull();
    expect(t.keyDates).toMatchObject({ earliestDefenseDate: null, printedCopiesDue: null });
  });

  it("makes the title editable only while the manuscript is unlocked (FR-ACC-09, BR-07, D-24)", async () => {
    const [pr] = await db.insert(s.submissionPr).values({ milestoneInstanceId: seed.milestone.id, lockedAt: new Date() }).returning();
    expect((await studentTracker(asStudent()))!.identity.titleEditable).toBe(false);
    await db.update(s.submissionPr).set({ lockedAt: null }).where(eq(s.submissionPr.id, pr!.id));
    expect((await studentTracker(asStudent()))!.identity.titleEditable).toBe(true);
  });

  it("marks a checklist item done once its scan is locked", async () => {
    const item = (await db.select().from(s.templateRequiredItem).where(eq(s.templateRequiredItem.templateVersionId, seed.versions.proposal.id))).find(
      (i) => i.formCode === "TDW_07",
    )!;
    await db.insert(s.documentRecord).values({ milestoneInstanceId: seed.milestone.id, templateRequiredItemId: item.id, formCode: "TDW_07", state: "locked_as_submitted" });
    const t = (await studentTracker(asStudent()))!;
    expect(t.checklist.find((i) => i.id === "tdw07")!.done).toBe(true);
    expect(t.checklist.find((i) => i.id === "or")!.done).toBe(false);
  });

  it("shows the defense card with the printed copies due date after the date is confirmed (BR-09)", async () => {
    await db.update(s.milestoneInstance).set({ status: "DEFENSE_SCHEDULED" }).where(eq(s.milestoneInstance.id, seed.milestone.id));
    const [att] = await db
      .insert(s.defenseAttempt)
      .values({
        milestoneInstanceId: seed.milestone.id,
        attemptNo: 1,
        status: "scheduled",
        scheduledStartAt: new Date("2026-12-15T01:00:00Z"), // 09:00 PST
        roomOrLink: "Room 301",
      })
      .returning();
    const t = (await studentTracker(asStudent()))!;
    expect(t.defense).toEqual({ attemptId: att!.id, date: "2026-12-15", roomOrLink: "Room 301", printedCopiesDue: "2026-12-08" });
    expect(t.keyDates.printedCopiesDue).toBe("2026-12-08");
    expect(t.next.text).toContain("2026-12-15");
  });

  it("takes the printed copies due days from the template version (BR-09)", async () => {
    await db.update(s.templateVersion).set({ printedCopiesDueDays: 10 }).where(eq(s.templateVersion.id, seed.versions.proposal.id));
    await db.update(s.milestoneInstance).set({ status: "DEFENSE_SCHEDULED" }).where(eq(s.milestoneInstance.id, seed.milestone.id));
    await db.insert(s.defenseAttempt).values({ milestoneInstanceId: seed.milestone.id, attemptNo: 1, status: "scheduled", scheduledStartAt: new Date("2026-12-15T01:00:00Z"), roomOrLink: "Room 301" });
    const t = (await studentTracker(asStudent()))!;
    expect(t.defense!.printedCopiesDue).toBe("2026-12-05");
  });

  it("keeps the defense after the Coordinator closes it, so the sidebar can open the results (FR-DEF-11)", async () => {
    const [att] = await db.insert(s.defenseAttempt).values({ milestoneInstanceId: seed.milestone.id, attemptNo: 1, status: "closed", scheduledStartAt: new Date("2026-12-15T01:00:00Z"), roomOrLink: "Room 301" }).returning();
    const t = (await studentTracker(asStudent()))!;
    expect(t.defense?.attemptId).toBe(att!.id);
  });

  // Issue #97: the busy case (committee, Gate 1b passed, defense scheduled), with a bound on the database trips.
  it("shows the earliest defense date after Gate 1b, in 20 queries or fewer (BR-09, NFR-04)", async () => {
    const member = seed.panel[0]!;
    const [com] = await db.insert(s.committee).values({ thesisInstanceId: seed.thesis.id, kind: "evaluation_committee" }).returning();
    await db.insert(s.committeeMember).values({ committeeId: com!.id, memberUserId: member.id, status: "accepted" });
    const [pr] = await db.insert(s.submissionPr).values({ milestoneInstanceId: seed.milestone.id }).returning();
    const [commit] = await db
      .insert(s.manuscriptCommit)
      .values({ submissionPrId: pr!.id, ordinal: 1, fileKey: "test/tracker/1.pdf", sha256: "a".repeat(64), sizeBytes: 1024, uploadedByUserId: seed.student.id })
      .returning();
    await db.update(s.submissionPr).set({ readyCommitId: commit!.id }).where(eq(s.submissionPr.id, pr!.id));
    const endorse = (u: typeof member, at: string) =>
      db.insert(s.gateAction).values({ milestoneInstanceId: seed.milestone.id, gate: "gate_1b", result: "endorsed", actorUserId: u.id, actorRole: u.role, commitId: commit!.id, createdAt: new Date(at) });
    await endorse(seed.adviser, "2026-11-30T01:00:00Z");
    // One endorsement is not Gate 1b (FR-WFL-04).
    expect((await studentTracker(asStudent()))!.keyDates.earliestDefenseDate).toBeNull();
    await endorse(member, "2026-12-01T01:00:00Z");
    await db.update(s.milestoneInstance).set({ status: "DEFENSE_SCHEDULED" }).where(eq(s.milestoneInstance.id, seed.milestone.id));
    await db.insert(s.defenseAttempt).values({ milestoneInstanceId: seed.milestone.id, attemptNo: 1, status: "scheduled", scheduledStartAt: new Date("2026-12-15T01:00:00Z"), roomOrLink: "Room 301" });

    queries = 0;
    const t = (await studentTracker(asStudent()))!;
    expect(queries).toBeLessThanOrEqual(20);
    expect(t.keyDates).toMatchObject({ earliestDefenseDate: "2026-12-08", printedCopiesDue: "2026-12-08" });
  });

  it("shows the written reason of a Return as the next action (BR-13)", async () => {
    await db.update(s.milestoneInstance).set({ returnReason: "The method chapter is missing." }).where(eq(s.milestoneInstance.id, seed.milestone.id));
    const t = (await studentTracker(asStudent()))!;
    expect(t.next.text).toContain("The method chapter is missing.");
  });

  it("is for a Student only, and a Student with no thesis gets null (NFR-01)", async () => {
    await expect(studentTracker({ db, actor: actorOf(seed.adviser) })).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(studentTracker({ db, actor: actorOf(seed.coordinator) })).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(studentTracker({ db, actor: { ...actorOf(seed.student), isActive: false } })).rejects.toBeInstanceOf(AccessDeniedError);
    const [other] = await db
      .insert(s.appUser)
      .values({ email: "other@example.test", fullName: "Other Student", role: "student", authUserId: "other-auth" })
      .returning();
    expect(await studentTracker({ db, actor: actorOf(other!) })).toBeNull();
  });
});

describe("readinessChecklist (C5 names the missing items, BR-18)", () => {
  it("gives the Coordinator and the thesis Student the list, and refuses a Panel Member with no seat (NFR-01)", async () => {
    const forCoordinator = await readinessChecklist({ db, actor: actorOf(seed.coordinator) }, seed.milestone.id);
    expect(forCoordinator.length).toBeGreaterThan(0);
    expect(await readinessChecklist(asStudent(), seed.milestone.id)).toEqual(forCoordinator);
    await expect(readinessChecklist({ db, actor: actorOf(seed.panel[0]!) }, seed.milestone.id)).rejects.toBeInstanceOf(AccessDeniedError);
  });
});
