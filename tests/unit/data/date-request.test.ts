// D-13 (C5, FR-DEF-03, FR-SCH-07, BR-09, NFR-01, INV-28): the date request with each evaluator's availability for the
// proposed date, and the date the printed copies are due. Only the Coordinator reads it.
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { AccessDeniedError, type Actor } from "@/server/data/access";
import type { Db } from "@/server/data/db";
import { dateRequest } from "@/server/data/defense";
import * as s from "@/server/data/schema";
import { seedMilestone1 } from "../../support/seed-m1";
import { makeTestDb } from "../../support/test-db";

let db: Db;
let seed: Awaited<ReturnType<typeof seedMilestone1>>;
const actorOf = (u: { id: string; role: s.UserRole }): Actor => ({ userId: u.id, role: u.role, isActive: true });
const coord = () => ({ db, actor: actorOf(seed.coordinator) });

beforeEach(async () => {
  ({ db } = await makeTestDb());
  seed = await seedMilestone1(db);
  const [c] = await db.insert(s.committee).values({ thesisInstanceId: seed.thesis.id, kind: "evaluation_committee" }).returning();
  await db.insert(s.committeeMember).values([
    { committeeId: c!.id, memberUserId: seed.panel[0]!.id, designation: "lead_panel_member", status: "accepted" },
    { committeeId: c!.id, memberUserId: seed.panel[1]!.id, designation: "panel_chair", status: "accepted" },
  ]);
  await db.update(s.milestoneInstance).set({ status: "DATE_PROPOSED" }).where(eq(s.milestoneInstance.id, seed.milestone.id));
});

const propose = (proposedDate: string) => db.insert(s.defenseAttempt).values({ milestoneInstanceId: seed.milestone.id, attemptNo: 1, proposedDate });
const slot = (ownerUserId: string, startsAt: string, over: Partial<typeof s.slot.$inferInsert> = {}) =>
  db.insert(s.slot).values({ ownerUserId, slotType: "defense", mode: "in_person", startsAt: new Date(startsAt), endsAt: new Date(new Date(startsAt).getTime() + 3_600_000), ...over });

describe("dateRequest (D-13)", () => {
  it("refuses every role except an active Coordinator, and makes no query", async () => {
    let queried = false;
    const spy = new Proxy(db, { get: (t, k) => ((queried = true), Reflect.get(t, k)) }) as Db;
    const refused: Actor[] = [actorOf(seed.student), actorOf(seed.adviser), actorOf(seed.panel[0]!), { ...actorOf(seed.coordinator), isActive: false }];
    for (const actor of refused) await expect(dateRequest({ db: spy, actor }, seed.milestone.id)).rejects.toThrow(AccessDeniedError);
    expect(queried).toBe(false);
  });

  it("gives each evaluator the open defense slot on the proposed date (PHT), or none", async () => {
    await propose("2027-02-10");
    // 16:30 UTC on 9 Feb is 00:30 on 10 Feb in the Philippines: it counts.
    await slot(seed.adviser.id, "2027-02-09T16:30:00Z");
    // A taken slot, a consultation slot and a slot on another day are not open defense slots for this date.
    await slot(seed.panel[0]!.id, "2027-02-10T01:00:00Z", { status: "confirmed" });
    await slot(seed.panel[0]!.id, "2027-02-10T03:00:00Z", { slotType: "consultation", mode: "in_person" });
    await slot(seed.panel[1]!.id, "2027-02-11T01:00:00Z");
    await slot(seed.panel[1]!.id, "2027-02-10T05:00:00Z", { mode: "online", meetingLink: "https://meet.test/secret" });

    const r = (await dateRequest(coord(), seed.milestone.id))!;
    expect(r.proposedDate).toBe("2027-02-10");
    // BR-09: 7 days before the defense.
    expect(r.copiesDueDate).toBe("2027-02-03");
    expect(r.expectedCopies).toBeGreaterThan(0);
    const by = Object.fromEntries(r.members.map((m) => [m.userId, m]));
    expect(Object.keys(by).sort()).toEqual([seed.adviser.id, seed.panel[0]!.id, seed.panel[1]!.id].sort());
    expect(by[seed.adviser.id]).toMatchObject({ name: seed.adviser.fullName, slot: { startsAt: new Date("2027-02-09T16:30:00Z"), mode: "in_person" } });
    expect(by[seed.panel[0]!.id]!.slot).toBeNull();
    expect(by[seed.panel[1]!.id]!.slot).toMatchObject({ startsAt: new Date("2027-02-10T05:00:00Z"), mode: "online" });
    // INV-28: no meeting link leaves the server.
    expect(JSON.stringify(r)).not.toContain("meet.test");
  });

  it("is null when no date waits", async () => {
    await expect(dateRequest(coord(), seed.milestone.id)).resolves.toBeNull();
  });
});
