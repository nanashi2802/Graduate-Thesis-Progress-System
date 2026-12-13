// P1-E08: slots, bookings, the consultation log and defense availability (FR-SCH-01 to 08, BR-16, INV-28, AD-A-020).
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AccessDeniedError, type Actor, type DataContext } from "@/server/data/access";
import {
  commonDefenseWindows,
  confirmLogEntry,
  decideBooking,
  draftLogEntry,
  listBookings,
  listLogEntries,
  listSlots,
  logBook,
  publishSlots,
  requestBooking,
  setLogTopic,
  saveSlots,
  updateAgenda,
} from "@/server/data/consultations";
import type { Db } from "@/server/data/db";
import { commonFree, expandWeekly, slotProblem } from "@/server/data/schedule-rules";
import * as s from "@/server/data/schema";
import { makeThesisChain, makeUser } from "../../support/fixtures";
import { makeTestDb } from "../../support/test-db";

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  ({ db, close } = await makeTestDb());
});
afterAll(() => close());

const actorOf = (u: { id: string; role: s.UserRole }): Actor => ({ userId: u.id, role: u.role, isActive: true });
const as = (u: { id: string; role: s.UserRole }): DataContext => ({ db, actor: actorOf(u) });

const NOW = new Date("2026-11-22T00:00:00Z");
const at = (days: number, hour = 9) => new Date(NOW.getTime() + days * 86_400_000 + hour * 3_600_000);
const slotIn = (days: number, over: Partial<Parameters<typeof publishSlots>[1]> = {}) => ({
  slotType: "consultation" as const,
  mode: "in_person" as const,
  meetingLink: null,
  startsAt: at(days, 9),
  endsAt: at(days, 10),
  repeatWeeks: 0,
  ...over,
});

describe("slot rules (pure)", () => {
  const base = { mode: "in_person" as const, meetingLink: null, startsAt: at(1), endsAt: at(1, 10), repeatWeeks: 0 };
  it("refuses a bad time, a past start, a long slot and a bad repeat", () => {
    expect(slotProblem({ ...base, endsAt: at(1, 8) }, NOW)).toMatch(/after/);
    expect(slotProblem({ ...base, startsAt: at(-1) , endsAt: at(-1, 10) }, NOW)).toMatch(/future/);
    expect(slotProblem({ ...base, endsAt: at(1, 20) }, NOW)).toMatch(/8 hours/);
    expect(slotProblem({ ...base, repeatWeeks: 99 }, NOW)).toMatch(/Repeat/);
    expect(slotProblem(base, NOW)).toBeNull();
  });
  it("needs a link for Online and none for In person (FR-SCH-01)", () => {
    expect(slotProblem({ ...base, mode: "online" }, NOW)).toMatch(/link/);
    expect(slotProblem({ ...base, mode: "online", meetingLink: "meet.example" }, NOW)).toMatch(/http/);
    expect(slotProblem({ ...base, mode: "online", meetingLink: "https://meet.example.test/a" }, NOW)).toBeNull();
    expect(slotProblem({ ...base, meetingLink: "https://meet.example.test/a" }, NOW)).toMatch(/no meeting link/);
  });
  it("expands a weekly rule into one slot each week", () => {
    const list = expandWeekly(at(1), at(1, 10), 2);
    expect(list.map((i) => i.start.getTime() - at(1).getTime())).toEqual([0, 7 * 86_400_000, 14 * 86_400_000]);
  });
  it("finds the common free periods of all members (FR-SCH-08)", () => {
    const iv = (d: number, h1: number, h2: number) => ({ start: at(d, h1), end: at(d, h2) });
    expect(commonFree([[iv(1, 9, 12)], [iv(1, 10, 14)], [iv(1, 11, 13), iv(2, 9, 10)]])).toEqual([iv(1, 11, 12)]);
    expect(commonFree([[iv(1, 9, 12)], []])).toEqual([]);
    expect(commonFree([[iv(1, 9, 9.25)], [iv(1, 9, 12)]])).toEqual([]);
    expect(commonFree([])).toEqual([]);
  });
});

