"use client";
// The markup of the Coordinator documents screen (C4, design/screens/C4.md, FR-DOC-06, FR-DOC-07, FR-DOC-11,
// FR-WFL-10, BR-13, BR-14, BR-19, UX-010, UX-034, Task R7d.13). `page.tsx` loads the data (`scanInbox`, D-12) and
// passes it here with the server actions. /lab renders this view with mock props. This file composes patterns only and
// imports nothing from src/server except types.
// Tabs: Scans to check (the inbox), Outside offices, All documents. A record has 2 actions only: Verify (asks once
// more, then the document locks) and Return (a reason in the composer). The result stays on the screen (UX-D-04).
import Link from "next/link";
import { PendingMark } from "@/components/patterns/loading/pending-mark";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { ScanPane } from "@/app/_components/scan-pane";
import type { ScanLink } from "@/app/_lib/scan-actions";
import { confirmCopy } from "@/components/patterns/dialog/copy";
import { ConfirmDialog } from "@/components/patterns/dialog";
import { EmptyState } from "@/components/patterns/empty-state";
import { FormFeedback, PendingButton, type FormFeedbackState } from "@/components/patterns/form-feedback";
import { control } from "@/components/patterns/form-field";
import { Glyph } from "@/components/patterns/glyphs";
import { Inbox, InboxActions, InboxList, InboxRecord, type StateStep } from "@/components/patterns/inbox";
import { QueueTable, type QueueColumn } from "@/components/patterns/queue-table";
import { ReturnComposer, ReturnResult } from "@/components/patterns/return-composer";
import { DocumentStamp, OutsideChip, type DocumentState, type OutsideValue } from "@/components/patterns/status";
import { Tabs } from "@/components/patterns/tabs";
import { useToast } from "@/components/patterns/toast";
import { Button } from "@/components/patterns/button";
import { outsideStatusView } from "@/components/status/tones";
import { cn } from "@/lib/utils";
import type { ScanTarget } from "@/server/data/documents";
import type { OutsideKind } from "@/server/data/schema";
import { VALUES, type SetOutside } from "../_lib/outside-values";
import type { C4Scan, HistoryRow, OutsideRow, StudentHistory } from "./inbox";

export const C4_TEXT = {
  empty: { title: "No scans are waiting.", body: "New scans appear here when a Student uploads one." },
  noStudents: { title: "No Students yet.", body: "Make a Student account on the Students page first." },
  noRecords: "No scan is uploaded yet.",
  placeholder: "Example: the Dean's signature is missing.",
  saved: "Saved.",
} as const;

const OFFICES: readonly OutsideKind[] = ["ethics", "ipmo", "rpo", "copyright"];

/** What the Coordinator did to one scan. The record keeps it on the screen after the list moves on. */
export type Done = { kind: "verified"; scan: C4Scan; at: Date } | { kind: "returned"; scan: C4Scan; reason: string; at: Date };

type Review = (prev: { ok?: string; error?: string }, form: FormData) => Promise<{ ok?: string; error?: string }>;

export type DocumentsViewProps = {
  base: string;
  tab: "scans" | "outside" | "all";
  /** The waiting scans, oldest first. */
  scans: C4Scan[];
  /** `?scan=`: the document in the record. Null: the oldest scan. */
  selected: string | null;
  /** The scan to start on while nothing is selected: the Student of the C1 queue link. */
  first?: string | null;
  outside: OutsideRow[];
  students: { thesisId: string; name: string }[];
  /** `?thesis=` on All documents. */
  history: StudentHistory | null;
  onReview: Review;
  onSetOutside: SetOutside;
  onScanUrl: (target: ScanTarget) => Promise<ScanLink>;
  /** Lab and tests only: a still state. */
  initialDone?: Done;
  initialReturn?: boolean;
};

const pht = (d: Date) => d.toLocaleString("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" });

