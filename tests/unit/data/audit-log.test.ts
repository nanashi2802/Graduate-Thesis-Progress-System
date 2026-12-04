// Task R7d.1 (C10, FR-RPT-01, FR-RPT-02, FR-NTF-07, NFR-01, BR-19): the read of the audit log, with email events.
// The Coordinator reads every record; any other role is refused before a query. Filters: Student, actor, action group,
// date (PHT days). Read only: the function writes nothing.
import { beforeEach, describe, expect, it } from "vitest";
import { AccessDeniedError, type Actor } from "@/server/data/access";
import { listAudit } from "@/server/data/audit";
import type { Db } from "@/server/data/db";
import * as s from "@/server/data/schema";
import { makeThesisChain } from "../../support/fixtures";
import { makeTestDb } from "../../support/test-db";

let db: Db;
let chain: Awaited<ReturnType<typeof makeThesisChain>>;
let coordinator: Actor;
const at = (iso: string) => new Date(iso);

beforeEach(async () => {
  ({ db } = await makeTestDb());
  chain = await makeThesisChain(db);
  coordinator = { userId: chain.coordinator.id, role: "coordinator", isActive: true };
  const audit = (actor: { id: string; role: s.UserRole }, action: string, targetTable: string, targetId: string | null, createdAt: Date, detail: Record<string, unknown> | null = null) =>
    db.insert(s.auditRecord).values({ actorUserId: actor.id, actorRole: actor.role, action, targetTable, targetId, detail, createdAt });
  // One row for each path to the thesis, and one row with no thesis.
  await audit(chain.coordinator, "student.create", "thesis_instance", chain.thesis.id, at("2027-01-04T01:00:00Z"), { degreeLevel: "masters" });
  await audit(chain.student, "manuscript.commit", "manuscript_commit", chain.commit.id, at("2027-01-05T01:00:00Z"));
  await audit(chain.adviser, "gate_1b.endorse", "milestone_instance", chain.milestone.id, at("2027-01-06T01:00:00Z"), { from: "READY", to: "ADVISER_ENDORSED", formCode: "TDW_07", state: "locked_as_submitted" });
  await audit(chain.coordinator, "user.update", "app_user", chain.adviser.id, at("2027-01-06T17:00:00Z"), { email: "changed" });
  // An email about the thesis (FR-NTF-07): the notification target leads to the Student.
  const [note] = await db
    .insert(s.notification)
    .values({ recipientUserId: chain.adviser.id, eventCode: "A1", targetTable: "milestone_instance", targetId: chain.milestone.id })
    .returning();
  await db.insert(s.emailLog).values({ notificationId: note!.id, recipientUserId: chain.adviser.id, eventCode: "A1", result: "failed", error: "Fake bounce", createdAt: at("2027-01-07T01:00:00Z") });
});

describe("listAudit (R7d.1)", () => {
  it("refuses every role except the Coordinator, and makes no query", async () => {
    let queried = false;
    const spy = new Proxy(db, { get: (t, k) => ((queried = true), Reflect.get(t, k)) }) as Db;
    for (const role of ["student", "adviser", "panel_member"] as const) {
      const actor: Actor = { userId: chain.student.id, role, isActive: true };
      await expect(listAudit({ db: spy, actor }, {})).rejects.toThrow(AccessDeniedError);
    }
    await expect(listAudit({ db: spy, actor: { ...coordinator, isActive: false } }, {})).rejects.toThrow(AccessDeniedError);
    expect(queried).toBe(false);
  });

  it("lists the audit records and the email events, newest first, with the actor, the Student and the detail", async () => {
    const rows = await listAudit({ db, actor: coordinator }, {});
    expect(rows.map((r) => r.action)).toEqual(["email.failed", "user.update", "gate_1b.endorse", "manuscript.commit", "student.create"]);
    const email = rows[0]!;
    expect(email).toMatchObject({ source: "email", actorName: "System", actorRole: null, thesisId: chain.thesis.id, studentName: chain.student.fullName });
    expect(email.detail).toContain("A1");
    expect(email.detail).toContain(chain.adviser.fullName);
    expect(email.detail).toContain("Fake bounce");
    const commit = rows.find((r) => r.action === "manuscript.commit")!;
    expect(commit).toMatchObject({ source: "audit", actorName: chain.student.fullName, actorRole: "student", thesisId: chain.thesis.id });
    expect(rows.find((r) => r.action === "user.update")).toMatchObject({ thesisId: null, studentName: null, detail: "email: changed" });
    // R7d.11 live check (UX-016): keys and stored values show as words, never raw codes.
    // jsonb keeps its own key order, so the test checks each part.
    const parts = rows.find((r) => r.action === "gate_1b.endorse")!.detail.split(", ").sort();
    expect(parts).toEqual(["form code: TDW 07", "from: Ready", "state: locked as submitted", "to: Adviser endorsed"]);
  });

  it("filters by Student, actor, action group and PHT date", async () => {
    const ctx = { db, actor: coordinator };
    expect((await listAudit(ctx, { thesisId: chain.thesis.id })).map((r) => r.action)).toEqual(["email.failed", "gate_1b.endorse", "manuscript.commit", "student.create"]);
    expect((await listAudit(ctx, { actorId: chain.coordinator.id })).map((r) => r.action)).toEqual(["user.update", "student.create"]);
    expect((await listAudit(ctx, { group: "gate" })).map((r) => r.action)).toEqual(["gate_1b.endorse"]);
    expect((await listAudit(ctx, { group: "email" })).map((r) => r.action)).toEqual(["email.failed"]);
    // 2027-01-06T17:00Z is 7 Jan 01:00 PHT: it belongs to 7 Jan, not 6 Jan.
    expect((await listAudit(ctx, { from: "2027-01-06", to: "2027-01-06" })).map((r) => r.action)).toEqual(["gate_1b.endorse"]);
    expect((await listAudit(ctx, { from: "2027-01-07" })).map((r) => r.action)).toEqual(["email.failed", "user.update"]);
  });

  it("an actor filter leaves out the email events (the system sends them), and the limit keeps the newest", async () => {
    const ctx = { db, actor: coordinator };
    expect((await listAudit(ctx, { actorId: chain.adviser.id })).map((r) => r.source)).toEqual(["audit"]);
    expect((await listAudit(ctx, { limit: 2 })).map((r) => r.action)).toEqual(["email.failed", "user.update"]);
  });

  it("writes nothing (BR-19)", async () => {
    const before = (await db.select().from(s.auditRecord)).length;
    await listAudit({ db, actor: coordinator }, {});
    expect((await db.select().from(s.auditRecord)).length).toBe(before);
  });
});
