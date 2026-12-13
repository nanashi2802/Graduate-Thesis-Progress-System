// The markup of the Student documents screen (S3, design/screens/S3.md, FR-DOC-01 to 05, FR-DOC-09, FR-DOC-11,
// FR-DOC-12, Task R7a.4). `page.tsx` loads the data and passes it here, with `renderUpload` (the uploader, which calls
// the server actions). /lab renders this view with mock props and a mock uploader.
// This file composes patterns only and imports nothing from src/server except types (IMPLEMENTATION_PLAN.md §2).
// A scan locks on upload; a replacement needs a Return (FR-DOC-03, BR-19). Only the current milestone and degree level (G2).
import type { ReactNode } from "react";
import { BlockedAction } from "@/components/patterns/blocked-action";
import { EmptyState } from "@/components/patterns/empty-state";
import { IdentityLine } from "@/components/patterns/identity-line";
import { InfoPopover } from "@/components/patterns/info-popover";
import { formLabel, type DocumentState } from "@/components/patterns/status";
import { Tabs } from "@/components/patterns/tabs";
import { TaskList, type TaskGroup, type TaskItem } from "@/components/patterns/task-list";
import { buttonVariants } from "@/components/patterns/button";
import { documentGuide } from "@/lib/document-guide";
import { blankFormHref, docAnchor } from "@/lib/forms";
import { cn } from "@/lib/utils";

export const S3_TEXT = {
  locked: "Locked. A replacement needs a Return.",
  verified: "Verified against the paper. No action is needed.",
  copySaved: "The copy is saved. A copy is write-once.",
  advisingHint: "Nobody reviews a copy, and a copy never blocks a step. You cannot replace a copy after the upload.",
  empty: { title: "No documents are due yet.", body: "The forms of your milestone appear here." },
  noHistory: { title: "No history yet.", body: "Each upload, Verify and Return of a document appears here." },
  // Issue #132: who acts next on a form the Student does not upload (BR-18).
  appointment: "The Coordinator uploads this form after each member accepts. Your defense date waits for it.",
  sheets: "The Coordinator uploads one signed sheet for each member after the defense.",
} as const;

// The committee forms (FR-CMT-04) and the evaluation sheets, which C6 keeps on each member's sheet (FR-DEF-08).
const APPOINTMENT_FORMS = ["TDW_05", "TDW_06", "TDW_11"];
const SHEET_FORMS = ["TDW_08", "TDW_10", "TDW_13"];

export type DocRow = {
  id: string;
  formCode: string;
  label: string;
  state: DocumentState;
  /** The template text of who signs the paper, as it is (UX-020). */
  paperSigners: string | null;
  /** The blank form (R4-b A), or null when the item has no TDW form. */
  downloadHref: string | null;
  /** Who uploads: the Student, or another role (a read-only row on S3). */
  upload: { kind: "student" } | { kind: "other"; who: "Adviser" | "Coordinator" };
  /** The Coordinator's last Return reason, word for word, while the row is Returned (D-3). Else null. */
  returnReason: string | null;
};

export type AdvisingRow = { formCode: string; label: string; state: DocumentState };
export type HistoryEntry = { id: string; formCode: string; label: string; events: { at: string; text: string; reason: string | null }[] };

export type DocumentsViewProps = {
  identity: { title: string; degreeLevel: "masters" | "doctoral"; milestone: string } | null;
  rows: DocRow[];
  /** Earlier milestones, read only. */
  completed: { label: string; rows: DocRow[] }[];
  advising: AdvisingRow[];
  /** The uploader for a row the Student can upload now. */
  renderUpload: (row: DocRow | AdvisingRow, kind: "scan" | "copy") => ReactNode;
  /** The History tab (R7a-b A, D-3). Leave it out for a screen with no tabs. */
  history?: HistoryEntry[];
};

const OPEN: readonly DocumentState[] = ["not_started", "prepared", "returned"];

function Download({ row }: { row: Pick<DocRow, "formCode" | "downloadHref"> }) {
  if (!row.downloadHref) return null;
  return (
    // cn() merges the classes, so the outline border wins over the base `border-transparent`.
    <a href={row.downloadHref} download className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-(--row-action-h)")}>
      Download form<span className="sr-only">, {formLabel(row.formCode)}, Word file</span>
    </a>
  );
}

/**
 * The 2 action columns of a row: Download form, then Upload. The columns are fixed, so a long lock reason or upload
 * message never moves a button. The text takes the line under both buttons: the blocked action and the upload form
 * give their parts to this grid (`contents`).
 */
function RowActions({ download, upload }: { download: ReactNode; upload?: ReactNode }) {
  return (
    <div
      data-slot="row-actions"
      className="grid grid-cols-[repeat(2,var(--row-action-w))] items-start gap-x-3 gap-y-1 [&_[data-slot=blocked-action]]:contents [&_[data-slot=blocked-action]>span]:col-span-2 [&_[data-slot=form-feedback]]:col-span-2 [&_form]:contents"
    >
      <div className="col-start-1 grid">{download}</div>
      {upload}
    </div>
  );
}

