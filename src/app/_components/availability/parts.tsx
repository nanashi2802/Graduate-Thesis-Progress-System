"use client";
// The Adviser's consultation requests on A4 (design/screens/A4.md, FR-SCH-02, Task R7b.4): the requests table
// (queue-table: the column renders are functions, so they stay on this side) and the Confirm and Decline pair. `useRun` runs
// a server action, keeps its result shape, refreshes the page after a saved action, and gives the refusal to a
// fixed-height FormFeedback slot (UX-011, UX-D-16). Times are Philippine Standard Time (NFR-11).
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { EmptyState } from "@/components/patterns/empty-state";
import { FormFeedback, PendingButton, type FormFeedbackState } from "@/components/patterns/form-feedback";
import { QueueTable } from "@/components/patterns/queue-table";
import { formatPhtRange } from "@/lib/date";

type Result = { ok?: true; error?: string };
type Run = () => Promise<Result>;

export function useRun() {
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
  return { pending, state, run, reset: () => setState({ status: "idle" }) };
}

/** Confirm and Decline: one width for both (A4 rule), outline, so "Edit times" stays the one maroon action (G1). */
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
