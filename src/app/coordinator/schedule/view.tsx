"use client";
// The markup of the Coordinator schedule screen (C5, design/screens/C5.md, FR-DEF-03, FR-DEF-04, FR-DOC-08,
// FR-SCH-07, BR-09, BR-13, BR-17, BR-18, UX-028, Task R7d.14). `page.tsx` loads the data (`dateRequest`, D-13) and
// passes it here with the 4 old server actions. /lab renders this view with mock props. This file composes patterns only
// and imports nothing from src/server.
// Regions: the date requests on the C4 inbox (list; the date, the members' availability, the checklist and the printed
// copies; the record with the room field), then every confirmed defense with its printed copies. A late receipt is a
// flag and never blocks (BR-17).
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";
import { EmptyState } from "@/components/patterns/empty-state";
import { Flag } from "@/components/patterns/flag";
import { FormFeedback, PendingButton, type FormFeedbackState } from "@/components/patterns/form-feedback";
import { control, FormField } from "@/components/patterns/form-field";
import { Glyph } from "@/components/patterns/glyphs";
import { Inbox, InboxActions, InboxList, InboxRecord } from "@/components/patterns/inbox";
import { QueueTable, type QueueColumn } from "@/components/patterns/queue-table";
import { ReturnComposer, ReturnResult } from "@/components/patterns/return-composer";
import { SheetClose, SideSheet } from "@/components/patterns/side-sheet";
import { StatusPill, type Tone } from "@/components/patterns/status";
import { Button } from "@/components/patterns/button";
import { copiesText, dayLabel, type DateRequestRow, type DefenseRow } from "./rows";

export const C5_TEXT = {
  empty: { title: "No date requests.", body: "Requests appear here after a Student proposes a date." },
  noDefense: { title: "No defense is scheduled.", body: "Confirmed defenses appear here with their printed copies." },
  lateCopies: "The printed copies are late. This does not block any step.",
  noRoom: "Enter the room or the meeting link.",
  placeholder: "Example: the room is not free on this date.",
} as const;

type Result = { ok?: string; error?: string };
type Action = (prev: Result, form: FormData) => Promise<Result>;

type Done = { request: DateRequestRow; at: Date } & ({ kind: "confirmed"; startsAt: string; room: string } | { kind: "returned"; reason: string });

export type ScheduleViewProps = {
  base: string;
  defenseBase: string;
  /** Oldest first. */
  requests: DateRequestRow[];
  /** `?m=`: the milestone in the record. Null: the oldest request. */
  selected: string | null;
  defenses: DefenseRow[];
  onConfirm: Action;
  onReturn: Action;
  onRecordCopies: Action;
  onCheckCopies: Action;
  /** Lab only: a still state. */
  initialReturn?: boolean;
  initialCopies?: string;
};

const pht = (d: Date) => d.toLocaleString("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" });
const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.set(k, v);
  return data;
};

const SECTION = "flex flex-col gap-2 p-4";
const HEADING = "text-sm font-semibold text-foreground";

