"use client";
// The markup of the committees screen (C3, design/screens/C3.md, FR-CMT-01 to FR-CMT-04, FR-TRK-06, BR-08, BR-17,
// BR-18, Task R7d.17). `page.tsx` loads the data and passes it here with the server actions. /lab renders this view
// with mock props. This file composes patterns only and imports nothing from src/server.
// Regions: the appointment board (queue table), the appointed committees, and the Appoint side sheet (seats, the
// appointment form, the NDA scans, "Mark appointed").
// "Substitute" (FR-CMT-06) is not here: no data function records a substitute yet (data gap, owner).
import { useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ScanUploader } from "@/app/student/documents/scan-uploader";
import { BlockedAction } from "@/components/patterns/blocked-action";
import { EmptyState } from "@/components/patterns/empty-state";
import { Flag } from "@/components/patterns/flag";
import { FormFeedback, PendingButton } from "@/components/patterns/form-feedback";
import { control, FormField } from "@/components/patterns/form-field";
import { QueueTable, type QueueColumn } from "@/components/patterns/queue-table";
import { SheetClose, SideSheet } from "@/components/patterns/side-sheet";
import { StatusPill, type Tone } from "@/components/patterns/status";
import { useToast } from "@/components/patterns/toast";
import { Button } from "@/components/patterns/button";
import { formData, useSubmit, type Action } from "../_lib/use-submit";
import { activeSeats, needsReplacement, paperText, type CommitteeRow, type PoolMember, type RecordOption, type SeatRow } from "./rows";

export const C3_TEXT = {
  empty: { title: "No committees to appoint.", body: "Students appear here after Gate 1a." },
  replace: "Needs a replacement",
  noForm: (form: string) => `No scan of the ${form} form exists yet. Upload it first.`,
  noNda: "No scan of the NDA exists yet. Upload it first.",
  /** Under the uploader: the scan appears in the Link list, then it needs a Verify on C4 (FR-DOC-06). */
  afterUpload: "After the upload, link the scan here and verify it in Documents.",
} as const;

const MILESTONE = { proposal: "Proposal", final: "Final" } as const;
const KIND = { proposal: "Evaluation Committee", final: "Final Panel" } as const;
const FORM = { proposal: "TDW 06", final: "TDW 11" } as const;
const DESIGNATION = { none: "Member", lead_panel_member: "Lead Panel Member", panel_chair: "Panel Chair" } as const;
const STATUS: Record<SeatRow["status"], { tone: Tone; label: string }> = {
  proposed: { tone: "pending", label: "Proposed" },
  accepted: { tone: "done", label: "Accepted" },
  declined: { tone: "returned", label: "Declined" },
};

export type CommitteesViewProps = {
  rows: CommitteeRow[];
  /** Every active Panel Member, with workload and availability (FR-CMT-02). */
  pool: PoolMember[];
  /** `?thesis=`: the C1 "Appoint" link opens the sheet of this Student. */
  selected: string | null;
  onPropose: Action;
  onAnswer: Action;
  onLinkAppointment: Action;
  onLinkNda: Action;
  onAppoint: Action;
  onAdvance: Action;
};

const noSubscribe = () => () => {};

/** One select and one button that link a scanned record. With no scan yet, the upload of one (FR-CMT-04, issue #132). */
function LinkRecord({ label, fieldName, fieldValue, options, none, action, upload }: { label: string; fieldName: "committeeId" | "seatId"; fieldValue: string; options: RecordOption[]; none: string; action: Action; upload: ReactNode }) {
  const id = useId();
  const toast = useToast();
  const { pending, state, submit } = useSubmit((m) => toast.show({ label: m, tone: "done" }));
  if (options.length === 0) {
    if (upload) {
      return (
        <div className="flex flex-col items-start gap-2">
          <p className="text-sm text-muted-foreground">{C3_TEXT.afterUpload}</p>
          {upload}
        </div>
      );
    }
    return (
      <BlockedAction variant="secondary" reason={none}>
        Link {label}
      </BlockedAction>
    );
  }
  return (
    <form
      className="flex flex-col gap-1"
      onSubmit={(e) => {
        e.preventDefault();
        submit(action, new FormData(e.currentTarget));
      }}
    >
      <input type="hidden" name={fieldName} value={fieldValue} />
      <div className="flex flex-wrap gap-2">
        <select name="documentId" aria-label={`Record of the ${label}`} defaultValue={options[0]!.id} className={`${control.select} w-auto`}>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        <PendingButton pending={pending} label={`Link ${label}`} pendingLabel="Linking…" variant="outline" />
      </div>
      <div className={state.status === "idle" ? "sr-only" : undefined}>
        <FormFeedback state={state} id={id} lines={2} />
      </div>
    </form>
  );
}

