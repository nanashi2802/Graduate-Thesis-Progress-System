// Periods grouped by Philippine day, for the defense calendars (S4, A4, P3) and the server check (FR-SCH-08, NFR-11).
// A period belongs to the PHT day of its start.
import { phtDay, type DayKey } from "./date";

/** The oldest day first. In a day, the oldest period first. */
export function groupByDay<T extends { startsAt: Date }>(items: readonly T[]): { day: DayKey; items: T[] }[] {
  const days = new Map<DayKey, T[]>();
  for (const item of [...items].sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())) {
    const day = phtDay(item.startsAt);
    days.set(day, [...(days.get(day) ?? []), item]);
  }
  return [...days].map(([day, list]) => ({ day, items: list }));
}
