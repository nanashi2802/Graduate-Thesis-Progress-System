"use client";
// The client parts of the availability screens A4 and P3 (design/screens/A4.md, P3.md, R7c-b A, FR-SCH-01, FR-SCH-02, FR-SCH-07, Task R7b.4): the requests
// table (queue-table: the column renders are functions, so they stay on this side), the Confirm and Decline pair, the
// Remove button, and "Publish a slot" in the 480 px side sheet (R7b-c A). Each part takes its server action as a prop,
// keeps the action's result shape, refreshes the page after a saved action, and shows the refusal in a fixed-height
// FormFeedback slot (UX-011, UX-D-16). Times are Philippine Standard Time (NFR-11).
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { EmptyState } from "@/components/patterns/empty-state";
import { FormFeedback, PendingButton, type FormFeedbackState } from "@/components/patterns/form-feedback";
import { FormField, control } from "@/components/patterns/form-field";
import { QueueTable } from "@/components/patterns/queue-table";
import { SheetClose, SideSheet } from "@/components/patterns/side-sheet";
import { useToast } from "@/components/patterns/toast";
import { Button } from "@/components/ui/button";
import { formatPhtRange } from "@/lib/date";

type Result = { ok?: true; error?: string };
type Run = () => Promise<Result>;

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [state, setState] = useState<FormFeedbackState>({ status: "idle" });
  const run = (work: () => Promise<Result>, done?: () => void) =>
    start(async () => {
      setState({ status: "pending" });
      const res = await work();
      if (res.ok) {
        setState({ status: "idle" });
        done?.();
        router.refresh();
      } else setState({ status: "error", message: res.error ?? "The change was not saved." });
    });
  return { pending, state, run };
}

/** Confirm and Decline: one width for both (A4 rule), outline, so "Publish a slot" stays the one maroon action (G1). */
export function DecidePair({ onConfirm, onDecline, student }: { onConfirm: Run; onDecline: Run; student: string }) {
  const id = useId();
  const { pending, state, run } = useRun();
  const [which, setWhich] = useState<"confirm" | "decline" | null>(null);
  return (
    <div className="flex flex-col items-end gap-1">
      {/* UX-P-07b feedback (owner): the buttons sit at the middle of the row. The 2-line message slot stays under them
          (UX-D-16), so an empty space of the same height sits above them. */}
      <span aria-hidden="true" className="h-10" />
      <div className="flex gap-2" role="group" aria-label={`Answer the request of ${student}`}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setWhich("confirm");
            run(onConfirm);
          }}
        >
          <PendingButton pending={pending && which === "confirm"} label="Confirm" pendingLabel="Saving…" variant="outline" size="sm" className="w-28" />
        </form>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setWhich("decline");
            run(onDecline);
          }}
        >
          <PendingButton pending={pending && which === "decline"} label="Decline" pendingLabel="Saving…" variant="outline" size="sm" className="w-28" />
        </form>
      </div>
      <FormFeedback state={state} id={id} lines={2} />
    </div>
  );
}

export type RequestRow = { bookingId: string; student: string; startsAt: Date; endsAt: Date; agenda: string | null; onConfirm: Run; onDecline: Run };

export function RequestsTable({ rows, empty }: { rows: readonly RequestRow[]; empty: { title: string; body: string } }) {
  return (
    <QueueTable<RequestRow>
      caption="Consultation requests"
      density="comfortable"
      rows={rows}
      rowKey={(r) => r.bookingId}
      empty={<EmptyState title={empty.title} body={empty.body} />}
      columns={[
        { key: "student", label: "Student", width: "200px", text: (r) => r.student },
        { key: "slot", label: "Slot", width: "260px", mono: true, text: (r) => formatPhtRange(r.startsAt, r.endsAt) },
        { key: "agenda", label: "Agenda", long: true, text: (r) => r.agenda ?? "No agenda" },
        { key: "answer", label: "Answer", width: "260px", align: "end", render: (r) => <DecidePair onConfirm={r.onConfirm} onDecline={r.onDecline} student={r.student} /> },
      ]}
    />
  );
}