function Seat({ row, seat, onAnswer, onLinkNda }: { row: CommitteeRow; seat: SeatRow; onAnswer: Action; onLinkNda: Action }) {
  const id = useId();
  const toast = useToast();
  const { pending, state, submit } = useSubmit((m) => toast.show({ label: m, tone: "done" }));
  const status = STATUS[seat.status];
  return (
    <li className="flex flex-col gap-2 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm">
          <span className="font-medium text-foreground">{seat.name}</span>
          <span className="text-muted-foreground"> · {DESIGNATION[seat.designation]}</span>
        </p>
        <StatusPill tone={status.tone} label={status.label} />
      </div>
      {seat.status === "declined" && needsReplacement(row) ? <p className="text-sm font-medium text-tone-returned-fg">{C3_TEXT.replace}</p> : null}
      {seat.status === "proposed" && !row.appointed ? (
        <div className="flex flex-col gap-1">
          <div className="flex gap-2">
            <Button type="button" size="sm" variant="outline" disabled={pending} focusableWhenDisabled onClick={() => submit(onAnswer, formData({ seatId: seat.id, status: "accepted" }))}>
              Accepted<span className="sr-only">: {seat.name}</span>
            </Button>
            <Button type="button" size="sm" variant="outline" disabled={pending} focusableWhenDisabled onClick={() => submit(onAnswer, formData({ seatId: seat.id, status: "declined" }))}>
              Declined<span className="sr-only">: {seat.name}</span>
            </Button>
          </div>
          <div className={state.status === "idle" ? "sr-only" : undefined}>
            <FormFeedback state={state} id={id} lines={2} />
          </div>
        </div>
      ) : null}
      {seat.status === "declined" ? null : seat.ndaLinked ? (
        <p className="text-sm text-muted-foreground">NDA linked.</p>
      ) : (
        <LinkRecord
          label="NDA"
          fieldName="seatId"
          fieldValue={seat.id}
          options={seat.ndaOptions}
          none={C3_TEXT.noNda}
          action={onLinkNda}
          upload={row.uploadItems ? <ScanUploader milestoneId={row.id} requiredItemId={row.uploadItems.nda} subjectUserId={seat.memberUserId} label={`NDA of ${seat.name}`} /> : null}
        />
      )}
    </li>
  );
}

