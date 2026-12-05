// P1-E03-T03: a Student account with its Thesis Instance and Milestone 1
// (FR-ACC-04, FR-ACC-07, BR-03, INV-02, INV-04).
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AccessDeniedError, type Actor } from "@/server/data/access";
import { DuplicateEmailError } from "@/server/data/accounts";
import { InputProblem } from "@/server/data/coordinator";
import type { Db } from "@/server/data/db";
import * as s from "@/server/data/schema";
import { createStudent, listStudents, TITLE_LOCKED, updateThesisTitle, type NewStudent } from "@/server/data/students";
import { latestVersionId } from "@/server/data/templates";
import { makeUser } from "../../support/fixtures";
import { makeTestDb } from "../../support/test-db";

let db: Db;
let coordinator: Actor;
let adviserId: string;
const fakeAuth = vi.fn(async () => ({ authUserId: `auth-${crypto.randomUUID()}` }));

let queries = 0;

beforeEach(async () => {
  ({ db } = await makeTestDb(() => queries++));
  const c = await makeUser(db, "coordinator");
  coordinator = { userId: c.id, role: "coordinator", isActive: true };
  adviserId = (await makeUser(db, "adviser")).id;
  fakeAuth.mockClear();
});

const student = (over: Partial<NewStudent> = {}): NewStudent => ({
  fullName: "Fake Student",
  email: "Fake.Student@Example.test",
  degreeLevel: "masters",
  programStartTerm: "2025-1",
  comprehensiveExamDate: "2026-06-01",
  writing1Course: "RSH_641",
  adviserUserId: adviserId,
  title: "A federated learning framework",
  ...over,
});

describe("createStudent", () => {
  it("sends the set-password link to the new student (FR-ACC-08, INV-30)", async () => {
    const sendSetLink = vi.fn(async () => {});
    await createStudent({ db, actor: coordinator }, student(), fakeAuth, undefined, { sendSetLink });
    expect(sendSetLink).toHaveBeenCalledWith("fake.student@example.test");
  });

  it("makes the account, the thesis, Milestone 1 on the latest Proposal version, and one audit record", async () => {
    const res = await createStudent({ db, actor: coordinator }, student(), fakeAuth);
    const [user] = await db.select().from(s.appUser).where(eq(s.appUser.id, res.userId));
    expect(user).toMatchObject({ role: "student", email: "fake.student@example.test" });
    const [thesis] = await db.select().from(s.thesisInstance);
    expect(thesis).toMatchObject({ id: res.thesisId, adviserUserId: adviserId, createdByUserId: coordinator.userId });
    const [m] = await db.select().from(s.milestoneInstance);
    expect(m).toMatchObject({ milestoneCode: "proposal", status: "DRAFT", templateVersionId: await latestVersionId(db, "proposal") });
    expect(await db.select().from(s.auditRecord)).toHaveLength(1);
    const list = await listStudents({ db, actor: coordinator });
    expect(list).toHaveLength(1);
    expect(list[0]!.milestones).toHaveLength(1);
  });

  it("refuses a non-Adviser or a deactivated Adviser before it makes a Neon Auth user (FR-ACC-07)", async () => {
    const panel = await makeUser(db, "panel_member");
    await expect(createStudent({ db, actor: coordinator }, student({ adviserUserId: panel.id }), fakeAuth)).rejects.toThrow(
      InputProblem,
    );
    const inactive = await makeUser(db, "adviser");
    await db.update(s.appUser).set({ isActive: false }).where(eq(s.appUser.id, inactive.id));
    await expect(
      createStudent({ db, actor: coordinator }, student({ adviserUserId: inactive.id }), fakeAuth),
    ).rejects.toThrow(/deactivated/);
    expect(fakeAuth).not.toHaveBeenCalled();
  });

  it("refuses a duplicate email and bad input", async () => {
    await createStudent({ db, actor: coordinator }, student(), fakeAuth);
    await expect(createStudent({ db, actor: coordinator }, student(), fakeAuth)).rejects.toThrow(DuplicateEmailError);
    await expect(
      createStudent({ db, actor: coordinator }, student({ email: "b@example.test", comprehensiveExamDate: "June" }), fakeAuth),
    ).rejects.toThrow(InputProblem);
  });

  it("leaves no rows when a write in the transaction fails", async () => {
    const auth = vi.fn(async () => ({ authUserId: "auth-same" }));
    await createStudent({ db, actor: coordinator }, student(), auth);
    // The same Neon Auth id breaks the unique key on the second account.
    await expect(createStudent({ db, actor: coordinator }, student({ email: "two@example.test" }), auth)).rejects.toThrow();
    expect(await db.select().from(s.thesisInstance)).toHaveLength(1);
    expect(await db.select().from(s.milestoneInstance)).toHaveLength(1);
  });

  it("stores the working title at account creation (FR-ACC-04, D-24)", async () => {
    await createStudent({ db, actor: coordinator }, student({ title: "  A federated learning framework  " }), fakeAuth);
    const [thesis] = await db.select().from(s.thesisInstance);
    expect(thesis!.title).toBe("A federated learning framework");
  });

  it("refuses an empty title or one over 300 characters", async () => {
    for (const title of ["", "   ", "x".repeat(301)]) {
      await expect(createStudent({ db, actor: coordinator }, student({ title }), fakeAuth)).rejects.toThrow(
        "Write a thesis title of 1 to 300 characters.",
      );
    }
    expect(fakeAuth).not.toHaveBeenCalled();
    await createStudent({ db, actor: coordinator }, student({ title: "x".repeat(300) }), fakeAuth);
  });

  // D-15 A (R7d.8, BR-17, FR-WFL-12): C2 shows the residency flag from the Student list, not from the overview.
  it("gives each Student row the residency end date and warning, from the same rule as the overview", async () => {
    await createStudent({ db, actor: coordinator }, student({ programStartTerm: "2021-1" }), fakeAuth);
    await createStudent({ db, actor: coordinator }, student({ email: "b@example.test", fullName: "Bea Fake", degreeLevel: "doctoral", programStartTerm: "2026-1" }), fakeAuth);
    await createStudent({ db, actor: coordinator }, student({ email: "c@example.test", fullName: "Carlo Fake", programStartTerm: "bad" }), fakeAuth);
    const list = await listStudents({ db, actor: coordinator }, new Date("2026-12-01T00:00:00Z"));
    const by = Object.fromEntries(list.map((r) => [r.studentName, r.residency]));
    expect(by["Fake Student"]).toEqual({ endDate: "2026-12-31", daysLeft: 30, warning: true });
    expect(by["Bea Fake"]).toMatchObject({ endDate: "2033-12-31", warning: false });
    expect(by["Carlo Fake"]).toBeNull();
  });

  it("denies every role except the Coordinator", async () => {
    const adviser: Actor = { userId: adviserId, role: "adviser", isActive: true };
    await expect(createStudent({ db, actor: adviser }, student(), fakeAuth)).rejects.toThrow(AccessDeniedError);
    await expect(listStudents({ db, actor: adviser })).rejects.toThrow(AccessDeniedError);
  });
});

