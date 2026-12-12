import { describe, expect, it } from "vitest";
import { pickStand, STANDS } from "@/app/_components/landing/novie-stands";

// The grounds of the nine stands at 1440 x 900, and the page height (FR-ACC-01, DESIGN.md §5.7).
const GROUNDS = [421, 624, 908, 1578, 1807, 2477, 2899, 3426, 3726];
const view = (top: number, down: boolean) => ({ top, height: 900, pageHeight: 4016, down });

function scroll(from: number, to: number, step: number, start: number): number[] {
  const seen = [start];
  for (let top = from; step > 0 ? top <= to : top >= to; top += step) {
    const next = pickStand(seen.at(-1)!, GROUNDS, view(top, step > 0));
    if (next !== seen.at(-1)) seen.push(next);
  }
  return seen;
}

describe("Novie's stand for a scroll position", () => {
  it("has one ground for each stand", () => expect(GROUNDS).toHaveLength(STANDS.length));

  it("goes to each stand in order, down and up", () => {
    expect(scroll(0, 3116, 4, 0)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(scroll(3112, 0, -4, 8)).toEqual([8, 7, 6, 5, 4, 3, 2, 1, 0]);
  });

  it("stays on a stand when the scroll goes a little back", () => {
    const top = 1807 - 0.72 * 900;
    expect(pickStand(3, GROUNDS, view(top, true))).toBe(4);
    expect(pickStand(4, GROUNDS, view(top - 10, false))).toBe(4);
  });

  it("goes straight to the end and to the top", () => {
    expect(pickStand(0, GROUNDS, view(3116, true))).toBe(8);
    expect(pickStand(8, GROUNDS, view(0, false))).toBe(0);
  });
});