function ProposeSeat({ row, pool, onPropose }: { row: CommitteeRow; pool: PoolMember[]; onPropose: Action }) {
  const id = useId();
  const toast = useToast();
  const form = useRef<HTMLFormElement>(null);
  // The picks clear only after a save: a refused seat keeps them, so the Coordinator corrects one.
  const { pending, state, submit } = useSubmit((m) => {
    form.current?.reset();
    toast.show({ label: m, tone: "done" });
  });
  if (row.proposeBlocked) {
    return (
      <BlockedAction variant="secondary" reason={row.proposeBlocked}>
        Propose a seat
      </BlockedAction>
    );
  }
  return (
    <form
      ref={form}
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        submit(onPropose, new FormData(e.currentTarget));
      }}
    >
      <input type="hidden" name="thesisId" value={row.thesisId} />
      <input type="hidden" name="milestone" value={row.milestone} />
      <FormField label="Panel Member" id={`${id}-member`} hint="Seats held now, and free defense slots ahead.">
        <select name="memberUserId" required defaultValue="" className={control.select}>
          <option value="" disabled>
            Pick a Panel Member
          </option>
          {pool.map((p) => (
            <option key={p.id} value={p.id}>
              {`${p.name} · ${p.seats} seats · ${p.freeSlots} free defense slots`}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label="Designation" id={`${id}-designation`} reserve={false}>
        <select name="designation" defaultValue="none" className={control.select}>
          <option value="none">Member</option>
          <option value="lead_panel_member">Lead Panel Member</option>
          <option value="panel_chair">Panel Chair</option>
        </select>
      </FormField>
      <FormFeedback state={state} id={id} lines={2} />
      <PendingButton pending={pending} label="Propose a seat" pendingLabel="Proposing…" variant="outline" className="w-fit" />
    </form>
  );
}

function SheetBody({ row, pool, onPropose, onAnswer, onLinkAppointment, onLinkNda }: Pick<CommitteesViewProps, "pool" | "onPropose" | "onAnswer" | "onLinkAppointment" | "onLinkNda"> & { row: CommitteeRow }) {
  const form = FORM[row.milestone];
  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground">
        {KIND[row.milestone]} · {MILESTONE[row.milestone]} · Adviser {row.adviser}
      </p>
      {row.adviserFlag ? <Flag>{row.adviserFlag}</Flag> : null}
      <section aria-label="Seats" className="flex flex-col gap-1">
        <h3 className="text-sm font-semibold text-foreground">
          Seats · {activeSeats(row)} of {row.required}
        </h3>
        {row.seats.length === 0 ? (
          <p className="text-sm text-muted-foreground">No seat is proposed yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {row.seats.map((seat) => (
              <Seat key={seat.id} row={row} seat={seat} onAnswer={onAnswer} onLinkNda={onLinkNda} />
            ))}
          </ul>
        )}
      </section>
      {row.appointed ? null : (
        <section aria-label="Propose a seat" className="border-t border-border pt-4">
          <ProposeSeat key={row.id} row={row} pool={pool} onPropose={onPropose} />
        </section>
      )}
      <section aria-label="Appointment form" className="flex flex-col gap-2 border-t border-border pt-4">
        <h3 className="text-sm font-semibold text-foreground">Appointment form ({form})</h3>
        {row.formLinked ? (
          <p className="text-sm text-muted-foreground">Linked.</p>
        ) : row.committeeId ? (
          <LinkRecord
            label={`${form} form`}
            fieldName="committeeId"
            fieldValue={row.committeeId}
            options={row.formOptions}
            none={C3_TEXT.noForm(form)}
            action={onLinkAppointment}
            upload={row.uploadItems ? <ScanUploader milestoneId={row.id} requiredItemId={row.uploadItems.form} label={`${form} scan`} /> : null}
          />
        ) : (
          <p className="text-sm text-muted-foreground">Propose a seat first.</p>
        )}
      </section>
    </div>
  );
}

/** The footer action: "Mark appointed", then the move of the milestone when the paper allows it (BR-08). */
function SheetAction({ row, onAppoint, onAdvance, onClose }: { row: CommitteeRow; onAppoint: Action; onAdvance: Action; onClose: () => void }) {
  const id = useId();
  const toast = useToast();
  const { pending, state, submit } = useSubmit((m) => toast.show({ label: m, tone: "done" }));
  if (row.advanced) return <SheetClose render={<Button type="button" variant="ghost" />}>Close</SheetClose>;
  const label = row.appointed ? "Move to Committee appointed" : "Mark appointed";
  const blocked = row.appointed ? row.advanceBlocked : row.appointBlocked;
  return (
    <div className="flex w-full flex-col gap-2">
      <div className="flex flex-wrap items-start gap-3">
        {blocked ? (
          <BlockedAction reason={blocked}>{label}</BlockedAction>
        ) : (
          <Button type="button" disabled={pending} focusableWhenDisabled onClick={() => submit(row.appointed ? onAdvance : onAppoint, formData({ committeeId: row.committeeId! }))}>
            {label}
          </Button>
        )}
        <Button type="button" variant="ghost" onClick={onClose}>
          Close
        </Button>
      </div>
      <div className={state.status === "idle" ? "sr-only" : undefined}>
        <FormFeedback state={state} id={id} lines={2} />
      </div>
    </div>
  );
}

