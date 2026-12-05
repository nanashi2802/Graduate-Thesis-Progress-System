"use client";
// The markup of the Coordinator clearance screen (C7, design/screens/C7.md, FR-CLR-01 to FR-CLR-04, FR-WFL-07,
// FR-WFL-10, BR-02, BR-14, BR-18, BR-19, Task R7d.16). `page.tsx` loads the data and passes it here with the server
// actions. /lab renders this view with mock props. This file composes patterns only and imports nothing from src/server
// except types.
// Regions: the Students in clearance (queue table); for one Student the outside offices and Gate 2 (task list), the
// evidence on the C4 inbox (Verify the clearance item, or Return the scan), then "Record cleared".
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { ScanPane } from "@/app/_components/scan-pane";
import type { ScanLink } from "@/app/_lib/scan-actions";
import { BlockedAction } from "@/components/patterns/blocked-action";
import { ConfirmDialog } from "@/components/patterns/dialog";
import { confirmCopy } from "@/components/patterns/dialog/copy";
import { EmptyState } from "@/components/patterns/empty-state";
import { FormFeedback, PendingButton, type FormFeedbackState } from "@/components/patterns/form-feedback";
import { control } from "@/components/patterns/form-field";
import { Glyph } from "@/components/patterns/glyphs";
import { Inbox, InboxActions, InboxList, InboxRecord } from "@/components/patterns/inbox";
import { QueueTable, type QueueColumn } from "@/components/patterns/queue-table";
import { ReturnComposer, ReturnResult } from "@/components/patterns/return-composer";
import { StatusPill, type OutsideValue } from "@/components/patterns/status";
import { TaskList, type TaskItem } from "@/components/patterns/task-list";
import { useToast } from "@/components/patterns/toast";
import { Button } from "@/components/patterns/button";
import { outsideStatusView } from "@/components/status/tones";
import { cn } from "@/lib/utils";
import type { ScanTarget } from "@/server/data/documents";
import { VALUES, type SetOutside } from "../_lib/outside-values";
import { evidenceBlocks, matchChecked, type ClearanceDetail, type EvidenceRow, type StudentLine } from "./rows";

export const C7_TEXT = {
  empty: { title: "No Students in clearance.", body: "Students appear here at Milestone 3." },
  gate2: "Gate 2 approved by the Final Panel",
  matches: "The final copy matches the approved manuscript",
  noScan: { title: "No scan yet.", body: "The Student uploads the evidence on the Documents page." },
  cleared: "This thesis is Cleared.",
  placeholder: "Example: the certificate has no date.",
  saved: "Saved.",
} as const;

type Result = { ok?: string; error?: string };
type Action = (prev: Result, form: FormData) => Promise<Result>;

export type ClearanceViewProps = {
  base: string;
  students: StudentLine[];
  /** `?thesis=`: one Student. Null: the list. */
  detail: ClearanceDetail | null;
  /** `?item=`: the evidence in the record. Null: the first one that waits. */
  selected: string | null;
  onVerify: Action;
  onReview: Action;
  onSetOutside: SetOutside;
  onClose: Action;
  onScanUrl: (target: ScanTarget) => Promise<ScanLink>;
  /** Lab only: a still state. */
  initialReturn?: boolean;
};

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.set(k, v);
  return data;
};
const LINK = "rounded-stamp text-sm font-medium text-link underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";

function Students({ base, students }: Pick<ClearanceViewProps, "base" | "students">) {
  const columns: QueueColumn<StudentLine>[] = [
    { key: "student", label: "Student", wrap: true, text: (s) => s.name, render: (s) => <span className="font-medium">{s.name}</span> },
    { key: "items", label: "Items done", width: "104px", mono: true, text: (s) => `${s.done} of ${s.total}` },
    {
      key: "age",
      label: "Waiting",
      width: "88px",
      mono: true,
      render: (s) =>
        s.ageDays === undefined ? (
          <span className="text-muted-foreground">—</span>
        ) : (
          <span className={s.late ? "text-tone-pending-fg" : undefined}>
            {s.ageDays}d<span className="sr-only">{s.late ? " waiting, late" : " waiting"}</span>
          </span>
        ),
    },
    { key: "status", label: "Status", width: "164px", render: (s) => (s.cleared ? <StatusPill tone="achieved" label="Cleared" /> : <StatusPill tone="active" label="In clearance" />) },
  ];
  return (
    <QueueTable
      caption="Students in clearance"
      columns={columns}
      rows={students}
      rowKey={(s) => s.thesisId}
      density="compact"
      action={(s) => ({ label: "Check item", href: `${base}?thesis=${s.thesisId}` })}
      empty={<EmptyState title={C7_TEXT.empty.title} body={C7_TEXT.empty.body} />}
    />
  );
}

