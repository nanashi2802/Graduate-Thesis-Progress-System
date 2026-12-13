"use client";
// The viewer's own times on one calendar (A4 and P3, FR-SCH-01, FR-SCH-03, FR-SCH-07; owner, 13 Dec 2026). Each PHT day
// with a time is highlighted. The chosen day shows three times at most and one button, "Edit times" or "Add a time",
// the one maroon action of the screen (G1). The Adviser switches between Consultation and Defense.
import { useId, useState } from "react";
import { DatePicker } from "@/components/patterns/date-picker";
import { StatusPill } from "@/components/patterns/status";
import { formatPhtDate, formatPhtTime, formatPhtTimes, phtDay, type DayKey } from "@/lib/date";
import { groupByDay } from "@/lib/day-groups";
import { cn } from "@/lib/utils";
import { shownTimes } from "./draft";
import { EditTimes } from "./edit-times";
import type { A4Slot, SaveTimes, SlotKind } from "./index";

const KIND_LABEL = { consultation: "Consultation", defense: "Defense" } as const;
const LINK = "text-link underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring";

export type AvailabilityCalendarProps = {
  /** The viewer's own slots, of every kind. */
  slots: A4Slot[];
  /** The kinds of the viewer. With two kinds, a switch shows. The first one is open at first. */
  kinds: readonly SlotKind[];
  onSave: SaveTimes;
  /** For tests and /lab. Default: now. */
  today?: Date;
  /** For tests and /lab. Default: the day of the next slot, else today. */
  initialDay?: DayKey;
};

export function AvailabilityCalendar({ slots, kinds, onSave, today, initialDay }: AvailabilityCalendarProps) {
  const id = useId();
  const now = today ?? new Date();
  const nowDay = phtDay(now);
  const [kind, setKind] = useState<SlotKind>(kinds[0]!);
  const days = groupByDay(slots.filter((s) => s.kind === kind));
  const [day, setDay] = useState<DayKey>(initialDay ?? days.find((d) => d.day >= nowDay)?.day ?? nowDay);
  const list = days.find((d) => d.day === day)?.items ?? [];
  const shown = shownTimes(list);
  const title = formatPhtDate(new Date(`${day}T00:00:00+08:00`));
  const end = list.reduce<Date | null>((m, s) => (m && m > s.endsAt ? m : s.endsAt), null);
  return (
    <div className="flex flex-col gap-4">
      {kinds.length > 1 ? (
        <div role="group" aria-label="Kind of time" className="flex w-fit gap-1 rounded-card bg-muted p-1">
          {kinds.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
              className={cn(
                "h-11 rounded-control px-4 text-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring lg:h-9",
                kind === k ? "bg-card font-semibold text-foreground" : "font-medium text-muted-foreground hover:text-foreground",
              )}
            >
              {KIND_LABEL[k]}
            </button>
          ))}
        </div>
      ) : null}
      <div className="flex flex-wrap items-start gap-6">
        <div className="rounded-card border border-border bg-card p-2 sm:p-4">
          <DatePicker id={id} label={`${KIND_LABEL[kind]} times`} bare marked={{ days: days.map((d) => d.day), label: "You are available" }} value={day} onChange={setDay} today={today} />
        </div>
        <section aria-label="Times of the chosen day" className="flex min-w-72 flex-1 flex-col gap-4 rounded-card border border-border bg-card p-4">
          <div aria-live="polite" className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h3 className="text-lg font-semibold text-foreground">{title}</h3>
              <p className="text-sm text-muted-foreground">
                {end === null ? "No times on this day." : `${list.length} ${list.length === 1 ? "time" : "times"}, from ${formatPhtTime(list[0]!.startsAt)} to ${formatPhtTime(end)}`}
              </p>
            </div>
            {shown.length > 0 ? (
              <ul aria-label={`${KIND_LABEL[kind]} times, ${title}`} className="flex flex-col gap-2 text-sm">
                {shown.map((s) => (
                  <li key={s.id} data-slot="time-row" className="flex min-h-6 flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="w-28 font-medium text-foreground tabular-nums">{formatPhtTimes(s.startsAt, s.endsAt)}</span>
                    <span className="text-muted-foreground">
                      {s.mode === "online" ? "Online" : "In person"}
                      {s.meetingLink ? (
                        <>
                          {" · "}
                          <a className={LINK} href={s.meetingLink}>
                            Meeting link
                          </a>
                        </>
                      ) : null}
                    </span>
                    {s.status === "available" ? null : (
                      <span className="flex items-center gap-2 text-foreground">
                        <StatusPill tone={s.status === "confirmed" ? "done" : "pending"} label={s.status === "confirmed" ? "Confirmed" : "Requested"} />
                        {s.student}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            ) : null}
            {list.length > shown.length ? <p className="text-sm text-muted-foreground">+ {list.length - shown.length} more</p> : null}
          </div>
          {day >= nowDay ? (
            <div>
              <EditTimes key={`${kind}-${day}`} day={day} title={title} kind={kind} slots={list} others={slots.filter((s) => s.kind !== kind && phtDay(s.startsAt) === day)} onSave={onSave} today={today} />
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
