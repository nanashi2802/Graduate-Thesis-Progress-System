"use client";
// Source: USWDS date picker, WAI-ARIA APG date picker grid (DESIGN.md §7.4 `date-picker`), BR-09, BR-18, UX-022,
// Task R6.2. Screens: S4 (inline, R6-a A) and the C10 date filters (in `DateField`'s popover, owner, 4 Dec 2026). No earliest day: no day is blocked. A day is a PHT day ("yyyy-mm-dd"), so the
// grid never shifts a day across the UTC+8 line. A day before `earliest` stays focusable, has `aria-disabled` and
// names the BR-09 reason; the server still checks the date. Keyboard: arrows move one day or one week, Home and End go
// to the start and the end of the week, Page Up and Page Down move one month, Enter and Space choose the day.
// Defense calendars (owner, 13 Dec 2026): `marked` highlights days, and can block every other day with a reason.
// Built with Base UI's Button (no new package: Base UI 1.9 has no calendar part).
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Glyph } from "@/components/patterns/glyphs";
import { Button } from "@/components/ui/button";
import { phtDay, type DayKey } from "@/lib/date";
import { cn } from "@/lib/utils";

/** The BR-09 reason, word for word (SITEMAP §9). */
export const DATE_REASON = "At least 7 days after Gate 1b.";

export { phtDay, type DayKey };

const toUtc = (k: DayKey) => {
  const [y = 0, m = 1, d = 1] = k.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const fromUtc = (d: Date): DayKey => d.toISOString().slice(0, 10);

export const addDays = (k: DayKey, n: number): DayKey => {
  const d = toUtc(k);
  d.setUTCDate(d.getUTCDate() + n);
  return fromUtc(d);
};

/** The same day in another month, or the last day of a shorter month. */
export const addMonths = (k: DayKey, n: number): DayKey => {
  const d = toUtc(k);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return fromUtc(d);
};

const weekday = (k: DayKey) => toUtc(k).getUTCDay(); // 0 = Sunday

/** The day a key moves the focus to, or null for any other key. */
export function moveDay(k: DayKey, key: string): DayKey | null {
  switch (key) {
    case "ArrowLeft":
      return addDays(k, -1);
    case "ArrowRight":
      return addDays(k, 1);
    case "ArrowUp":
      return addDays(k, -7);
    case "ArrowDown":
      return addDays(k, 7);
    case "Home":
      return addDays(k, -weekday(k));
    case "End":
      return addDays(k, 6 - weekday(k));
    case "PageUp":
      return addMonths(k, -1);
    case "PageDown":
      return addMonths(k, 1);
    default:
      return null;
  }
}

/** The weeks (Sunday first) that show the month of `k`. */
function monthWeeks(k: DayKey): DayKey[][] {
  const first = `${k.slice(0, 8)}01`;
  const start = addDays(first, -weekday(first));
  const month = k.slice(0, 7);
  const weeks: DayKey[][] = [];
  let day = start;
  do {
    const sunday = day;
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(sunday, i)));
    day = addDays(day, 7);
  } while (day.slice(0, 7) === month);
  return weeks;
}

const MONTH = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "long", year: "numeric" });
const FULL = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" });
const SHORT = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" });
const DAYS = [
  ["Su", "Sunday"],
  ["Mo", "Monday"],
  ["Tu", "Tuesday"],
  ["We", "Wednesday"],
  ["Th", "Thursday"],
  ["Fr", "Friday"],
  ["Sa", "Saturday"],
] as const;

const full = (k: DayKey) => FULL.format(toUtc(k)).replace(",", "");
const short = (k: DayKey) => SHORT.format(toUtc(k)).replace(",", "");

export type DatePickerProps = {
  id: string;
  label: string;
  /** The form field name. The value is sent as "yyyy-mm-dd" (PHT). */
  name?: string;
  /** The first day that is allowed (BR-09: Gate 1b plus the notice period). Without it, every day is allowed. */
  earliest?: Date;
  /** Inside `DateField`'s popover: the label is for screen readers only, and the "Chosen date" line is left out. */
  bare?: boolean;
  /**
   * The highlighted days. `label` names them in the legend and to screen readers. With `othersBlocked`, only these days
   * can be chosen, and the text is the reason for the other days. A day before `earliest` is never marked.
   */
  marked?: { days: readonly DayKey[]; label: string; othersBlocked?: string };
  value: DayKey | null;
  onChange: (day: DayKey) => void;
  /** For tests and /lab. Default: now. */
  today?: Date;
};