// The "i" button next to a document name: what the document is and how to process it (FR-DOC-01).
export function DocumentInfo({ formCode, label }: { formCode: string; label: string }) {
  const guide = documentGuide(formCode);
  if (!guide) return null;
  return (
    <InfoPopover label={`About ${formLabel(formCode)}, ${label}`} title={label}>
      <p className="font-mono text-[0.8rem] text-muted-foreground">
        {formLabel(formCode)} · Uploads the scan: {guide.uploads}
      </p>
      <p className="text-foreground">{guide.what}</p>
      <div className="flex flex-col gap-2 border-t border-border pt-3">
        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">How to process it</p>
        <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-foreground marker:text-muted-foreground">
          {guide.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </div>
      {guide.note ? <p className="rounded-control bg-muted px-3 py-2 text-muted-foreground">{guide.note}</p> : null}
    </InfoPopover>
  );
}

const withInfo = (formCode: string, label: string, text: ReactNode = label) => (
  <span className="inline-flex items-center gap-1">
    {text}
    <DocumentInfo formCode={formCode} label={label} />
  </span>
);

function reasonOf(row: DocRow): TaskItem["reason"] {
  if (row.state === "returned" && row.returnReason) return { text: row.returnReason, kind: "returned" };
  if (row.upload.kind === "other") {
    if (APPOINTMENT_FORMS.includes(row.formCode)) return { text: S3_TEXT.appointment, kind: "note" };
    if (SHEET_FORMS.includes(row.formCode)) return { text: S3_TEXT.sheets, kind: "note" };
    return { text: `The ${row.upload.who} uploads this form.`, kind: "note" };
  }
  if (row.paperSigners) return { text: `On paper: ${row.paperSigners}`, kind: "note" };
  return undefined;
}

function currentItem(row: DocRow, renderUpload: DocumentsViewProps["renderUpload"]): TaskItem {
  const mine = row.upload.kind === "student";
  const open = OPEN.includes(row.state);
  return {
    id: row.id,
    // The sheet scans live on C6, not on this record, so its state would stay "Not started" (issue #132).
    stamp: row.upload.kind === "other" && SHEET_FORMS.includes(row.formCode) ? undefined : { kind: "document", form: row.formCode, state: row.state },
    // The anchor lets S6 "Upload evidence" open this page at this row (UX-P-07a owner question).
    label: withInfo(
      row.formCode,
      row.label,
      <span id={docAnchor(row.formCode)} className="scroll-mt-24">
        {row.label}
      </span>,
    ),
    reason: reasonOf(row),
    actions: (
      <RowActions
        download={<Download row={row} />}
        upload={
          mine && open ? (
            renderUpload(row, "scan")
          ) : mine ? (
            <BlockedAction type="button" variant="secondary" size="compact" reason={row.state === "verified" ? S3_TEXT.verified : S3_TEXT.locked}>
              Upload scan
            </BlockedAction>
          ) : null
        }
      />
    ),
  };
}

export function DocumentsView(props: DocumentsViewProps) {
  const current = props.identity ? `This milestone · ${props.identity.milestone}` : "This milestone";
  const groups: TaskGroup[] = [
    {
      label: current,
      items: props.rows.map((r) => currentItem(r, props.renderUpload)),
      empty: <EmptyState title={S3_TEXT.empty.title} body={S3_TEXT.empty.body} />,
    },
  ];
  const done = props.completed.flatMap((m) => m.rows.map((r) => ({ ...r, label: `${m.label} · ${r.label}` })));
  if (done.length > 0) {
    groups.push({
      label: "Completed milestones",
      collapsed: true,
      items: done.map((r) => ({ id: `done-${r.id}`, stamp: { kind: "document", form: r.formCode, state: r.state }, label: r.label })),
    });
  }
  if (props.advising.length > 0) {
    groups.push({
      label: "Advising forms · optional",
      collapsed: true,
      hint: S3_TEXT.advisingHint,
      items: props.advising.map((c) => ({
        id: c.formCode,
        stamp: { kind: "document", form: c.formCode, state: c.state },
        label: withInfo(c.formCode, c.label),
        actions: (
          <RowActions
            download={<Download row={{ formCode: c.formCode, downloadHref: blankFormHref(c.formCode) }} />}
            upload={
              OPEN.includes(c.state) ? (
                props.renderUpload(c, "copy")
              ) : (
                <BlockedAction type="button" variant="secondary" size="compact" reason={S3_TEXT.copySaved}>
                  Upload copy
                </BlockedAction>
              )
            }
          />
        ),
      })),
    });
  }
  const list = <TaskList groups={groups} />;
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <h1 className="font-serif text-2xl font-semibold text-foreground">Documents</h1>
        {props.identity ? <IdentityLine title={props.identity.title} degreeLevel={props.identity.degreeLevel} ownView /> : null}
      </header>
      {props.history ? (
        <Tabs
          label="Documents"
          tabs={[
            { id: "milestone", label: "Documents", panel: list },
            { id: "history", label: "History", panel: <History entries={props.history} /> },
          ]}
        />
      ) : (
        list
      )}
    </div>
  );
}

function History({ entries }: { entries: HistoryEntry[] }) {
  const shown = entries.filter((e) => e.events.length > 0);
  if (shown.length === 0) return <EmptyState title={S3_TEXT.noHistory.title} body={S3_TEXT.noHistory.body} />;
  return (
    <div className="flex flex-col gap-6">
      {shown.map((e) => (
        <section key={e.id} aria-label={`${formLabel(e.formCode)} history`} className="flex flex-col gap-2">
          <h2 className="flex items-baseline gap-3 text-base font-semibold text-foreground">
            <span className="font-mono text-sm">{formLabel(e.formCode)}</span>
            {e.label}
          </h2>
          <ol className="flex flex-col divide-y divide-border border-y border-border">
            {e.events.map((ev, i) => (
              <li key={i} className="grid gap-x-4 gap-y-0.5 py-2 text-sm sm:grid-cols-[13rem_minmax(0,1fr)]">
                <span className="font-mono text-[0.8rem] text-muted-foreground">{ev.at}</span>
                <span className="text-foreground">
                  {ev.text}
                  {ev.reason ? <span className="block max-w-[65ch] text-muted-foreground">Reason: {ev.reason}</span> : null}
                </span>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
