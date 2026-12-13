// The rules of the day panel and the "Edit times" sheet (A4, P3; owner, 13 Dec 2026). Pure, no React.
import { formatPhtTime, phtDay, type DayKey } from "@/lib/date";
import type { A4Slot } from "./index";

/** One line of the sheet. `id` is null for a new time. The times are "hh:mm" PHT. */
export type DraftTime = { key: string; id: string | null; from: string; to: string; mode: "in_person" | "online"; link: string };
export type DayChanges = {
  day: DayKey;
  changed: { id: string; from: string; to: string; mode: string; link: string }[];
  added: { from: string; to: string; mode: string; link: string }[];
  removed: string[];
  repeatWeeks: number;
};

export const SHOWN_TIMES = 3;

/** The times that the panel shows, oldest first. A requested or confirmed time has a place before an open one. */
export function shownTimes(slots: readonly A4Slot[]): A4Slot[] {
  const booked = slots.filter((s) => s.status !== "available");
  const open = slots.filter((s) => s.status === "available");
  return [...booked, ...open].slice(0, SHOWN_TIMES).sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
}

export const toDraft = (s: A4Slot): DraftTime => ({ key: s.id, id: s.id, from: formatPhtTime(s.startsAt), to: formatPhtTime(s.endsAt), mode: s.mode, link: s.meetingLink ?? "" });

type Span = { from: string; to: string };
const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const clock = (n: number) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;

/**
 * The time that "Add a time" fills in: 09:00 to 12:00 on an empty day, else the next free hour after the last time, else
 * the first free hour of the day. Never a past time of today. Empty when the day (08:00 to 21:00) is full.
 */
export function freeSpan(day: DayKey, rows: readonly Span[], others: readonly Span[], now: Date): Span {
  const busy = [...rows, ...others].filter((b) => b.from && b.to);
  const past = day === phtDay(now) ? formatPhtTime(now) : "";
  const fits = (from: string, to: string) => from > past && !busy.some((b) => from < b.to && b.from < to);
  if (rows.length === 0 && fits("09:00", "12:00")) return { from: "09:00", to: "12:00" };
  const last = rows.map((r) => r.to).sort().at(-1) ?? "";
  const starts = Array.from({ length: 25 }, (_, i) => clock(480 + i * 30));
  const from = [...starts.filter((s) => s >= last), ...starts].find((s) => fits(s, clock(minutes(s) + 60)));
  return from ? { from, to: clock(minutes(from) + 60) } : { from: "", to: "" };
}

/** Only what the user changed, so a time that another tab added stays. Null when nothing changed. */
export function changesOf(day: DayKey, before: readonly DraftTime[], after: readonly DraftTime[], repeatWeeks: number): DayChanges | null {
  const time = ({ from, to, mode, link }: DraftTime) => ({ from, to, mode, link });
  const changed = after.flatMap((a) => {
    const b = before.find((x) => x.id === a.id);
    return a.id && b && JSON.stringify(time(a)) !== JSON.stringify(time(b)) ? [{ id: a.id, ...time(a) }] : [];
  });
  const added = after.filter((a) => a.id === null).map(time);
  const removed = before.flatMap((b) => (b.id && !after.some((a) => a.id === b.id) ? [b.id] : []));
  return changed.length + added.length + removed.length === 0 ? null : { day, changed, added, removed, repeatWeeks: added.length > 0 ? repeatWeeks : 0 };
}