const reviewForm = (documentId: string, to: "verified" | "returned", reason?: string) => {
  const data = new FormData();
  data.set("documentId", documentId);
  data.set("to", to);
  if (reason) data.set("reason", reason);
  return data;
};

function steps(done: Done | null): StateStep[] {
  if (done?.kind === "returned") {
    const from = done.scan.by === done.scan.student ? "the Student" : done.scan.by;
    return [
      { label: "Returned", state: "returned" },
      { label: `Next: new scan from ${from}`, state: "todo" },
    ];
  }
  return [
    { label: "Scan uploaded", state: "done" },
    { label: "Verified", state: done ? "done" : "todo" },
  ];
}

function VerifiedResult({ at }: { at: Date }) {
  return (
    <div role="status" className="flex flex-col gap-1 rounded-card border border-tone-done-line bg-tone-done-bg p-3 text-sm">
      <p className="flex items-center gap-2 font-semibold text-tone-done-fg">
        <Glyph name="done" size={16} />
        Verified
      </p>
      <p className="font-mono text-[0.8rem] text-muted-foreground">
        <time dateTime={at.toISOString()}>{pht(at)} PHT</time> · locked
      </p>
    </div>
  );
}

function Scans({ base, scans, selected, first, onReview, onScanUrl, initialDone, initialReturn }: DocumentsViewProps) {
  const router = useRouter();
  const [done, setDone] = useState<Done | null>(initialDone ?? null);
  const [returning, setReturning] = useState<boolean | string>(initialReturn ?? false);
  const [verifying, setVerifying] = useState<C4Scan | null>(null);
  const returnRef = useRef<HTMLButtonElement>(null);
  // Verify and Send return remove the button that had the focus: the result takes it (WCAG 2.4.3).
  const resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (done && done !== initialDone) resultRef.current?.focus();
  }, [done, initialDone]);
  // A result stays until the Coordinator opens another scan.
  const shownDone = done && (selected === null || selected === done.scan.id) ? done : null;
  const shown = shownDone?.scan ?? scans.find((s) => s.id === selected) ?? scans.find((s) => s.id === first) ?? scans[0] ?? null;
  if (!shown) {
    return (
      <div className="rounded-card border border-border bg-card px-(--cell-pad-x)">
        <EmptyState title={C4_TEXT.empty.title} body={C4_TEXT.empty.body} />
      </div>
    );
  }
  const composing = !shownDone && (returning === true || returning === shown.id);
  const asked = verifying ?? shown;
  const copy = confirmCopy({ kind: "verify", form: asked.form, student: asked.student });
  const cancel = () => {
    setReturning(false);
    requestAnimationFrame(() => returnRef.current?.focus());
  };
  return (
    <>
      <Inbox
        label="Scans to check"
        list={
          <InboxList
            label="Scans to check, oldest first"
            items={scans.map((s) => ({ id: s.id, href: `${base}?scan=${s.id}`, student: s.student, ageDays: s.ageDays, late: s.late, form: s.form, state: s.state, milestone: s.milestone }))}
            selectedId={shown.id}
            empty={<EmptyState title={C4_TEXT.empty.title} body={C4_TEXT.empty.body} />}
          />
        }
        viewer={
          <div className="p-3">
            <ScanPane key={shown.fileId} target={{ documentFileId: shown.fileId }} fileName={shown.fileName} load={onScanUrl} />
          </div>
        }
        record={
          <InboxRecord
            key={shown.id}
            form={shown.form}
            state={shownDone ? shownDone.kind : shown.state}
            name={shown.name}
            student={shown.student}
            milestone={shown.milestone}
            steps={steps(shownDone)}
            result={
              shownDone ? (
                <div ref={resultRef} tabIndex={-1} className="rounded-card outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring">
                  {shownDone.kind === "returned" ? <ReturnResult student={shown.by} reason={shownDone.reason} at={shownDone.at} /> : <VerifiedResult at={shownDone.at} />}
                </div>
              ) : undefined
            }
            actions={
              shownDone ? undefined : composing ? (
                <ReturnComposer
                  placeholder={C4_TEXT.placeholder}
                  onCancel={cancel}
                  onSend={async (reason) => {
                    const res = await onReview({}, reviewForm(shown.id, "returned", reason));
                    if (res.error) return { error: res.error };
                    setReturning(false);
                    setDone({ kind: "returned", scan: shown, reason, at: new Date() });
                    router.refresh();
                  }}
                />
              ) : (
                <InboxActions primaryLabel="Verify" onPrimary={() => setVerifying(shown)} onReturn={() => setReturning(shown.id)} returnRef={returnRef} />
              )
            }
            details={{ uploadedAt: shown.uploadedAt, by: shown.by, sha256: shown.sha256 }}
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
          const scan = asked;
          const res = await onReview({}, reviewForm(scan.id, "verified"));
          if (res.error) return { error: res.error };
          setDone({ kind: "verified", scan, at: new Date() });
          router.refresh();
        }}
      />
    </>
  );
}