/** One outside office: the chip, and a selector. A change waits for "Save", because each record stays (BR-19). */
function Office({ milestoneId, kind, value, onSetOutside }: { milestoneId: string; kind: "ipmo" | "rpo" | "copyright"; value: string; onSetOutside: SetOutside }) {
  const router = useRouter();
  const toast = useToast();
  const [next, setNext] = useState<string | null>(null);
  const [state, setState] = useState<FormFeedbackState>({ status: "idle" });
  const [pending, start] = useTransition();
  const { kindLabel } = outsideStatusView(kind, value as OutsideValue);
  return (
    <form
      className="flex flex-col items-start gap-1 sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        if (pending || next === null) return;
        start(async () => {
          setState({ status: "pending" });
          const res = await onSetOutside(milestoneId, kind, form({ value: next }));
          if (res.error) return setState({ status: "error", message: res.error });
          setState({ status: "idle" });
          setNext(null);
          toast.show({ label: C7_TEXT.saved, tone: "done" });
          router.refresh();
        });
      }}
    >
      <div className="flex flex-wrap gap-2">
        <select aria-label={`${kindLabel} status`} value={next ?? value} onChange={(e) => setNext(e.target.value === value ? null : e.target.value)} className={cn(control.select, "w-48")}>
          {VALUES[kind].map((v) => (
            <option key={v} value={v}>
              {outsideStatusView(kind, v).label}
            </option>
          ))}
        </select>
        {next === null ? null : <PendingButton pending={pending} label="Save" pendingLabel="Saving…" variant="outline" />}
      </div>
      <div className={state.status === "idle" ? "sr-only" : undefined}>
        <FormFeedback state={state} id={`outside-${kind}`} lines={2} />
      </div>
    </form>
  );
}

type Done = { kind: "verified"; row: EvidenceRow; at: Date } | { kind: "returned"; row: EvidenceRow; reason: string; at: Date };

function Evidence({ base, detail, selected, onVerify, onReview, onScanUrl, initialReturn }: ClearanceViewProps & { detail: ClearanceDetail }) {
  const router = useRouter();
  const [checkedFile, setCheckedFile] = useState<string | null>(null);
  const [returning, setReturning] = useState<boolean | string>(initialReturn ?? false);
  const [verifying, setVerifying] = useState<EvidenceRow | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const returnRef = useRef<HTMLButtonElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (done) resultRef.current?.focus();
  }, [done]);

  const rows = detail.evidence;
  const waiting = rows.find((e) => !e.itemDone && (e.state === "scan_uploaded" || e.state === "locked_as_submitted"));
  const shown = rows.find((e) => e.kind === (selected ?? done?.row.kind)) ?? waiting ?? rows[0];
  if (!shown) return null;
  const shownDone = done?.row.kind === shown.kind ? done : null;
  const composing = returning === true || returning === shown.kind;
  const matches = matchChecked(checkedFile, shown.file);
  const block = evidenceBlocks(shown, detail.verifyBlocked, matches);
  const asked = verifying ?? shown;
  const copy = confirmCopy({ kind: "clearanceItem", item: asked.label, student: detail.student });
  return (
    <>
      <Inbox
        label="Evidence"
        list={
          <InboxList
            label="Clearance evidence"
            items={rows.map((e) => ({
              id: e.kind,
              href: `${base}?thesis=${detail.thesisId}&item=${e.kind}`,
              student: e.label,
              form: e.form,
              state: e.state,
              milestone: e.itemDone ? "Item verified" : "Item open",
            }))}
            selectedId={shown.kind}
            empty={null}
          />
        }
        viewer={
          <div className="p-3">
            {shown.file ? (
              <ScanPane key={shown.file.id} target={{ documentFileId: shown.file.id }} fileName={shown.file.name} load={onScanUrl} />
            ) : (
              <EmptyState title={C7_TEXT.noScan.title} body={C7_TEXT.noScan.body} />
            )}
          </div>
        }
        record={
          <InboxRecord
            key={shown.kind}
            form={shown.form}
            state={shownDone?.kind === "returned" ? "returned" : shown.state}
            name={shown.label}
            student={detail.student}
            milestone="Final"
            facts={
              shown.returnReason ? (
                <p className="text-sm text-tone-returned-fg">
                  <span className="font-medium">Returned: </span>
                  {shown.returnReason}
                </p>
              ) : shown.kind === "final_copy" && !shown.itemDone && !shownDone && !composing && !block.return ? (
                <label className="flex min-h-11 items-start gap-2 text-sm text-foreground lg:min-h-0">
                  <input type="checkbox" checked={matches} onChange={(e) => setCheckedFile(e.target.checked ? (shown.file?.id ?? null) : null)} className="mt-0.5 size-4" />
                  {C7_TEXT.matches}
                </label>
              ) : undefined
            }
            result={
              shownDone ? (
                <div ref={resultRef} tabIndex={-1} className="rounded-card outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring">
                  {shownDone.kind === "returned" ? (
                    <ReturnResult student={detail.student} reason={shownDone.reason} at={shownDone.at} />
                  ) : (
                    <p role="status" className="flex items-center gap-2 rounded-card border border-tone-done-line bg-tone-done-bg p-3 text-sm font-semibold text-tone-done-fg">
                      <Glyph name="done" size={16} />
                      Item verified
                    </p>
                  )}
                </div>
              ) : shown.itemDone ? (
                <p className="flex items-center gap-2 text-sm font-medium text-tone-done-fg">
                  <Glyph name="done" size={16} />
                  Item verified
                </p>
              ) : undefined
            }
            actions={
              shownDone || shown.itemDone ? undefined : composing ? (
                <ReturnComposer
                  placeholder={C7_TEXT.placeholder}
                  onCancel={() => {
                    setReturning(false);
                    requestAnimationFrame(() => returnRef.current?.focus());
                  }}
                  onSend={async (reason) => {
                    const res = await onReview({}, form({ documentId: shown.documentId!, to: "returned", reason }));
                    if (res.error) return { error: res.error };
                    setReturning(false);
                    setDone({ kind: "returned", row: shown, reason, at: new Date() });
                    router.refresh();
                  }}
                />
              ) : (
                <InboxActions
                  primaryLabel="Verify"
                  blocked={block.verify ?? undefined}
                  onPrimary={() => setVerifying(shown)}
                  onReturn={() => setReturning(shown.kind)}
                  returnBlocked={block.return ?? undefined}
                  returnRef={returnRef}
                />
              )
            }
            details={shown.file ? { uploadedAt: shown.file.uploadedAt, by: shown.file.by, sha256: shown.file.sha256 } : undefined}
          />
        }
      />
      <ConfirmDialog
        open={verifying !== null}
        onOpenChange={(o) => {
          if (!o) setVerifying(null);
        }}
        title={copy.title}
        body={copy.body}
        confirmLabel={copy.confirmLabel}
        returnFocus={() => resultRef.current}
        onConfirm={async () => {
          const row = asked;
          const fields: Record<string, string> = { milestoneId: detail.milestoneId, kind: row.kind };
          if (row.kind === "final_copy" && matches) fields.matches = "on";
          const res = await onVerify({}, form(fields));
          if (res.error) return { error: res.error };
          setDone({ kind: "verified", row, at: new Date() });
          router.refresh();
        }}
      />
    </>
  );
}