async function setup() {
  const t = await makeThesisChain(db);
  return t;
}

describe("publishSlots and listSlots (FR-SCH-01, INV-28)", () => {
  it("lets only the Adviser publish consultation slots, and shows an open slot to the own Student", async () => {
    const t = await setup();
    await expect(publishSlots(as(t.student), slotIn(1), NOW)).rejects.toBeInstanceOf(AccessDeniedError);
    const { slotIds } = await publishSlots(as(t.adviser), slotIn(1, { mode: "online", meetingLink: "https://meet.example.test/x", repeatWeeks: 2 }), NOW);
    expect(slotIds).toHaveLength(3);
    const seen = await listSlots(as(t.student), {}, NOW);
    expect(seen).toHaveLength(3);
    // INV-28: no link before a confirmed booking.
    expect(seen.every((x) => x.meetingLink === null)).toBe(true);
    const own = await listSlots(as(t.adviser), {}, NOW);
    expect(own.every((x) => x.meetingLink === "https://meet.example.test/x")).toBe(true);
    const other = await makeThesisChain(db);
    expect(await listSlots(as(other.student), {}, NOW)).toHaveLength(0);
  });

  it("refuses an overlap with an own slot", async () => {
    const t = await setup();
    await publishSlots(as(t.adviser), slotIn(2), NOW);
    await expect(publishSlots(as(t.adviser), slotIn(2, { startsAt: at(2, 9.5), endsAt: at(2, 10.5) }), NOW)).rejects.toThrow(/overlaps/);
  });
});