function Facts({ r }: { r: DateRequestRow }) {
  return (
    <div className="flex flex-col divide-y divide-border">
      <section className={SECTION}>
        <h3 className={HEADING}>Proposed date</h3>
        <p className="font-mono text-base text-foreground">{dayLabel(r.proposedDate)}</p>
      </section>
      <section className={SECTION}>
        <h3 className={HEADING}>Members&apos; availability</h3>
        <ul className="flex flex-col gap-1 text-sm">
          {r.members.map((m) => (
            <li key={m.name} className="flex flex-wrap justify-between gap-x-3">
              <span className="text-foreground">{m.name}</span>{" "}
              <span className={m.free ? "text-foreground" : "text-muted-foreground"}>{m.free ?? "none"}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className={SECTION}>
        <h3 className={HEADING}>Date checklist</h3>
        <ul className="flex flex-col gap-1 text-sm">
          {r.checklist.map((i) => (
            <li key={i.label} className="flex items-start gap-2">
              <Glyph name={i.done ? "done" : "pending"} size={16} className={i.done ? "mt-0.5 shrink-0 text-tone-done-fg" : "mt-0.5 shrink-0 text-tone-pending-fg"} />
              <span className="text-foreground">{i.label}</span>
              <span className="sr-only">{i.done ? ", done" : ", missing"}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className={SECTION}>
        <h3 className={HEADING}>Printed copies</h3>
        <p className="text-sm text-foreground">
          {r.expectedCopies} printed copies are due {dayLabel(r.copiesDueDate)}, 7 days before the defense.
        </p>
        {r.copiesLate ? <Flag>{C5_TEXT.lateCopies}</Flag> : null}
      </section>
    </div>
  );
}

/** The record of one date request. Keyed by the request, so the fields start new for each one. */
function RequestRecord({ r, done, onDone, onConfirm, onReturn, initialReturn }: { r: DateRequestRow; done: Done | null; onDone: (d: Done) => void; onConfirm: Action; onReturn: Action; initialReturn: boolean }) {
  const id = useId();
  const router = useRouter();
  const [startsAt, setStartsAt] = useState(`${r.proposedDate}T09:00`);
  const [room, setRoom] = useState("");
  const [purpose, setPurpose] = useState("compliance");
  const [returning, setReturning] = useState(initialReturn);
  const [state, setState] = useState<FormFeedbackState>({ status: "idle" });
  const [pending, start] = useTransition();
  const returnRef = useRef<HTMLButtonElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const had = useRef(done);
  // Confirm and Send return remove the button that had the focus: the result takes it (WCAG 2.4.3).
  useEffect(() => {
    if (done && done !== had.current) resultRef.current?.focus();
  }, [done]);

  const confirm = () => {
    if (pending) return;
    if (!room.trim()) return setState({ status: "error", message: C5_TEXT.noRoom });
    start(async () => {
      setState({ status: "pending" });
      const res = await onConfirm({}, form({ milestoneId: r.id, startsAt, roomOrLink: room.trim() }));
      if (res.error) return setState({ status: "error", message: res.error });
      setState({ status: "idle" });
      onDone({ kind: "confirmed", request: r, at: new Date(), startsAt, room: room.trim() });
      router.refresh();
    });
  };

  return (
    <InboxRecord
      name={`${r.milestone} Defense`}
      student={r.student}
      milestone={r.milestone}
      facts={
        done ? undefined : (
          <div className="flex flex-col gap-3">
            <FormField label="Start (Philippine time)" id={`${id}-start`} reserve={false}>
              <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className={control.input} />
            </FormField>
            <FormField label="Room or meeting link" id={`${id}-room`} reserve={false}>
              <input value={room} onChange={(e) => setRoom(e.target.value)} autoComplete="off" className={control.input} />
            </FormField>
            <FormFeedback state={state} id={id} lines={2} />
          </div>
        )
      }
      result={
        done ? (
          <div ref={resultRef} tabIndex={-1} className="rounded-card outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring">
            {done.kind === "returned" ? (
              <ReturnResult student={r.student} reason={done.reason} at={done.at} />
            ) : (
              <div role="status" className="flex flex-col gap-1 rounded-card border border-tone-done-line bg-tone-done-bg p-3 text-sm">
                <p className="flex items-center gap-2 font-semibold text-tone-done-fg">
                  <Glyph name="done" size={16} />
                  Date confirmed
                </p>
                <p className="text-foreground">
                  {pht(new Date(`${done.startsAt}:00+08:00`))} PHT · {done.room}
                </p>
                <p className="text-muted-foreground">The Student sees the defense card.</p>
              </div>
            )}
          </div>
        ) : undefined
      }
      actions={
        done ? undefined : returning ? (
          <ReturnComposer
            placeholder={C5_TEXT.placeholder}
            onCancel={() => {
              setReturning(false);
              requestAnimationFrame(() => returnRef.current?.focus());
            }}
            onSend={async (reason) => {
              const res = await onReturn({}, form({ milestoneId: r.id, reason, purpose }));
              if (res.error) return { error: res.error };
              onDone({ kind: "returned", request: r, at: new Date(), reason });
              router.refresh();
            }}
          >
            <FormField label="Purpose" id={`${id}-purpose`} reserve={false}>
              <select value={purpose} onChange={(e) => setPurpose(e.target.value)} className={control.select}>
                <option value="compliance">Compliance</option>
                <option value="eligibility">Eligibility</option>
              </select>
            </FormField>
          </ReturnComposer>
        ) : (
          <InboxActions primaryLabel="Confirm date" blocked={r.blocked ?? undefined} onPrimary={confirm} onReturn={() => setReturning(true)} returnRef={returnRef} />
        )
      }
    />
  );
}

function Requests({ base, requests, selected, onConfirm, onReturn, initialReturn }: ScheduleViewProps) {
  const [done, setDone] = useState<Done | null>(null);
  // A result stays until the Coordinator opens another request.
  const shownDone = done && (selected === null || selected === done.request.id) ? done : null;
  const shown = shownDone?.request ?? requests.find((r) => r.id === selected) ?? requests[0] ?? null;
  if (!shown) {
    return (
      <div className="rounded-card border border-border bg-card px-(--cell-pad-x)">
        <EmptyState title={C5_TEXT.empty.title} body={C5_TEXT.empty.body} />
      </div>
    );
  }
  return (
    <Inbox
      label="Date requests"
      list={
        <InboxList
          label="Date requests, oldest first"
          items={requests.map((r) => ({ id: r.id, href: `${base}?m=${r.id}`, student: r.student, ageDays: r.ageDays, late: r.late, detail: dayLabel(r.proposedDate), milestone: r.milestone }))}
          selectedId={shown.id}
          empty={<EmptyState title={C5_TEXT.empty.title} body={C5_TEXT.empty.body} />}
        />
      }
      viewer={<Facts r={shown} />}
      record={<RequestRecord key={shown.id} r={shown} done={shownDone} onDone={setDone} onConfirm={onConfirm} onReturn={onReturn} initialReturn={initialReturn ?? false} />}
    />
  );
}

/** Runs one action of the copies sheet and keeps its result in the sheet. */
function CopiesSheet({ defense, open, onClose, onRecord, onCheck }: { defense: DefenseRow | null; open: boolean; onClose: () => void; onRecord: Action; onCheck: Action }) {
  const id = useId();
  const router = useRouter();
  const [state, setState] = useState<FormFeedbackState>({ status: "idle" });
  const [pending, start] = useTransition();
  const run = (action: Action, data: FormData) => {
    if (pending) return;
    start(async () => {
      setState({ status: "pending" });
      const res = await action({}, data);
      if (res.error) return setState({ status: "error", message: res.error });
      setState({ status: "done", message: res.ok ?? "Saved." });
      router.refresh();
    });
  };
  const matched = defense?.receipt?.result === "matched";
  const checked = matched ? "The copies are checked already." : undefined;
  const checkBlocked = !defense?.receipt ? "Record the receipt of the copies first." : checked;
  return (
    <SideSheet
      open={open && !!defense}
      onOpenChange={(o) => {
        if (o) return;
        setState({ status: "idle" });
        onClose();
      }}
      title={defense ? `Printed copies of ${defense.student}` : "Printed copies"}
      footer={<SheetClose render={<Button type="button" variant="ghost" />}>Close</SheetClose>}
    >
      {defense ? (
        <div key={defense.attemptId} className="flex flex-col gap-5">
          <p className="text-sm text-foreground">
            {defense.expectedCopies} copies expected. {copiesText(defense)}.
          </p>
          {defense.copiesLate ? <Flag>{C5_TEXT.lateCopies}</Flag> : null}
          <form
            className="flex flex-col gap-2"
            onSubmit={(e: FormEvent<HTMLFormElement>) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              data.set("attemptId", defense.attemptId);
              run(onRecord, data);
            }}
          >
            <FormField label="Copies received" id={`${id}-count`} reserve={false}>
              <input name="copyCount" type="number" min={1} required defaultValue={defense.expectedCopies || undefined} className={control.input} />
            </FormField>
            {checked ? (
              <p className="text-sm text-muted-foreground">{checked}</p>
            ) : (
              <PendingButton pending={pending} label="Record receipt" pendingLabel="Saving…" variant="outline" />
            )}
          </form>
          <div className="flex flex-col gap-2 border-t border-border pt-4">
            <p className="text-sm text-muted-foreground">{checkBlocked ?? "Check the copies against the locked manuscript."}</p>
            {checkBlocked ? null : (
              <div className="flex flex-wrap gap-2">
                <Button type="button" disabled={pending} onClick={() => run(onCheck, form({ attemptId: defense.attemptId, result: "matched" }))}>
                  Copies match
                </Button>
                <Button type="button" variant="outline" disabled={pending} onClick={() => run(onCheck, form({ attemptId: defense.attemptId, result: "mismatch" }))}>
                  Mismatch
                </Button>
              </div>
            )}
          </div>
          <FormFeedback state={state} id={id} lines={2} />
        </div>
      ) : null}
    </SideSheet>
  );
}

const STATUS: Record<DefenseRow["status"], { tone: Tone; label: string }> = {
  scheduled: { tone: "active", label: "Scheduled" },
  held: { tone: "pending", label: "Held" },
  closed: { tone: "done", label: "Closed" },
};

function Defenses({ defenses, defenseBase, onRecordCopies, onCheckCopies, initialCopies }: ScheduleViewProps) {
  const [chosen, setChosen] = useState<string | null>(initialCopies ?? null);
  // Closed at first, so the focus trap of the sheet holds (keyboard walk R7d.10). Open at first is for a lab shot only.
  const [open, setOpen] = useState(initialCopies !== undefined);
  const columns: QueueColumn<DefenseRow>[] = [
    {
      key: "student",
      label: "Student",
      wrap: true,
      text: (d) => d.student,
      render: (d) => (
        <Link href={`${defenseBase}/${d.attemptId}` as never} className="rounded-stamp font-medium text-link underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring">
          {d.student}
          <span className="sr-only">: open the defense page</span>
        </Link>
      ),
    },
    { key: "milestone", label: "Milestone", width: "104px", text: (d) => d.milestone },
    { key: "when", label: "Date and room", width: "230px", long: true, text: (d) => `${d.when ? pht(d.when) : "No start time"} · ${d.room ?? "No room"}` },
    { key: "status", label: "Status", width: "152px", render: (d) => <StatusPill tone={STATUS[d.status].tone} label={STATUS[d.status].label} /> },
    {
      key: "copies",
      label: "Printed copies",
      width: "250px",
      long: true,
      text: copiesText,
    },
  ];
  return (
    <section aria-labelledby="defenses" className="flex flex-col gap-2">
      <h2 id="defenses" className="text-lg font-semibold text-foreground">
        Defenses
      </h2>
      <QueueTable
        caption="Defenses"
        columns={columns}
        rows={defenses}
        rowKey={(d) => d.attemptId}
        density="compact"
        longText="clamp"
        action={(d) =>
          d.status === "closed"
            ? null
            : {
                label: "Printed copies",
                onClick: () => {
                  setChosen(d.attemptId);
                  setOpen(true);
                },
              }
        }
        empty={<EmptyState title={C5_TEXT.noDefense.title} body={C5_TEXT.noDefense.body} />}
      />
      <CopiesSheet
        defense={defenses.find((d) => d.attemptId === chosen) ?? null}
        open={open}
        onClose={() => setOpen(false)}
        onRecord={onRecordCopies}
        onCheck={onCheckCopies}
      />
    </section>
  );
}

export function ScheduleView(props: ScheduleViewProps) {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold text-foreground">Schedule</h1>
      <section aria-labelledby="requests" className="flex flex-col gap-2">
        <h2 id="requests" className="text-lg font-semibold text-foreground">
          Date requests
        </h2>
        <Requests {...props} />
      </section>
      <Defenses {...props} />
    </div>
  );
}
