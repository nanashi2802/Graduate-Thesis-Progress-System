// The day panel and the "Edit times" sheet of A4 and P3 (owner, 13 Dec 2026; FR-SCH-01, FR-SCH-07, NFR-11).
import { describe, expect, it } from "vitest";
import { changesOf, freeSpan, shownTimes, toDraft } from "@/app/_components/availability/draft";
import type { A4Slot } from "@/app/_components/availability";

const at = (day: number, h: number) => new Date(Date.UTC(2027, 0, day, h - 8));
const slot = (id: string, h: number, over: Partial<A4Slot> = {}): A4Slot => ({ id, kind: "consultation", startsAt: at(19, h), endsAt: at(19, h + 1), mode: "in_person", meetingLink: null, status: "available", student: null, ...over });
const DAY = "2027-01-19";
const EARLIER = at(6, 8);

describe("shownTimes", () => {
  it("shows three times at most, and a booked time before an open one", () => {
    const list = [slot("a", 8), slot("b", 9), slot("c", 10), slot("d", 11), slot("e", 15, { status: "confirmed", student: "Ana Santos" })];
    expect(shownTimes(list).map((s) => s.id)).toEqual(["a", "b", "e"]);
  });
});

describe("freeSpan", () => {
  const span = (from: string, to: string) => ({ from, to });
  it("fills in 09:00 to 12:00 on an empty day", () => {
    expect(freeSpan(DAY, [], [], EARLIER)).toEqual(span("09:00", "12:00"));
  });
  it("gives the next free hour after the last time, past a time of the other kind", () => {
    expect(freeSpan(DAY, [span("09:00", "10:00")], [], EARLIER)).toEqual(span("10:00", "11:00"));
    expect(freeSpan(DAY, [span("16:00", "16:30")], [span("16:30", "18:00")], EARLIER)).toEqual(span("18:00", "19:00"));
  });
  it("goes back to the first free hour when the evening is full", () => {
    expect(freeSpan(DAY, [span("10:00", "21:00")], [], EARLIER)).toEqual(span("08:00", "09:00"));
  });
  it("gives no past time of today, and no time on a full day", () => {
    expect(freeSpan(DAY, [], [], at(19, 13))).toEqual(span("13:30", "14:30"));
    expect(freeSpan(DAY, [span("08:00", "21:00")], [], EARLIER)).toEqual(span("", ""));
  });
});

describe("changesOf", () => {
  const before = [toDraft(slot("a", 8)), toDraft(slot("b", 10))];
  it("is null when nothing changed", () => {
    expect(changesOf(DAY, before, before, 0)).toBeNull();
  });
  it("sends only the changed, added and removed times", () => {
    const added = { key: "n", id: null, from: "13:00", to: "14:00", mode: "online" as const, link: "https://meet.example.test/a" };
    const out = changesOf(DAY, before, [{ ...before[0]!, to: "09:30" }, added], 2);
    expect(out).toEqual({
      day: DAY,
      changed: [{ id: "a", from: "08:00", to: "09:30", mode: "in_person", link: "" }],
      added: [{ from: "13:00", to: "14:00", mode: "online", link: "https://meet.example.test/a" }],
      removed: ["b"],
      repeatWeeks: 2,
    });
  });
  it("sends no repeat without an added time", () => {
    expect(changesOf(DAY, before, [before[0]!], 3)?.repeatWeeks).toBe(0);
  });
});