describe("updateThesisTitle (FR-ACC-09, BR-07, D-24)", () => {
  async function made() {
    const res = await createStudent({ db, actor: coordinator }, student(), fakeAuth);
    const me: Actor = { userId: res.userId, role: "student", isActive: true };
    return { ...res, me };
  }
  const titleOf = async (thesisId: string) =>
    (await db.select().from(s.thesisInstance).where(eq(s.thesisInstance.id, thesisId)))[0]!.title;

  it("lets the Student edit the title before Gate 1b, with an audit record", async () => {
    const t = await made();
    await updateThesisTitle({ db, actor: t.me }, { title: "  A better title  " });
    expect(await titleOf(t.thesisId)).toBe("A better title");
    const audit = await db.select().from(s.auditRecord).where(eq(s.auditRecord.action, "thesis.title"));
    expect(audit).toEqual([expect.objectContaining({ targetTable: "thesis_instance", targetId: t.thesisId, actorUserId: t.me.userId })]);
  });

  it("refuses an empty title or one over 300 characters", async () => {
    const t = await made();
    for (const title of [" ", "x".repeat(301)]) {
      await expect(updateThesisTitle({ db, actor: t.me }, { title })).rejects.toThrow("Write a thesis title of 1 to 300 characters.");
    }
    expect(await titleOf(t.thesisId)).toBe("A federated learning framework");
  });

  // Title lock, option A (UX-P-07a, owner 28 Nov 2026): the title follows the manuscript lock (`submission_pr.locked_at`).
  const lockPr = (milestoneInstanceId: string, lockedAt: Date | null) =>
    db.insert(s.submissionPr).values({ milestoneInstanceId, lockedAt }).returning();
  const titleAudits = () => db.select().from(s.auditRecord).where(eq(s.auditRecord.action, "thesis.title"));

  it("refuses the edit while the manuscript is locked at Gate 1b, and writes no audit record", async () => {
    const t = await made();
    await lockPr(t.milestoneId, new Date());
    await expect(updateThesisTitle({ db, actor: t.me }, { title: "Too late" })).rejects.toThrow(TITLE_LOCKED);
    expect(await titleOf(t.thesisId)).toBe("A federated learning framework");
    expect(await titleAudits()).toEqual([]);
    expect(TITLE_LOCKED).toBe("The title is locked while the manuscript is locked. It opens when the defense closes.");
  });

  it("allows the edit again when the defense closes and the manuscript unlocks, with an audit record", async () => {
    const t = await made();
    const [pr] = await lockPr(t.milestoneId, new Date());
    await db.update(s.submissionPr).set({ lockedAt: null }).where(eq(s.submissionPr.id, pr!.id));
    await updateThesisTitle({ db, actor: t.me }, { title: "A revised title" });
    expect(await titleOf(t.thesisId)).toBe("A revised title");
    expect(await titleAudits()).toEqual([
      expect.objectContaining({ targetId: t.thesisId, detail: { from: "A federated learning framework", to: "A revised title" } }),
    ]);
  });

  it("locks the title again at the Gate 1b of the next milestone", async () => {
    const t = await made();
    await lockPr(t.milestoneId, null);
    const [first] = await db.select().from(s.milestoneInstance).where(eq(s.milestoneInstance.id, t.milestoneId));
    const [next] = await db
      .insert(s.milestoneInstance)
      .values({ thesisInstanceId: t.thesisId, templateVersionId: first!.templateVersionId, milestoneCode: "pre_final" })
      .returning();
    await lockPr(next!.id, new Date());
    await expect(updateThesisTitle({ db, actor: t.me }, { title: "Too late" })).rejects.toThrow(TITLE_LOCKED);
  });

  it("still allows the edit after a Gate 1b endorsement that did not lock the manuscript", async () => {
    const t = await made();
    await lockPr(t.milestoneId, null);
    await db.insert(s.gateAction).values({ milestoneInstanceId: t.milestoneId, gate: "gate_1b", result: "endorsed", actorUserId: adviserId, actorRole: "adviser" });
    await updateThesisTitle({ db, actor: t.me }, { title: "Still open" });
    expect(await titleOf(t.thesisId)).toBe("Still open");
  });

  it("still allows the edit after a Gate 1a only", async () => {
    const t = await made();
    await db.insert(s.gateAction).values({ milestoneInstanceId: t.milestoneId, gate: "gate_1a", result: "endorsed", actorUserId: adviserId, actorRole: "adviser" });
    await updateThesisTitle({ db, actor: t.me }, { title: "Still open" });
    expect(await titleOf(t.thesisId)).toBe("Still open");
  });

  it("refuses the edit by an Adviser, a Panel Member and a deactivated account (NFR-01)", async () => {
    const t = await made();
    const adviser: Actor = { userId: adviserId, role: "adviser", isActive: true };
    const panel: Actor = { userId: (await makeUser(db, "panel_member")).id, role: "panel_member", isActive: true };
    for (const actor of [adviser, panel, { ...t.me, isActive: false }, { ...coordinator, isActive: false }]) {
      await expect(updateThesisTitle({ db, actor }, { title: "x", thesisId: t.thesisId })).rejects.toThrow(AccessDeniedError);
    }
    expect(await titleOf(t.thesisId)).toBe("A federated learning framework");
  });

  // Issue #83, decision (a): the Coordinator can correct the title on C2.
  it("lets the Coordinator correct a title, with an audit record in the Coordinator role", async () => {
    const t = await made();
    await updateThesisTitle({ db, actor: coordinator }, { thesisId: t.thesisId, title: " A corrected title " });
    expect(await titleOf(t.thesisId)).toBe("A corrected title");
    expect(await titleAudits()).toEqual([
      expect.objectContaining({ targetId: t.thesisId, actorUserId: coordinator.userId, actorRole: "coordinator", detail: { from: "A federated learning framework", to: "A corrected title" } }),
    ]);
  });

  it("holds the Coordinator to the same manuscript lock (BR-07)", async () => {
    const t = await made();
    await lockPr(t.milestoneId, new Date());
    await expect(updateThesisTitle({ db, actor: coordinator }, { thesisId: t.thesisId, title: "x" })).rejects.toThrow(TITLE_LOCKED);
    expect(await titleOf(t.thesisId)).toBe("A federated learning framework");
  });

  it("refuses a Coordinator call with no thesis", async () => {
    await made();
    await expect(updateThesisTitle({ db, actor: coordinator }, { title: "x" })).rejects.toThrow(InputProblem);
  });

  it("changes only the Student's own thesis, even when the Student names another one (NFR-01)", async () => {
    const mine = await made();
    const other = await createStudent({ db, actor: coordinator }, student({ email: "other@example.test" }), fakeAuth);
    await updateThesisTitle({ db, actor: mine.me }, { title: "Mine", thesisId: other.thesisId });
    expect(await titleOf(mine.thesisId)).toBe("Mine");
    expect(await titleOf(other.thesisId)).toBe("A federated learning framework");
  });

  // Issue #97: the C2 and C4 list is two reads that run together.
  it("reads the Student list in two queries (NFR-04)", async () => {
    queries = 0;
    await listStudents({ db, actor: coordinator });
    expect(queries).toBe(2);
  });

  it("gives each C2 row its title and its lock state", async () => {
    const t = await made();
    const row = async () => (await listStudents({ db, actor: coordinator }))[0]!;
    expect(await row()).toMatchObject({ title: "A federated learning framework", titleLocked: false });
    await lockPr(t.milestoneId, new Date());
    expect((await row()).titleLocked).toBe(true);
  });
});