// "Edit times" of A4 and P3 (owner, 13 Dec 2026): the changes of one day are saved together, or not at all.
describe("saveSlots (FR-SCH-01, FR-SCH-07, NFR-01)", () => {
  const time = (days: number, from: number, to: number) => ({ mode: "in_person" as const, meetingLink: null, startsAt: at(days, from), endsAt: at(days, to) });
  const none = { slotType: "consultation" as const, changed: [], added: [], removed: [], repeatWeeks: 0 };
  const hours = async (u: { id: string }) =>
    (await db.select().from(s.slot).where(eq(s.slot.ownerUserId, u.id))).map((r) => [r.startsAt.getTime(), r.endsAt.getTime()]).sort((a, b) => a[0]! - b[0]!);
  const h = (days: number, from: number, to: number) => [at(days, from).getTime(), at(days, to).getTime()];

  it("changes, adds and removes in one save, and records each one (NFR-03)", async () => {
    const t = await setup();
    const a = (await publishSlots(as(t.adviser), slotIn(2), NOW)).slotIds[0]!;
    const b = (await publishSlots(as(t.adviser), slotIn(2, { startsAt: at(2, 11), endsAt: at(2, 12) }), NOW)).slotIds[0]!;
    await saveSlots(as(t.adviser), { ...none, changed: [{ id: a, ...time(2, 8, 9) }], added: [time(2, 13, 14)], removed: [b] }, NOW);
    expect(await hours(t.adviser)).toEqual([h(2, 8, 9), h(2, 13, 14)]);
    const kinds = (await db.select().from(s.auditRecord).where(eq(s.auditRecord.actorUserId, t.adviser.id))).map((r) => r.action);
    expect(kinds).toEqual(expect.arrayContaining(["slot.change", "slot.withdraw", "slot.publish"]));
  });

  it("repeats only the added times each week", async () => {
    const t = await setup();
    await saveSlots(as(t.adviser), { ...none, added: [time(2, 9, 10)], repeatWeeks: 2 }, NOW);
    expect(await hours(t.adviser)).toEqual([h(2, 9, 10), h(9, 9, 10), h(16, 9, 10)]);
  });

  it("lets a changed time take the place of a removed one, and two times swap", async () => {
    const t = await setup();
    const a = (await publishSlots(as(t.adviser), slotIn(2), NOW)).slotIds[0]!;
    const b = (await publishSlots(as(t.adviser), slotIn(2, { startsAt: at(2, 11), endsAt: at(2, 12) }), NOW)).slotIds[0]!;
    await saveSlots(as(t.adviser), { ...none, changed: [{ id: a, ...time(2, 11, 12) }, { id: b, ...time(2, 9, 10) }] }, NOW);
    await saveSlots(as(t.adviser), { ...none, changed: [{ id: a, ...time(2, 9, 10) }], removed: [b] }, NOW);
    expect(await hours(t.adviser)).toEqual([h(2, 9, 10)]);
  });

  it("names the own time that overlaps, also of the other kind, and saves nothing", async () => {
    const t = await setup();
    const a = (await publishSlots(as(t.adviser), slotIn(2), NOW)).slotIds[0]!;
    await publishSlots(as(t.adviser), slotIn(2, { slotType: "defense", startsAt: at(2, 13), endsAt: at(2, 15) }), NOW);
    await expect(saveSlots(as(t.adviser), { ...none, added: [time(2, 14, 16)], removed: [a] }, NOW)).rejects.toThrow(/overlaps your defense time/);
    await expect(saveSlots(as(t.adviser), { ...none, added: [time(3, 9, 11), time(3, 10, 12)] }, NOW)).rejects.toThrow(/overlaps your consultation time/);
    expect(await hours(t.adviser)).toEqual([h(2, 9, 10), h(2, 13, 15)]);
  });

  it("keeps the slot rules for a changed and an added time", async () => {
    const t = await setup();
    const a = (await publishSlots(as(t.adviser), slotIn(2), NOW)).slotIds[0]!;
    await expect(saveSlots(as(t.adviser), { ...none, changed: [{ id: a, ...time(2, 9, 8) }] }, NOW)).rejects.toThrow(/after the start/);
    await expect(saveSlots(as(t.adviser), { ...none, added: [time(-1, 9, 10)] }, NOW)).rejects.toThrow(/future/);
    await expect(saveSlots(as(t.adviser), { ...none, added: [{ ...time(2, 13, 14), mode: "online" as const }] }, NOW)).rejects.toThrow(/link/);
    expect(await hours(t.adviser)).toEqual([h(2, 9, 10)]);
  });

  it("refuses a requested time, and undoes the other changes of the save (BR-18)", async () => {
    const t = await setup();
    const a = (await publishSlots(as(t.adviser), slotIn(2), NOW)).slotIds[0]!;
    await requestBooking(as(t.student), { slotId: a }, NOW);
    for (const bad of [{ changed: [{ id: a, ...time(2, 14, 15) }] }, { removed: [a] }]) {
      await expect(saveSlots(as(t.adviser), { ...none, added: [time(2, 16, 17)], ...bad }, NOW)).rejects.toThrow(/nobody requested/);
    }
    expect(await hours(t.adviser)).toEqual([h(2, 9, 10)]);
  });

  it("gives a clear reason for a time with a declined request", async () => {
    const t = await setup();
    const a = (await publishSlots(as(t.adviser), slotIn(2), NOW)).slotIds[0]!;
    const { bookingId } = await requestBooking(as(t.student), { slotId: a }, NOW);
    await decideBooking(as(t.adviser), bookingId, "decline");
    await expect(saveSlots(as(t.adviser), { ...none, removed: [a] }, NOW)).rejects.toThrow(/declined request/);
    await expect(saveSlots(as(t.adviser), { ...none, changed: [{ id: a, ...time(2, 14, 15) }] }, NOW)).rejects.toThrow(/declined request/);
  });

  it("refuses the slot of another person, a Student, and consultation times from a Panel Member (NFR-01)", async () => {
    const t = await setup();
    const other = await setup();
    const a = (await publishSlots(as(t.adviser), slotIn(2), NOW)).slotIds[0]!;
    await expect(saveSlots(as(other.adviser), { ...none, removed: [a] }, NOW)).rejects.toThrow(/your own/);
    await expect(saveSlots(as(other.adviser), { ...none, changed: [{ id: a, ...time(2, 14, 15) }] }, NOW)).rejects.toThrow(/your own/);
    await expect(saveSlots(as(t.student), { ...none, removed: [a] }, NOW)).rejects.toThrow(AccessDeniedError);
    const panel = await makeUser(db, "panel_member");
    await expect(saveSlots(as(panel), { ...none, added: [time(2, 9, 10)] }, NOW)).rejects.toThrow(AccessDeniedError);
    await saveSlots(as(panel), { ...none, slotType: "defense", added: [time(2, 9, 10)] }, NOW);
    expect(await hours(t.adviser)).toEqual([h(2, 9, 10)]);
  });
});