function Detail(props: ClearanceViewProps & { detail: ClearanceDetail }) {
  const { base, detail, onSetOutside, onClose } = props;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const offices: TaskItem[] = detail.offices.map((o) => ({
    id: o.kind,
    stamp: { kind: "outside", outside: o.kind, value: o.value as OutsideValue },
    label: <span className="sr-only">{outsideStatusView(o.kind, o.value as OutsideValue).kindLabel}</span>,
    actions: <Office milestoneId={detail.milestoneId} kind={o.kind} value={o.value} onSetOutside={onSetOutside} />,
  }));
  const gate: TaskItem = {
    id: "gate_2",
    stamp: { kind: "status", tone: detail.gate2Done ? "done" : "pending", label: detail.gate2Done ? "Done" : "Waiting" },
    label: C7_TEXT.gate2,
  };
  const copy = confirmCopy({ kind: "recordCleared", student: detail.student });
  return (
    <>
      <div className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">
          <Link href={base as never} className={LINK}>
            All Students
          </Link>{" "}
          / {detail.student}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold text-foreground">Clearance of {detail.student}</h1>
          {detail.cleared ? <StatusPill tone="achieved" label="Cleared" /> : null}
        </div>
      </div>
      <TaskList groups={[{ label: "Outside offices and Gate 2", items: [...offices, gate] }]} />
      <section aria-labelledby="evidence" className="flex flex-col gap-3">
        <h2 id="evidence" className="text-lg font-semibold text-foreground">
          Evidence
        </h2>
        <Evidence {...props} />
      </section>
      <section aria-label="Close the thesis" className="flex flex-col gap-3 border-t border-border pt-6">
        {detail.cleared ? (
          <p className="text-base text-foreground">{C7_TEXT.cleared}</p>
        ) : detail.closeBlocked ? (
          <BlockedAction reason={detail.closeBlocked} wrapperClassName="w-fit">
            Record cleared
          </BlockedAction>
        ) : (
          <Button type="button" className="w-fit" onClick={() => setOpen(true)}>
            Record cleared
          </Button>
        )}
        <ConfirmDialog
          {...copy}
          open={open}
          onOpenChange={setOpen}
          onConfirm={async () => {
            const res = await onClose({}, form({ milestoneId: detail.milestoneId }));
            if (res.error) return { error: res.error };
            router.refresh();
          }}
        />
      </section>
    </>
  );
}

export function ClearanceView(props: ClearanceViewProps) {
  return (
    <div className="flex flex-col gap-8">
      {props.detail ? (
        <Detail key={props.detail.thesisId} {...props} detail={props.detail} />
      ) : (
        <>
          <h1 className="text-2xl font-semibold text-foreground">Clearance</h1>
          <Students base={props.base} students={props.students} />
        </>
      )}
    </div>
  );
}