export function CommitteesView(props: CommitteesViewProps) {
  const { rows, selected, onAppoint, onAdvance } = props;
  // A deep link opens the sheet after the first client render, so the sheet opens from closed and its focus trap holds.
  const client = useSyncExternalStore(noSubscribe, () => true, () => false);
  const linked = selected ? (rows.find((r) => r.thesisId === selected && !r.advanced) ?? rows.find((r) => r.thesisId === selected)) : undefined;
  const [chosen, setChosen] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const row = rows.find((r) => r.id === chosen) ?? (dismissed ? undefined : linked);
  // The last row stays while the sheet slides out.
  const [last, setLast] = useState<CommitteeRow | null>(null);
  const shown = row ?? last;
  const open = (r: CommitteeRow) => {
    setChosen(r.id);
    setDismissed(false);
  };
  const close = () => {
    setLast(row ?? null);
    setChosen(null);
    setDismissed(true);
  };

  const columns: QueueColumn<CommitteeRow>[] = [
    {
      key: "student",
      label: "Student",
      text: (r) => r.student,
      render: (r) => (
        <span data-slot="student" className="inline-flex flex-wrap items-center gap-x-2 font-medium whitespace-normal">
          {r.student}
          {r.adviserFlag ? <Flag compact>{r.adviserFlag}</Flag> : null}
        </span>
      ),
    },
    { key: "milestone", label: "Milestone", width: "100px", text: (r) => MILESTONE[r.milestone] },
    {
      key: "seats",
      label: "Seats filled",
      width: "190px",
      render: (r) => (
        <span data-slot="seats" className="inline-flex min-w-0 flex-wrap items-center gap-x-2 whitespace-normal">
          <span className="font-mono text-[0.8rem] whitespace-nowrap tabular-nums">
            {activeSeats(r)} of {r.required}
          </span>
          {needsReplacement(r) ? <span className="font-medium text-tone-returned-fg">{C3_TEXT.replace}</span> : null}
        </span>
      ),
    },
    { key: "paper", label: "Paper", width: "190px", long: true, text: paperText },
  ];
  const waiting = rows.filter((r) => !r.advanced);
  const done = rows.filter((r) => r.advanced);
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold text-foreground">Committees</h1>
      <section aria-label="Appointment board">
        <QueueTable
          caption="Committees to appoint"
          columns={columns}
          rows={waiting}
          rowKey={(r) => r.id}
          density="compact"
          action={(r) => ({ label: "Appoint", onClick: () => open(r) })}
          empty={<EmptyState title={C3_TEXT.empty.title} body={C3_TEXT.empty.body} />}
        />
      </section>
      {done.length > 0 ? (
        <section aria-labelledby="appointed" className="flex flex-col gap-2">
          <h2 id="appointed" className="text-lg font-semibold text-foreground">
            Appointed committees
          </h2>
          <QueueTable caption="Appointed committees" columns={columns} rows={done} rowKey={(r) => r.id} density="compact" action={(r) => ({ label: "View", onClick: () => open(r) })} empty={null} />
        </section>
      ) : null}
      <SideSheet
        open={client && !!row}
        onOpenChange={(o) => {
          if (!o) close();
        }}
        width="560"
        title={shown ? `${KIND[shown.milestone]} of ${shown.student}` : "Committee"}
        footer={shown ? <SheetAction key={shown.id} row={shown} onAppoint={onAppoint} onAdvance={onAdvance} onClose={close} /> : null}
      >
        {shown ? <SheetBody key={shown.id} {...props} row={shown} /> : null}
      </SideSheet>
    </div>
  );
}