describe("listSlots names the Student for the slot owner (R6.9, UX-039, NFR-01)", () => {
  it("gives the owner the Student of a requested or confirmed slot, and nobody else sees a name", async () => {
    const t = await makeThesisChain(db);
    const { slotIds } = await publishSlots(as(t.adviser), slotIn(2, { repeatWeeks: 2 }), NOW);
    const [requested, confirmed, open] = slotIds as [string, string, string];
    await requestBooking(as(t.student), { slotId: requested }, NOW);
    const { bookingId } = await requestBooking(as(t.student), { slotId: confirmed }, NOW);
    await decideBooking(as(t.adviser), bookingId, "confirm");
    const [student] = await db.select().from(s.appUser).where(eq(s.appUser.id, t.student.id));
    const own = Object.fromEntries((await listSlots(as(t.adviser), {}, NOW)).map((x) => [x.id, x.studentName]));
    expect(own[requested]).toBe(student!.fullName);
    expect(own[confirmed]).toBe(student!.fullName);
    expect(own[open]).toBeNull();
    // A declined booking names nobody.
    const [later] = (await publishSlots(as(t.adviser), slotIn(30), NOW)).slotIds;
    const declined = await requestBooking(as(t.student), { slotId: later! }, NOW);
    await decideBooking(as(t.adviser), declined.bookingId, "decline");
    expect((await listSlots(as(t.adviser), {}, NOW)).find((x) => x.id === later)!.studentName).toBeNull();
    // The Student's own list has no names (the Student knows their own booking).
    for (const x of await listSlots(as(t.student), {}, NOW)) expect(x.studentName).toBeNull();
  });
});