const without = <T,>(all: Record<string, T>, key: string): Record<string, T> => Object.fromEntries(Object.entries(all).filter(([k]) => k !== key));

// A change waits for "Save changes": a keyboard arrow on a closed list changes the value, and each record stays (BR-19).
// One button under the table, not one column, so the table fits a 1280 px laptop.
function Outside({ outside, onSetOutside }: Pick<DocumentsViewProps, "outside" | "onSetOutside">) {
  const router = useRouter();
  const toast = useToast();
  const [changes, setChanges] = useState<Record<string, Partial<Record<OutsideKind, string>>>>({});
  const [state, setState] = useState<FormFeedbackState>({ status: "idle" });
  const [pending, start] = useTransition();
  const changed = Object.keys(changes).length > 0;
  const save = () =>
    start(async () => {
      setState({ status: "pending" });
      for (const [milestoneId, kinds] of Object.entries(changes)) {
        for (const [kind, value] of Object.entries(kinds) as [OutsideKind, string][]) {
          const data = new FormData();
          data.set("value", value);
          const res = await onSetOutside(milestoneId, kind, data);
          if (res.error) return setState({ status: "error", message: res.error });
        }
      }
      setState({ status: "idle" });
      setChanges({});
      toast.show({ label: C4_TEXT.saved, tone: "done" });
      router.refresh();
    });
  const change = (row: OutsideRow, kind: OutsideKind, value: string) =>
    setChanges((all) => {
      const next = { ...all[row.milestoneId], [kind]: value };
      if (value === row.cells[kind]?.value) delete next[kind];
      return Object.keys(next).length ? { ...all, [row.milestoneId]: next } : without(all, row.milestoneId);
    });
  const columns: QueueColumn<OutsideRow>[] = [
    { key: "student", label: "Student", wrap: true, text: (r) => r.student, render: (r) => <span className="font-medium">{r.student}</span> },
    { key: "milestone", label: "Milestone", width: "96px", text: (r) => r.milestone },
    ...OFFICES.map((kind): QueueColumn<OutsideRow> => {
      const { kindLabel } = outsideStatusView(kind, VALUES[kind][0]!);
      return {
        key: kind,
        label: kindLabel,
        // The Ethics column also holds the chip of a past approval.
        width: kind === "ethics" ? "192px" : "160px",
        render: (r) => {
          const cell = r.cells[kind];
          if (!cell) return null;
          if (!cell.current) return <OutsideChip kind={kind} value={cell.value as OutsideValue} />;
          return (
            <select
              aria-label={`${kindLabel}, ${r.student}`}
              value={changes[r.milestoneId]?.[kind] ?? cell.value}
              onChange={(e) => change(r, kind, e.target.value)}
              className={cn(control.select, "pr-1 pl-2")}
            >
              {VALUES[kind].map((v) => (
                <option key={v} value={v}>
                  {outsideStatusView(kind, v).label}
                </option>
              ))}
            </select>
          );
        },
      };
    }),
  ];
  return (
    <div className="flex flex-col gap-2">
      <QueueTable
        caption="Outside offices"
        columns={columns}
        rows={outside}
        rowKey={(r) => r.milestoneId}
        density="compact"
        empty={<EmptyState title={C4_TEXT.noStudents.title} body={C4_TEXT.noStudents.body} />}
      />
      <FormFeedback state={state} id="outside-feedback" lines={2} />
      {changed ? (
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!pending) save();
          }}
        >
          <PendingButton pending={pending} label="Save changes" pendingLabel="Saving…" />
          <Button type="button" variant="ghost" onClick={() => setChanges({})}>
            Discard
          </Button>
        </form>
      ) : null}
    </div>
  );
}

