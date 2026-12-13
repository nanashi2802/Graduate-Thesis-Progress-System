"use client";
// The S4 defense date (FR-DEF-01, FR-SCH-08, BR-09; owner, 13 Dec 2026, D-37): a calendar of the days when every required
// member is free, and the common times of the chosen day. Only those days can be chosen. The server checks the date
// again (`proposeDefenseDate`). The form field `date` keeps the "yyyy-mm-dd" value that `proposeDateAction` reads.
import { useId, useState } from "react";
import { DatePicker, type DayKey } from "@/components/patterns/date-picker";
import { formatPhtDate } from "@/lib/date";

export type FreeDay = { day: DayKey; times: string[] };

export function DefenseDateField({ earliest, freeDays }: { earliest: Date; freeDays: FreeDay[] }) {
  const id = useId();
  const [value, setValue] = useState<DayKey | null>(null);
  const chosen = freeDays.find((d) => d.day === value);
  return (
    <div className="flex flex-wrap items-start gap-6">
      <div className="rounded-card border border-border bg-card p-2 sm:p-4">
        <DatePicker
          id={id}
          label="Defense date"
          name="date"
          bare
          earliest={earliest}
          marked={{ days: freeDays.map((d) => d.day), label: "Every member is free", othersBlocked: "Not every member is free on this day." }}
          value={chosen?.day ?? null} // a day that is no longer free after a refresh is not sent
          onChange={setValue}
        />
      </div>
      <div aria-live="polite" className="flex min-w-64 flex-1 flex-col gap-4 rounded-card border border-border bg-card p-4 text-sm">
        {chosen ? (
          <>
            <p className="flex flex-col gap-1">
              <span className="text-muted-foreground">Chosen date</span>
              <span className="text-lg font-semibold text-foreground">{formatPhtDate(new Date(`${chosen.day}T00:00:00+08:00`))}</span>
            </p>
            <div className="flex flex-col gap-1 text-foreground">
              <p className="font-medium">Every member is free (PHT)</p>
              <ul>
                {chosen.times.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
            <p className="text-muted-foreground">The Coordinator confirms the start time and the room.</p>
          </>
        ) : (
          <p className="text-muted-foreground">No date chosen. Choose a highlighted day.</p>
        )}
      </div>
    </div>
  );
}