describe("bookings (FR-SCH-02 to 04, INV-28)", () => {
  it("runs request, decline, request again, confirm, and gives the link to the booked Student only", async () => {
    const t = await setup();
    const { slotIds } = await publishSlots(as(t.adviser), slotIn(2, { mode: "online", meetingLink: "https://meet.example.test/y" }), NOW);
    const slotId = slotIds[0]!;
    const { bookingId } = await requestBooking(as(t.student), { slotId, agenda: "  Chapter 3  " }, NOW);
    const [pending] = await db.select().from(s.slot).where(eq(s.slot.id, slotId));
    expect(pending!.status).toBe("pending");
    // A second Student cannot take it. A slot of another Adviser is not theirs.
    const rival = await makeThesisChain(db);
    await expect(requestBooking(as(rival.student), { slotId }, NOW)).rejects.toThrow(/not one of your Adviser/);
    await expect(decideBooking(as(t.student), bookingId, "confirm")).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(decideBooking(as(rival.adviser), bookingId, "confirm")).rejects.toBeInstanceOf(AccessDeniedError);
    await decideBooking(as(t.adviser), bookingId, "decline");
    expect((await db.select().from(s.slot).where(eq(s.slot.id, slotId)))[0]!.status).toBe("available");
    await expect(decideBooking(as(t.adviser), bookingId, "confirm")).rejects.toThrow(/decision already/);

    const again = await requestBooking(as(t.student), { slotId }, NOW);
    expect((await listSlots(as(t.student), {}, NOW))[0]!.meetingLink).toBeNull();
    await decideBooking(as(t.adviser), again.bookingId, "confirm");
    expect((await listSlots(as(t.student), {}, NOW))[0]!.meetingLink).toBe("https://meet.example.test/y");
    expect((await listBookings(as(t.student)))[0]!.slot.meetingLink).toBe("https://meet.example.test/y");
    expect((await listBookings(as(t.adviser)))).toHaveLength(2);
    expect(await listBookings(as(rival.adviser))).toHaveLength(0);
    // A confirmed slot is no longer open for another Student.
    expect(await listSlots(as(rival.student), {}, NOW)).toHaveLength(0);
  });

  it("refuses a started slot, a slot already requested, and a thread of another thesis", async () => {
    const t = await setup();
    const { slotIds } = await publishSlots(as(t.adviser), slotIn(2), NOW);
    await db.update(s.slot).set({ startsAt: at(-1), endsAt: at(-1, 10) }).where(eq(s.slot.id, slotIds[0]!));
    await expect(requestBooking(as(t.student), { slotId: slotIds[0]! }, NOW)).rejects.toThrow(/started/);
    const [ok] = (await publishSlots(as(t.adviser), slotIn(4), NOW)).slotIds;
    const other = await makeThesisChain(db);
    const [foreign] = await db
      .insert(s.critiqueThread)
      .values({ commitId: other.commit.id, authorUserId: other.adviser.id, authorRole: "adviser", context: "iteration", body: "x" })
      .returning();
    await expect(requestBooking(as(t.student), { slotId: ok!, threadIds: [foreign!.id] }, NOW)).rejects.toThrow(/not on your manuscript/);
    await requestBooking(as(t.student), { slotId: ok! }, NOW);
    await expect(requestBooking(as(t.student), { slotId: ok! }, NOW)).rejects.toThrow(/Another Student/);
  });

  it("lets the Student edit the agenda and linked threads until the slot starts (FR-SCH-04)", async () => {
    const t = await setup();
    const [slotId] = (await publishSlots(as(t.adviser), slotIn(2), NOW)).slotIds;
    const { bookingId } = await requestBooking(as(t.student), { slotId: slotId! }, NOW);
    const [thread] = await db
      .insert(s.critiqueThread)
      .values({ commitId: t.commit.id, authorUserId: t.adviser.id, authorRole: "adviser", context: "iteration", body: "x" })
      .returning();
    await updateAgenda(as(t.student), bookingId, { agenda: "Methods", threadIds: [thread!.id] }, NOW);
    const [view] = await listBookings(as(t.adviser));
    expect(view!.booking.agenda).toBe("Methods");
    expect(view!.threadIds).toEqual([thread!.id]);
    await expect(updateAgenda(as(t.student), bookingId, { agenda: "x", threadIds: [] }, at(2, 9.5))).rejects.toThrow(/started/);
    const other = await makeThesisChain(db);
    await expect(updateAgenda(as(other.student), bookingId, { agenda: "x", threadIds: [] }, NOW)).rejects.toBeInstanceOf(AccessDeniedError);
  });
});