function AllDocuments({ base, students, history }: Pick<DocumentsViewProps, "base" | "students" | "history">) {
  if (students.length === 0) {
    return (
      <div className="rounded-card border border-border bg-card px-(--cell-pad-x)">
        <EmptyState title={C4_TEXT.noStudents.title} body={C4_TEXT.noStudents.body} />
      </div>
    );
  }
  const link = "rounded-stamp text-sm font-medium text-link underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";
  if (!history) {
    return (
      <ul aria-label="Choose a Student" className="flex flex-col divide-y divide-border rounded-card border border-border bg-card px-(--cell-pad-x)">
        {students.map((s) => (
          <li key={s.thesisId}>
            <Link href={`${base}?tab=all&thesis=${s.thesisId}` as never} className={`${link} relative flex min-h-11 items-center`}>
              {s.name}
              <span className="sr-only">: show all documents</span>
              <PendingMark className="top-1/2 right-1 -translate-y-1/2" />
            </Link>
          </li>
        ))}
      </ul>
    );
  }
  const columns: QueueColumn<HistoryRow>[] = [
    {
      key: "document",
      label: "Document",
      render: (r) => (
        <span className="flex min-w-0 flex-col gap-1 py-2 whitespace-normal">
          <span className="font-medium">{r.name}</span>
          {/* A phone card is narrower than a long stamp: the stamp goes to a second line there. */}
          <DocumentStamp form={r.form} state={r.state as DocumentState} className="max-sm:flex-wrap max-sm:gap-x-2 max-sm:whitespace-normal" />
        </span>
      ),
    },
    { key: "milestone", label: "Milestone", text: (r) => r.milestone },
    { key: "files", label: "Files", mono: true, text: (r) => String(r.files) },
    {
      key: "history",
      label: "History",
      render: (r) => (
        <details className="py-2 whitespace-normal">
          <summary className="cursor-pointer text-sm font-medium">State history</summary>
          <ol className="mt-1 flex flex-col gap-1 text-[0.8rem]">
            {r.events.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ol>
        </details>
      ),
    },
  ];
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        <Link href={`${base}?tab=all` as never} className={link}>
          All Students
        </Link>{" "}
        / {history.student}
      </p>
      <QueueTable caption={`Documents of ${history.student}`} columns={columns} rows={history.rows} rowKey={(r) => r.id} density="comfortable" empty={<EmptyState title={C4_TEXT.noRecords} />} />
    </div>
  );
}

export function DocumentsView(props: DocumentsViewProps) {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-foreground">Documents</h1>
      {/* The key: the sidebar item and the queue links change the tab in the address while the page stays mounted. */}
      <Tabs
        key={props.tab}
        label="Documents"
        defaultTab={props.tab}
        tabs={[
          { id: "scans", label: "Scans to check", count: props.scans.length, panel: <Scans {...props} /> },
          { id: "outside", label: "Outside offices", panel: <Outside outside={props.outside} onSetOutside={props.onSetOutside} /> },
          { id: "all", label: "All documents", panel: <AllDocuments base={props.base} students={props.students} history={props.history} /> },
        ]}
      />
    </div>
  );
}
