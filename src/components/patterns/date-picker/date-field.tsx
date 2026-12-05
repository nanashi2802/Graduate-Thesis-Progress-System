"use client";
// A date field with an optional calendar (owner, 4 Dec 2026, C10 filters). The user types "yyyy-mm-dd", or opens the
// month grid (`DatePicker`, bare) from the calendar button in the field. A pick fills the field, closes the popover and
// returns the focus to the button (Base UI Popover). The value is a PHT day (NFR-11). Built on Base UI Popover: no new
// package. Every day is allowed: the field filters records, it does not book a date (no BR-09 here).
import { Popover } from "@base-ui/react/popover";
import { useRef, useState } from "react";
import { control } from "@/components/patterns/form-field";
import { Glyph } from "@/components/patterns/glyphs";
import { cn } from "@/lib/utils";
import { DatePicker, type DayKey } from "./index";

export const DAY_FORMAT = /^\d{4}-\d{2}-\d{2}$/;

export type DateFieldProps = {
  id: string;
  label: string;
  /** The form field name. The value is sent as "yyyy-mm-dd". */
  name: string;
  defaultValue?: DayKey | null;
  /** For tests and /lab: open the calendar at the first render. */
  defaultOpen?: boolean;
  /** For tests and /lab. Default: now. */
  today?: Date;
};

export function DateField({ id, label, name, defaultValue, defaultOpen = false, today }: DateFieldProps) {
  const [value, setValue] = useState(defaultValue ?? "");
  const [open, setOpen] = useState(defaultOpen);
  const popup = useRef<HTMLDivElement>(null);
  const day = DAY_FORMAT.test(value) ? value : null;
  const formatId = `${id}-format`;
  return (
    <div data-slot="date-field" className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          value={value}
          onChange={(e) => setValue(e.target.value.trim())}
          inputMode="numeric"
          autoComplete="off"
          placeholder="yyyy-mm-dd"
          pattern="\d{4}-\d{2}-\d{2}"
          aria-describedby={formatId}
          className={cn(control.input, "pr-11 font-mono tabular-nums")}
        />
        <span id={formatId} className="sr-only">
          Format: year, month, day, for example 2027-01-31. Or choose the day in the calendar.
        </span>
        <Popover.Root open={open} onOpenChange={setOpen}>
          <Popover.Trigger
            aria-label={`Open the calendar: ${label}`}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-control text-muted-foreground outline-none hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring lg:w-9"
          >
            <Glyph name="calendar" size={16} />
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner side="bottom" align="end" sideOffset={6} className="z-50">
              <Popover.Popup
                ref={popup}
                // The focus goes to the chosen day, else today: the grid has one tab stop (WAI-ARIA APG).
                initialFocus={() => popup.current?.querySelector<HTMLElement>('[data-day][tabindex="0"]') ?? true}
                className="rounded-card border border-border bg-card p-3 text-foreground shadow-lg outline-none"
              >
                <DatePicker
                  id={`${id}-calendar`}
                  label={label}
                  bare
                  value={day}
                  today={today}
                  onChange={(k) => {
                    setValue(k);
                    setOpen(false);
                  }}
                />
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      </div>
    </div>
  );
}