export function RemoveSlot({ onRemove }: { onRemove: Run }) {
  const id = useId();
  const { pending, state, run } = useRun();
  return (
    <form
      className="flex flex-col items-end gap-1"
      onSubmit={(e) => {
        e.preventDefault();
        run(onRemove);
      }}
    >
      <span aria-hidden="true" className="h-10" />
      <PendingButton pending={pending} label="Remove" pendingLabel="Removing…" variant="outline" size="sm" />
      <FormFeedback state={state} id={id} lines={2} />
    </form>
  );
}

type Publish = (form: FormData) => Promise<Result>;

/**
 * "Publish a slot" (R7b-c A): the one maroon action of A4 and P3. The form opens in the 480 px side sheet. With only a
 * defense action (P3), the kind field does not show and the kind is defense.
 */
export function PublishSlot({ onPublish }: { onPublish: { consultation?: Publish; defense: Publish } }) {
  const id = useId();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<"consultation" | "defense">(onPublish.consultation ? "consultation" : "defense");
  const [mode, setMode] = useState<"in_person" | "online">("in_person");
  const { pending, state, run } = useRun();
  const formId = `${id}-form`;
  return (
    <SideSheet
      open={open}
      onOpenChange={setOpen}
      width="480"
      title="Publish a slot"
      trigger={<Button type="button">Publish a slot</Button>}
      footer={
        <>
          <PendingButton pending={pending} label="Publish" pendingLabel="Publishing…" form={formId} />
          <SheetClose render={<Button type="button" variant="ghost" />}>Cancel</SheetClose>
        </>
      }
    >
      <form
        id={formId}
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          run(
            () => (kind === "consultation" && onPublish.consultation ? onPublish.consultation(data) : onPublish.defense(data)),
            () => {
              setOpen(false);
              toast.show({ label: "Slot published.", tone: "done" });
            },
          );
        }}
      >
        {onPublish.consultation ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium text-foreground">Kind</legend>
          {(["consultation", "defense"] as const).map((k) => (
            <label key={k} className="flex min-h-11 items-center gap-2 text-sm text-foreground lg:min-h-8">
              <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="size-4 accent-primary" />
              {k === "consultation" ? "Consultation" : "Defense availability"}
            </label>
          ))}
        </fieldset>
        ) : null}
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium text-foreground">Mode</legend>
          {(["in_person", "online"] as const).map((m) => (
            <label key={m} className="flex min-h-11 items-center gap-2 text-sm text-foreground lg:min-h-8">
              <input type="radio" name="mode" value={m} checked={mode === m} onChange={() => setMode(m)} className="size-4 accent-primary" />
              {m === "in_person" ? "In person" : "Online"}
            </label>
          ))}
        </fieldset>
        {mode === "online" ? (
          <FormField label="Meeting link" id={`${id}-link`} hint="Only you and the booked Student see it." reserve={false}>
            <input name="meetingLink" type="url" required placeholder="https://" className={control.input} />
          </FormField>
        ) : null}
        <FormField label="Starts (PHT)" id={`${id}-start`} reserve={false}>
          <input name="startsAt" type="datetime-local" required className={control.input} />
        </FormField>
        <FormField label="Ends (PHT)" id={`${id}-end`} reserve={false}>
          <input name="endsAt" type="datetime-local" required className={control.input} />
        </FormField>
        <FormField label="Repeat weekly: extra weeks" id={`${id}-repeat`} hint="0 for one slot. At most 15." reserve={false} className="w-48">
          <input name="repeatWeeks" type="number" min={0} max={15} defaultValue={0} className={control.input} />
        </FormField>
        <FormFeedback state={state} id={id} lines={2} />
      </form>
    </SideSheet>
  );
}