describe("consultation log (FR-SCH-05, FR-SCH-06, BR-16)", () => {
  async function held() {
    const t = await setup();
    const [slotId] = (await publishSlots(as(t.adviser), slotIn(2), NOW)).slotIds;
    const { bookingId } = await requestBooking(as(t.student), { slotId: slotId! }, NOW);
    await decideBooking(as(t.adviser), bookingId, "confirm");
    return { ...t, bookingId, afterSlot: at(3) };
  }

  it("drafts after the slot, takes the topic from the Student and the confirmation from the Adviser", async () => {
    const t = await held();
    await expect(draftLogEntry(as(t.adviser), t.bookingId, {}, NOW)).rejects.toThrow(/not started/);
    await expect(draftLogEntry(as(t.student), t.bookingId, {}, t.afterSlot)).rejects.toBeInstanceOf(AccessDeniedError);
    const { entryId } = await draftLogEntry(as(t.adviser), t.bookingId, {}, t.afterSlot);
    await expect(draftLogEntry(as(t.adviser), t.bookingId, {}, t.afterSlot)).rejects.toThrow(/already/);
    await expect(confirmLogEntry(as(t.adviser), entryId, "Add a chapter.")).rejects.toThrow(/topic/);
    await expect(setLogTopic(as(t.adviser), entryId, "x")).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(setLogTopic(as(t.student), entryId, "  ")).rejects.toThrow(/topic/);
    await setLogTopic(as(t.student), entryId, "Methods");
    await expect(confirmLogEntry(as(t.student), entryId, null)).rejects.toBeInstanceOf(AccessDeniedError);
    await confirmLogEntry(as(t.adviser), entryId, " Add a chapter. ");
    const rows = await listLogEntries(as(t.student), t.milestone.id);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ topic: "Methods", recommendations: "Add a chapter.", placeOrPlatform: "In person" });
    expect(rows[0]!.confirmedAt).not.toBeNull();
    // A confirmed entry does not change.
    await expect(setLogTopic(as(t.student), entryId, "Other")).rejects.toThrow(/cannot change/);
    await expect(confirmLogEntry(as(t.adviser), entryId, null)).rejects.toThrow(/already/);
  });

  it("sets no minimum count: an empty log is fine (BR-16)", async () => {
    const t = await setup();
    expect(await listLogEntries(as(t.coordinator), t.milestone.id)).toEqual([]);
  });

  it("keeps the log from a Panel Member and a stranger", async () => {
    const t = await setup();
    const member = await makeUser(db, "panel_member");
    await expect(listLogEntries(as(member), t.milestone.id)).rejects.toBeInstanceOf(AccessDeniedError);
    const stranger = await makeUser(db, "student");
    await expect(listLogEntries(as(stranger), t.milestone.id)).rejects.toBeInstanceOf(AccessDeniedError);
  });
});

// R7b D-8 (UX-P-07b, FR-SCH-05, FR-SCH-06): the A3 log read gives the phase (milestone) of the entries, the Student
// name and the TDW 03 state in one read for each milestone. Read only, with the access check of `listLogEntries`.
describe("logBook (R7b D-8)", () => {
  it("gives the phase, the Student name, the entries and the TDW 03 state of the milestone", async () => {
    const t = await setup();
    const [slotId] = (await publishSlots(as(t.adviser), slotIn(2), NOW)).slotIds;
    const { bookingId } = await requestBooking(as(t.student), { slotId: slotId! }, NOW);
    await decideBooking(as(t.adviser), bookingId, "confirm");
    await draftLogEntry(as(t.adviser), bookingId, {}, at(3));
    const [student] = await db.select().from(s.appUser).where(eq(s.appUser.id, t.student.id));
    const before = await logBook(as(t.adviser), t.milestone.id);
    expect(before).toMatchObject({ milestoneId: t.milestone.id, thesisId: t.thesis.id, milestoneCode: "proposal", studentName: student!.fullName });
    expect(before.entries).toHaveLength(1);
    expect(before.tdw03).toMatchObject({ state: "not_started", requiredItemId: expect.any(String) });
    await db.insert(s.documentRecord).values({ milestoneInstanceId: t.milestone.id, templateRequiredItemId: before.tdw03!.requiredItemId, formCode: "TDW_03", state: "locked_as_submitted" });
    expect((await logBook(as(t.adviser), t.milestone.id)).tdw03!.state).toBe("locked_as_submitted");
  });

  it("refuses a Panel Member and another thesis's Adviser before any read (NFR-01)", async () => {
    const t = await setup();
    const other = await setup();
    const member = await makeUser(db, "panel_member");
    await expect(logBook(as(member), t.milestone.id)).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(logBook(as(other.adviser), t.milestone.id)).rejects.toBeInstanceOf(AccessDeniedError);
  });
});