const Chevron = ({ dir }: { dir: "left" | "right" }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d={dir === "left" ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6"} />
  </svg>
);

const FREE = "border border-tone-done-fg bg-tone-done-bg font-semibold text-tone-done-fg";

function Key({ className, children }: { className: string; children: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden="true" className={cn("size-4 rounded-stamp", className)} />
      {children}
    </span>
  );
}

export function DatePicker({ id, label, name, earliest, bare, marked, value, onChange, today }: DatePickerProps) {
  // "" is before every day, so no day is blocked without `earliest`.
  const min = earliest ? phtDay(earliest) : "";
  const now = phtDay(today ?? new Date());
  const free = new Set(marked?.days.filter((k) => k >= min));
  const firstFree = marked?.othersBlocked ? [...free].sort()[0] : undefined;
  const [focus, setFocus] = useState<DayKey>(value ?? firstFree ?? (now > min ? now : min));
  // The reason of the last blocked day that the user tried (BR-18).
  const [refused, setRefused] = useState<string | null>(null);
  const moved = useRef(false);
  const grid = useRef<HTMLTableElement>(null);
  const labelId = `${id}-label`;
  const monthId = useId();
  const reasonId = `${id}-reason`;
  const otherId = `${id}-other-reason`;
  const reasonOf = (k: DayKey) => (k < min ? DATE_REASON : marked?.othersBlocked && !free.has(k) ? marked.othersBlocked : null);

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    grid.current?.querySelector<HTMLButtonElement>(`[data-day="${focus}"]`)?.focus();
  }, [focus]);

  const pick = (k: DayKey) => {
    const reason = reasonOf(k);
    setRefused(reason && `${short(k)}: ${reason}`);
    // Also on a blocked day, so the next arrow key starts from the day that the user clicked.
    setFocus(k);
    if (reason) return; // blocked: the reason is read
    onChange(k);
  };
  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const next = moveDay(focus, e.key);
    if (next === null) return;
    e.preventDefault();
    moved.current = true;
    setFocus(next);
  };
  const month = focus.slice(0, 7);

  return (
    <div data-slot="date-picker" role="group" aria-labelledby={labelId} className="flex w-fit flex-col gap-3">
      <span id={labelId} className={bare ? "sr-only" : "text-sm font-medium text-foreground"}>
        {label}
      </span>
      <div className="flex items-center justify-between gap-2">
        <Button type="button" variant="outline" size="icon" className="size-11 lg:size-9" aria-label="Previous month" onClick={() => setFocus(addMonths(focus, -1))}>
          <Chevron dir="left" />
        </Button>
        <h3 id={monthId} aria-live="polite" className="text-sm font-semibold text-foreground">
          {MONTH.format(toUtc(focus))}
        </h3>
        <Button type="button" variant="outline" size="icon" className="size-11 lg:size-9" aria-label="Next month" onClick={() => setFocus(addMonths(focus, 1))}>
          <Chevron dir="right" />
        </Button>
      </div>
      <table ref={grid} role="grid" aria-labelledby={monthId} className="border-collapse">
        <thead>
          <tr>
            {DAYS.map(([abbr, day]) => (
              <th key={day} scope="col" abbr={day} className="size-11 text-center text-[0.8rem] font-medium text-muted-foreground">
                {abbr}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {monthWeeks(focus).map((week) => (
            <tr key={week[0]}>
              {week.map((k) => {
                const early = k < min;
                const blocked = reasonOf(k) !== null;
                const mark = free.has(k);
                const selected = k === value;
                const outside = k.slice(0, 7) !== month;
                return (
                  <td key={k} aria-selected={selected} className="p-0.5 text-center">
                    <button
                      type="button"
                      data-day={k}
                      tabIndex={k === focus ? 0 : -1}
                      aria-label={mark ? `${full(k)}, ${marked!.label.charAt(0).toLowerCase()}${marked!.label.slice(1)}` : full(k)}
                      aria-disabled={blocked || undefined}
                      aria-describedby={early ? reasonId : blocked ? otherId : undefined}
                      aria-current={k === now ? "date" : undefined}
                      onClick={() => pick(k)}
                      onKeyDown={onKey}
                      className={cn(
                        // The text font, not mono: the mono digits hide the strike in their middle bar (3, 4, 5, 6).
                        "size-10 rounded-control text-sm tabular-nums outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring",
                        blocked ? "cursor-not-allowed text-muted-foreground" : "font-medium text-foreground hover:bg-muted",
                        early && "line-through decoration-2",
                        mark && !selected && cn(FREE, "hover:bg-tone-done-bg hover:ring-2 hover:ring-tone-done-line"),
                        outside && !selected && "opacity-60",
                        k === now && !selected && !mark && "border border-border",
                        selected && "bg-primary text-primary-foreground hover:bg-primary",
                      )}
                    >
                      {Number(k.slice(8))}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {marked ? (
        <>
          <div className="flex max-w-80 flex-wrap gap-x-4 gap-y-2 text-[0.8rem] leading-4 text-foreground">
            <Key className={FREE}>
              {marked.label}
            </Key>
            <Key className="bg-primary">
              Chosen day
            </Key>
          </div>
          {marked.othersBlocked ? (
            <span id={otherId} className="sr-only">
              {marked.othersBlocked}
            </span>
          ) : null}
        </>
      ) : null}
      {min ? (
        <p className={cn("flex gap-1 text-[0.8rem] leading-4 font-medium text-muted-foreground", marked ? "max-w-80 items-start" : "items-center")}>
          <Glyph name="lock" size={16} className="shrink-0" />
          <span>
            Days before {short(min)} are blocked. <span id={reasonId}>{DATE_REASON}</span>
          </span>
        </p>
      ) : null}
      {marked?.othersBlocked ? (
        <p role="status" className="min-h-10 max-w-80 text-sm text-foreground">
          {refused}
        </p>
      ) : null}
      <p aria-live="polite" className={cn("text-sm text-foreground", bare && "hidden")}>
        {value ? (
          <>
            Chosen date: <span className="font-medium">{short(value)}</span>
          </>
        ) : (
          <span className="text-muted-foreground">No date chosen.</span>
        )}
      </p>
      {name ? <input type="hidden" name={name} value={value ?? ""} /> : null}
    </div>
  );
}
