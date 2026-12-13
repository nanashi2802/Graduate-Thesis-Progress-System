"use client";
// "Edit times" (A4, P3, FR-SCH-01, FR-SCH-07; owner, 13 Dec 2026): all times of one PHT day in the side sheet. The user
// changes, removes and adds times, then saves them together. A time that a Student requested or holds shows its reason and
// does not change (BR-18). The server checks every rule again (`saveSlots`).
import { useId, useRef, useState } from "react";
import { control } from "@/components/patterns/form-field";
import { FormFeedback, PendingButton } from "@/components/patterns/form-feedback";
import { SheetClose, SideSheet } from "@/components/patterns/side-sheet";
import { useToast } from "@/components/patterns/toast";
import { Button } from "@/components/ui/button";
import { formatPhtTimes, type DayKey } from "@/lib/date";
import { cn } from "@/lib/utils";
import { changesOf, freeSpan, toDraft, type DraftTime } from "./draft";
import type { A4Slot, SaveTimes, SlotKind } from "./index";
import { useRun } from "./parts";

export type EditTimesProps = {
  day: DayKey;
  /** "Tue 19 Jan 2027" */
  title: string;
  kind: SlotKind;
  /** The viewer's slots of this kind on this day. */
  slots: A4Slot[];
  /** The viewer's slots of the other kind on this day: a new time does not overlap them. */
  others: A4Slot[];
  onSave: SaveTimes;
  today?: Date;
};

export function EditTimes({ day, title, kind, slots, others, onSave, today }: EditTimesProps) {
  const id = useId();
  const toast = useToast();
  const add = useRef<HTMLButtonElement>(null);
  const count = useRef(0);
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<DraftTime[]>([]);
  const [weeks, setWeeks] = useState(0);
  const { pending, state, run, reset } = useRun();
  const booked = slots.filter((s) => s.status !== "available");
  const before = slots.filter((s) => s.status === "available").map(toDraft);
  const formId = `${id}-form`;

  const added = (list: DraftTime[]): DraftTime => {
    const span = freeSpan(day, [...list, ...booked.map(toDraft)], others.map(toDraft), today ?? new Date());
    count.current += 1;
    return { key: `new-${count.current}`, id: null, ...span, mode: "in_person", link: "" };
  };
  const onOpenChange = (next: boolean) => {
    if (next) {
      reset();
      setWeeks(0);
      setRows(slots.length > 0 ? before : [added([])]);
    }
    setOpen(next);
  };
  const edit = (key: string, v: Partial<DraftTime>) => setRows((list) => list.map((r) => (r.key === key ? { ...r, ...v } : r)));

  return (
    <SideSheet
      open={open}
      onOpenChange={onOpenChange}
      width="560"
      title={kind === "consultation" ? "Edit consultation times" : "Edit defense times"}
      trigger={<Button type="button">{slots.length > 0 ? "Edit times" : "Add a time"}</Button>}
      footer={
        <>
          <PendingButton pending={pending} label="Save" pendingLabel="Saving…" form={formId} />
          <SheetClose render={<Button type="button" variant="ghost" />}>Cancel</SheetClose>
        </>
      }
    >
      <form
        id={formId}
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (pending) return;
          const changes = changesOf(day, before, rows, weeks);
          if (!changes) return setOpen(false);
          run(
            () => onSave(kind, changes),
            () => {
              setOpen(false);
              toast.show({ label: "Times saved.", tone: "done" });
            },
          );
        }}
      >
        <p className="text-sm text-muted-foreground">{title} · Philippine Standard Time (PHT)</p>
        {booked.length > 0 ? (
          <ul aria-label="Times that you cannot change" className="flex flex-col gap-2">
            {booked.map((s) => (
              <li key={s.id} className="flex flex-col gap-1 rounded-control bg-muted px-3 py-2 text-sm">
                <span className="font-medium text-foreground tabular-nums">
                  {formatPhtTimes(s.startsAt, s.endsAt)} · {s.mode === "online" ? "Online" : "In person"}
                </span>
                <span className="text-foreground">
                  {s.status === "confirmed" ? "Confirmed with" : "Requested by"} {s.student ?? "a Student"}. You cannot change this time.
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        {rows.length > 0 ? (
          <ul aria-label="Times that you can change" className="flex flex-col gap-3">
            {rows.map((r, i) => {
              const name = `Time ${i + 1}`;
              return (
                <li key={r.key} data-slot="edit-row" className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex min-w-full flex-1 items-center gap-2 sm:min-w-0">
                      {/* A new row takes the focus, so the keyboard user can type the time at once. */}
                      <input type="time" required autoFocus={r.id === null} aria-label={`${name} starts`} value={r.from} onChange={(e) => edit(r.key, { from: e.target.value })} className={cn(control.input, "min-w-0 flex-1")} />
                      <span className="text-sm text-muted-foreground">to</span>
                      <input type="time" required aria-label={`${name} ends`} value={r.to} onChange={(e) => edit(r.key, { to: e.target.value })} className={cn(control.input, "min-w-0 flex-1")} />
                    </span>
                    <select aria-label={`${name} mode`} value={r.mode} onChange={(e) => edit(r.key, { mode: e.target.value as DraftTime["mode"] })} className={cn(control.select, "w-32")}>
                      <option value="in_person">In person</option>
                      <option value="online">Online</option>
                    </select>
                    <Button
                      type="button"
                      variant="ghost"
                      aria-label={`Remove ${r.from} to ${r.to}`}
                      onClick={() => {
                        setRows((list) => list.filter((x) => x.key !== r.key));
                        add.current?.focus(); // the button that had the focus is gone (WCAG 2.4.3)
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                  {r.mode === "online" ? (
                    <input type="url" required aria-label={`${name} meeting link`} placeholder="Meeting link, https://" value={r.link} onChange={(e) => edit(r.key, { link: e.target.value })} className={control.input} />
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : null}
        <div>
          <Button ref={add} type="button" variant="outline" onClick={() => setRows((list) => [...list, added(list)])}>
            Add a time
          </Button>
        </div>
        {rows.some((r) => r.id === null) ? (
          <label className="flex items-center justify-between gap-4 border-t border-border pt-4 text-sm text-foreground">
            Repeat the new times weekly: extra weeks (0 to 15)
            <input type="number" min={0} max={15} required value={weeks} onChange={(e) => setWeeks(e.target.valueAsNumber || 0)} className={cn(control.input, "w-20 shrink-0")} />
          </label>
        ) : null}
        <FormFeedback state={state} id={id} lines={2} />
      </form>
    </SideSheet>
  );
}
