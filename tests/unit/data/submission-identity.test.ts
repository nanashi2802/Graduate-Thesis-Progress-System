// R7d.19 D-14 (design/screens/SV.md, FR-SUB-02, FR-SUB-03, BR-08, NFR-01, UX-030): the identity line and the actor of
// each gate, after the same access checks.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/server/data/db";
import type { UserRole } from "@/server/data/schema";
import { submissionView } from "@/server/data/submission-view";
import { makeUser } from "../../support/fixtures";
import { actorOf, runMilestone1 } from "../../support/flow";
import { makeTestDb } from "../../support/test-db";

let db: Db;
let close: () => Promise<void>;
let f: Awaited<ReturnType<typeof runMilestone1>>;
const as = (u: { id: string; role: UserRole }) => ({ db, actor: actorOf(u) });
beforeAll(async () => {
  ({ db, close } = await makeTestDb());
  f = await runMilestone1(db);
});
afterAll(() => close());

describe("submission view identity (D-14)", () => {
  it("names the thesis, the Student, the committee and the actor of each gate", async () => {
    const v = await submissionView(as(f.coordinator), f.milestoneId);
    if (!v.open) throw new Error("closed");
    expect(v.identity.studentName).toBe(f.student.fullName);
    expect(v.identity.degreeLevel).toMatch(/masters|doctoral/);
    expect(v.identity.committee.map((m) => m.name)).toEqual(expect.arrayContaining([f.lead.fullName, f.chair.fullName]));
    expect(v.gates.length).toBeGreaterThan(0);
    for (const g of v.gates) expect(g.actor).toBeTruthy();
    expect(v.gates.find((g) => g.gate === "gate_1a")?.actor).toBe(f.adviser.fullName);
  });

  it("gives a user with no part in the thesis nothing", async () => {
    await expect(submissionView(as(await makeUser(db, "adviser")), f.milestoneId)).rejects.toThrow();
  });
});
