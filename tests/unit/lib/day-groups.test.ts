// FR-SCH-08, NFR-11: periods grouped by Philippine day, for the defense calendars.
import { describe, expect, it } from "vitest";
import { groupByDay } from "@/lib/day-groups";

const p = (iso: string) => ({ startsAt: new Date(iso) });

describe("groupByDay", () => {
  it("uses the PHT day of the start, not the UTC day", () => {
    // 18 Jan 23:00 UTC is 19 Jan 07:00 PHT.
    expect(groupByDay([p("2027-01-18T23:00:00Z")]).map((g) => g.day)).toEqual(["2027-01-19"]);
  });

  it("sorts the days and the periods of a day, and joins 2 periods of one day", () => {
    const out = groupByDay([p("2027-01-22T05:00:00Z"), p("2027-01-19T06:00:00Z"), p("2027-01-19T01:00:00Z")]);
    expect(out.map((g) => [g.day, g.items.length])).toEqual([["2027-01-19", 2], ["2027-01-22", 1]]);
    expect(out[0]!.items[0]!.startsAt.toISOString()).toBe("2027-01-19T01:00:00.000Z");
  });

  it("gives no day for no period", () => {
    expect(groupByDay([])).toEqual([]);
  });
});