describe("defense availability (FR-SCH-07, FR-SCH-08)", () => {
  it("lets the Adviser and a Panel Member publish, and finds the common free time", async () => {
    const t = await setup();
    const m1 = await makeUser(db, "panel_member");
    const m2 = await makeUser(db, "panel_member");
    const [com] = await db.insert(s.committee).values({ thesisInstanceId: t.thesis.id, kind: "evaluation_committee" }).returning();
    await db.insert(s.committeeMember).values([
      { committeeId: com!.id, memberUserId: m1.id, status: "accepted" },
      { committeeId: com!.id, memberUserId: m2.id, status: "accepted" },
    ]);
    const win = (a: number, b: number) => ({ slotType: "defense" as const, mode: "in_person" as const, meetingLink: null, startsAt: at(10, a), endsAt: at(10, b), repeatWeeks: 0 });
    await expect(publishSlots(as(t.student), win(9, 12), NOW)).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(publishSlots(as(t.coordinator), win(9, 12), NOW)).rejects.toBeInstanceOf(AccessDeniedError);
    await publishSlots(as(t.adviser), win(9, 12), NOW);
    await publishSlots(as(m1), win(10, 14), NOW);
    expect(await commonDefenseWindows(as(t.student), t.thesis.id, NOW)).toEqual([]);
    await publishSlots(as(m2), win(11, 13), NOW);
    expect(await commonDefenseWindows(as(t.student), t.thesis.id, NOW)).toEqual([{ start: at(10, 11), end: at(10, 12) }]);
    const stranger = await makeUser(db, "student");
    await expect(commonDefenseWindows(as(stranger), t.thesis.id, NOW)).rejects.toBeInstanceOf(AccessDeniedError);
    // At the Final only the Final Panel is required, not the Adviser or the Evaluation Committee (FR-DEF-06).
    const [preTpl] = await db.select().from(s.milestoneTemplate).where(eq(s.milestoneTemplate.code, "final"));
    const [v] = await db.select().from(s.templateVersion).where(eq(s.templateVersion.milestoneTemplateId, preTpl!.id));
    await db.insert(s.milestoneInstance).values({ thesisInstanceId: t.thesis.id, templateVersionId: v!.id, milestoneCode: "final", openedAt: new Date(Date.now() + 86_400_000) }); // Newer than the Proposal milestone, whatever the clock says.
    const chair = await makeUser(db, "panel_member");
    const [fp] = await db.insert(s.committee).values({ thesisInstanceId: t.thesis.id, kind: "final_panel" }).returning();
    await db.insert(s.committeeMember).values({ committeeId: fp!.id, memberUserId: chair.id, designation: "panel_chair", status: "accepted" });
    expect(await commonDefenseWindows(as(t.student), t.thesis.id, NOW)).toEqual([]);
    await publishSlots(as(chair), win(9, 10), NOW);
    expect(await commonDefenseWindows(as(t.student), t.thesis.id, NOW)).toEqual([{ start: at(10, 9), end: at(10, 10) }]);
    // A Student never sees a defense slot in the consultation list.
    expect(await listSlots(as(t.student), { slotType: "defense" }, NOW)).toEqual([]);
  });
});

describe("events of consultations (F1, F2)", () => {
  const who = async (code: string, targetId: string) =>
    (await db.select().from(s.notification)).filter((n) => n.eventCode === code && n.targetId === targetId).map((n) => n.recipientUserId);
  it("tells the Adviser of a request and the Student of the answer", async () => {
    const t = await makeThesisChain(db);
    const { slotIds } = await publishSlots(as(t.adviser), slotIn(3), NOW);
    const { bookingId } = await requestBooking(as(t.student), { slotId: slotIds[0]! }, NOW);
    expect(await who("F1", bookingId)).toEqual([t.adviser.id]);
    await decideBooking(as(t.adviser), bookingId, "confirm");
    expect(await who("F2", bookingId)).toEqual([t.student.id]);
  });
});
