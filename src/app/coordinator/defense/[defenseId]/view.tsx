"use client";
// The markup of the Coordinator defense screen (C6, design/screens/C6.md, FR-DEF-08 to FR-DEF-10, FR-WFL-06,
// FR-REV-13, BR-02, BR-07, BR-12, BR-15, BR-18, BR-19, UX-008, UX-030, Task R7d.15). `page.tsx` loads the data and
// passes it here with the server actions. /lab renders this view with mock props. This file composes patterns only and
// imports nothing from src/server except types.
// Regions: the identity line, the entry tracker, the sheet check on the C4 inbox (Verify = matched, Return = mismatch
// with a reason), the verdict (read only), the Minutes, the revision items, then Close and the Certification.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ScanPane } from "@/app/_components/scan-pane";
import type { ScanLink } from "@/app/_lib/scan-actions";
import { BlockedAction } from "@/components/patterns/blocked-action";
import { ConfirmDialog } from "@/components/patterns/dialog";
import { confirmCopy } from "@/components/patterns/dialog/copy";
import { EmptyState } from "@/components/patterns/empty-state";
import { FormFeedback, type FormFeedbackState } from "@/components/patterns/form-feedback";
import { control, FormField } from "@/components/patterns/form-field";
import { Glyph } from "@/components/patterns/glyphs";
import { IdentityLine } from "@/components/patterns/identity-line";
import { Inbox, InboxActions, InboxList, InboxRecord, type StateStep } from "@/components/patterns/inbox";
import { QueueTable, type QueueColumn } from "@/components/patterns/queue-table";
import { ReturnComposer } from "@/components/patterns/return-composer";
import { StatusPill, type DocumentState } from "@/components/patterns/status";
import { Verdict, VERDICT_LABEL, type VerdictValue } from "@/components/patterns/verdict";
import { Button } from "@/components/patterns/button";
import type { ScanTarget } from "@/server/data/documents";
import { draftNote, minutesDraft } from "./draft";
import { SheetUpload, type ConfirmScan, type RequestScan } from "./sheet-upload";

export const C6_TEXT = {
  noScan: { title: "No sheet scan to check.", body: "Upload the signed scan of a saved sheet above." },
  noSheets: "No sheet is expected. The sheets follow the committee of this defense.",
  unlocked: "The manuscript is unlocked.",
  noReasonSent: "The system does not send this reason to the member. Tell the member.",
  placeholder: "Example: the total on the paper is not the same.",
  noMinutes: "Write the Minutes first.",
} as const;

export type SheetRow = {
  /** Null until the member saves the sheet. */
  entryId: string | null;
  memberId: string;
  name: string;
  actionTaken: VerdictValue | null;
  /** The plain sum of the scores (BR-15: never a grade). */
  total: number | null;
  hasScan: boolean;
  match: "pending" | "matched" | "mismatch";
  /** Why "Verify" is not possible now (BR-18), or null. */
  verifyBlocked: string | null;
  uploadBlocked: string | null;
  /** The comments of the saved sheet, for the Minutes draft. */
  comments: { section: string; body: string }[];
};

type Result = { ok?: string; error?: string };
type Action = (prev: Result, form: FormData) => Promise<Result>;

export type DefenseViewProps = {
  base: string;
  scheduleHref: string;
  identity: { title: string | null; student: string; degreeLevel: "masters" | "doctoral" };
  milestone: string;
  attemptId: string;
  attemptNo: number;
  milestoneId: string;
  when: Date | null;
  room: string | null;
  /** The evaluation form of the milestone, for example "TDW 08". */
  form: string;
  verdict: VerdictValue | null;
  sheets: SheetRow[];
  /** `?sheet=`: the entry in the record. Null: the first sheet that waits. */
  selected: string | null;
  minutes: { body: string; issuedAt: Date } | null;
  minutesBlocked: string | null;
  closed: boolean;
  closeBlocked: string | null;
  /** The step after a closed Proposal (FR-WFL-06). Null when it does not apply. */
  certify: { blocked: string | null } | null;
  /** The revision items form, for "Approved with Revisions" (FR-REV-13). */
  revisions?: ReactNode;
  onVerifySheet: Action;
  onMinutes: Action;
  onClose: Action;
  onCertify: Action;
  onScanUrl: (target: ScanTarget) => Promise<ScanLink>;
  onRequestScan: RequestScan;
  onConfirmScan: ConfirmScan;
  /** Lab only: a still state. */
  initialReturn?: boolean;
};

const pht = (d: Date) => d.toLocaleString("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" });
const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.set(k, v);
  return data;
};
const RESULT_FOCUS = "rounded-card outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";
const LINK = "rounded-stamp text-sm font-medium text-link underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";

const stateOf = (s: SheetRow): DocumentState => (s.match === "matched" ? "verified" : s.match === "mismatch" ? "returned" : "locked_as_submitted");

const checkWord = (s: SheetRow) =>
  s.match === "matched" ? "Verified and locked" : s.match === "mismatch" ? "Mismatch" : s.hasScan ? "Waiting for the check" : "No scan";

function steps(s: SheetRow): StateStep[] {
  if (s.match === "mismatch") {
    return [
      { label: "Returned", state: "returned" },
      { label: "Next: the member corrects the sheet", state: "todo" },
    ];
  }
  return [
    { label: "Scan uploaded", state: "done" },
    { label: "Verified", state: s.match === "matched" ? "done" : "todo" },
  ];
}

/** The check result of this entry, for the scan that was checked. A new upload ends it (FR-DEF-08). */
export function resultFor<T extends { entryId: string; version: number }>(done: T | null, entryId: string, version: number): T | null {
  return done && done.entryId === entryId && done.version === version ? done : null;
}

function SheetCheck(props: DefenseViewProps & { versions: Record<string, number> }) {
  const { base, sheets, selected, form: code, identity, milestone, onVerifySheet, onScanUrl, initialReturn, versions } = props;
  const router = useRouter();
  const [returning, setReturning] = useState<boolean | string>(initialReturn ?? false);
  const [verifying, setVerifying] = useState<SheetRow | null>(null);
  const [done, setDone] = useState<{ entryId: string; version: number; kind: "matched" | "mismatch"; reason?: string; at: Date } | null>(null);
  const returnRef = useRef<HTMLButtonElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (done) resultRef.current?.focus();
  }, [done]);

  const scans = sheets.filter((s): s is SheetRow & { entryId: string } => s.hasScan && s.entryId !== null);
  const shown = scans.find((s) => s.entryId === (selected ?? done?.entryId)) ?? scans.find((s) => s.match === "pending") ?? scans[0] ?? null;
  if (!shown) {
    return (
      <div className="rounded-card border border-border bg-card px-(--cell-pad-x)">
        <EmptyState title={C6_TEXT.noScan.title} body={C6_TEXT.noScan.body} />
      </div>
    );
  }
  const shownDone = resultFor(done, shown.entryId, versions[shown.entryId] ?? 0);
  const composing = returning === true || returning === shown.entryId;
  const asked = (verifying as (SheetRow & { entryId: string }) | null) ?? shown;
  const copy = confirmCopy({ kind: "scanMatches", form: code, student: asked.name });
  const verified = shown.match === "matched" || shownDone?.kind === "matched";
  return (
    <>
      <Inbox
        label="Sheet check"
        list={
          <InboxList
            label="Sheet scans"
            items={scans.map((s) => ({ id: s.entryId, href: `${base}?sheet=${s.entryId}`, student: s.name, form: code, state: stateOf(s), milestone }))}
            selectedId={shown.entryId}
            empty={<EmptyState title={C6_TEXT.noScan.title} body={C6_TEXT.noScan.body} />}
          />
        }
        viewer={
          <div className="p-3">
            <ScanPane
              key={`${shown.entryId}-${versions[shown.entryId] ?? 0}`}
              target={{ evaluationEntryId: shown.entryId }}
              fileName={`${code} ${shown.name} sheet`}
              load={onScanUrl}
            />
          </div>
        }
        record={
          <InboxRecord
            key={shown.entryId}
            form={code}
            state={stateOf(shown)}
            name="Evaluation sheet"
            student={shown.name}
            milestone={`${identity.student}, ${milestone}`}
            steps={steps(shown)}
            facts={
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">
                <dt className="text-muted-foreground">Action Taken</dt>
                <dd className="text-foreground">{shown.actionTaken ? VERDICT_LABEL[shown.actionTaken] : "Not saved"}</dd>
                {shown.total === null ? null : (
                  <>
                    <dt className="text-muted-foreground">Total</dt>
                    <dd className="font-mono tabular-nums text-foreground">{shown.total}</dd>
                  </>
                )}
              </dl>
            }
            result={
              shownDone ? (
                <div ref={resultRef} tabIndex={-1} className={RESULT_FOCUS}>
                  {shownDone.kind === "mismatch" ? (
                    <div role="status" className="flex flex-col gap-1 rounded-card border border-tone-returned-line bg-tone-returned-bg p-3 text-sm">
                      <p className="flex items-center gap-2 font-semibold text-tone-returned-fg">
                        <Glyph name="return" size={16} />
                        Mismatch recorded for {shown.name}
                      </p>
                      <p className="text-foreground">“{shownDone.reason}”</p>
                      <p className="text-muted-foreground">{C6_TEXT.noReasonSent}</p>
                    </div>
                  ) : (
                    <div role="status" className="flex flex-col gap-1 rounded-card border border-tone-done-line bg-tone-done-bg p-3 text-sm">
                      <p className="flex items-center gap-2 font-semibold text-tone-done-fg">
                        <Glyph name="done" size={16} />
                        Verified
                      </p>
                      <p className="font-mono text-[0.8rem] text-muted-foreground">
                        <time dateTime={shownDone.at.toISOString()}>{pht(shownDone.at)} PHT</time> · locked
                      </p>
                    </div>
                  )}
                </div>
              ) : undefined
            }
            actions={
              shownDone || verified ? undefined : composing ? (
                <ReturnComposer
                  placeholder={C6_TEXT.placeholder}
                  onCancel={() => {
                    setReturning(false);
                    requestAnimationFrame(() => returnRef.current?.focus());
                  }}
                  onSend={async (reason) => {
                    const res = await onVerifySheet({}, form({ entryId: shown.entryId, result: "mismatch", reason }));
                    if (res.error) return { error: res.error };
                    setReturning(false);
                    setDone({ entryId: shown.entryId, version: versions[shown.entryId] ?? 0, kind: "mismatch", reason, at: new Date() });
                    router.refresh();
                  }}
                />
              ) : (
                <InboxActions
                  primaryLabel="Verify"
                  blocked={shown.verifyBlocked ?? undefined}
                  onPrimary={() => setVerifying(shown)}
                  onReturn={() => setReturning(shown.entryId)}
                  returnRef={returnRef}
                />
              )
            }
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
          const s = asked;
          const res = await onVerifySheet({}, form({ entryId: s.entryId, result: "matched" }));
          if (res.error) return { error: res.error };
          setDone({ entryId: s.entryId, version: versions[s.entryId] ?? 0, kind: "matched", at: new Date() });
          router.refresh();
        }}
      />
    </>
  );
}

/** One permanent action: the button (blocked with its reason, BR-18), then the confirm dialog (BR-19). */
function Permanent({ label, blocked, copy, variant, run }: { label: string; blocked: string | null; copy: ReturnType<typeof confirmCopy>; variant?: "secondary"; run: () => Promise<Result> }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <>
      {blocked ? (
        <BlockedAction reason={blocked} variant={variant} wrapperClassName="w-fit">
          {label}
        </BlockedAction>
      ) : (
        <Button type="button" variant={variant ? "outline" : "default"} className="w-fit" onClick={() => setOpen(true)}>
          {label}
        </Button>
      )}
      <ConfirmDialog
        {...copy}
        open={open}
        onOpenChange={setOpen}
        onConfirm={async () => {
          const res = await run();
          if (res.error) return { error: res.error };
          router.refresh();
        }}
      />
    </>
  );
}

function Minutes({ minutes, minutesBlocked, attemptId, identity, onMinutes, verdict, sheets }: DefenseViewProps) {
  const id = useId();
  const router = useRouter();
  // The box follows the draft until the Coordinator types. A sheet saved later then still shows.
  const [typed, setBody] = useState<string | null>(null);
  const body = typed ?? minutesDraft(verdict, sheets);
  const [state, setState] = useState<FormFeedbackState>({ status: "idle" });
  const [open, setOpen] = useState(false);
  if (minutes) {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">
          Issued <time dateTime={minutes.issuedAt.toISOString()}>{pht(minutes.issuedAt)} PHT</time>. They cannot change.
        </p>
        <p className="max-w-[72ch] text-base whitespace-pre-wrap text-foreground">{minutes.body}</p>
      </div>
    );
  }
  const copy = confirmCopy({ kind: "issueMinutes", student: identity.student });
  return (
    <div className="flex max-w-[720px] flex-col gap-2">
      <p className="text-sm text-muted-foreground">{draftNote(sheets)}</p>
      <FormField label="Minutes of the defense" id={`${id}-body`} reserve={false}>
        <textarea rows={12} value={body} onChange={(e) => setBody(e.target.value)} className={control.textarea} />
      </FormField>
      <FormFeedback state={state} id={id} lines={2} />
      {minutesBlocked ? (
        <BlockedAction reason={minutesBlocked} variant="secondary" wrapperClassName="w-fit">
          Issue the Minutes
        </BlockedAction>
      ) : (
        <Button
          type="button"
          variant="outline"
          className="w-fit"
          onClick={() => {
            if (!body.trim()) return setState({ status: "error", message: C6_TEXT.noMinutes });
            setState({ status: "idle" });
            setOpen(true);
          }}
        >
          Issue the Minutes
        </Button>
      )}
      <ConfirmDialog
        {...copy}
        open={open}
        onOpenChange={setOpen}
        onConfirm={async () => {
          const res = await onMinutes({}, form({ attemptId, body }));
          if (res.error) return { error: res.error };
          router.refresh();
        }}
      />
    </div>
  );
}

function Region({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="text-lg font-semibold text-foreground">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function DefenseView(props: DefenseViewProps) {
  const { identity, milestone, attemptNo, when, room, sheets, verdict, closed, closeBlocked, certify, revisions, milestoneId, onClose, onCertify } = props;
  const router = useRouter();
  // A new upload keeps the entry id: the version makes the viewer load the new file.
  const [versions, setVersions] = useState<Record<string, number>>({});
  const columns: QueueColumn<SheetRow>[] = [
    { key: "member", label: "Member", text: (s) => s.name, render: (s) => <span className="font-medium">{s.name}</span> },
    { key: "sheet", label: "Sheet", width: "120px", text: (s) => (s.entryId ? "Saved" : "Not saved") },
    { key: "check", label: "Scan and check", width: "200px", text: checkWord },
    {
      key: "upload",
      label: "Signed scan",
      width: "320px",
      render: (s) =>
        s.uploadBlocked || !s.entryId ? (
          <span className="py-2 text-sm whitespace-normal text-muted-foreground">{s.uploadBlocked}</span>
        ) : (
          <SheetUpload
            entryId={s.entryId}
            name={s.name}
            replace={s.hasScan}
            onRequest={props.onRequestScan}
            onConfirm={props.onConfirmScan}
            onUploaded={() => {
              setVersions((v) => ({ ...v, [s.entryId!]: (v[s.entryId!] ?? 0) + 1 }));
              router.refresh();
            }}
          />
        ),
    },
  ];
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <Link href={props.scheduleHref as never} className={`${LINK} w-fit`}>
          Back to the schedule
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold text-foreground">Defense</h1>
          {closed ? <StatusPill tone="done" label="Closed" /> : null}
        </div>
        <IdentityLine title={identity.title ?? "No title yet"} degreeLevel={identity.degreeLevel} student={identity.student} />
        <p className="text-sm text-muted-foreground">
          {milestone} Defense, attempt {attemptNo} · {when ? `${pht(when)} PHT` : "No start time"} · {room ?? "No room"}
        </p>
      </div>

      <Region title="Sheets">
        <QueueTable caption="Sheets" columns={columns} rows={sheets} rowKey={(s) => s.memberId} density="comfortable" empty={<EmptyState title={C6_TEXT.noSheets} />} />
        <SheetCheck {...props} versions={versions} />
      </Region>

      <Region title="Verdict">
        <Verdict
          readOnly
          canRecord={false}
          recorded={verdict}
          members={sheets.map((s) => ({ name: s.name, total: s.total, actionTaken: s.actionTaken, differs: verdict !== null && s.actionTaken !== null && s.actionTaken !== verdict }))}
          updatedAt={null}
          onRefresh={() => router.refresh()}
          onRecord={async () => {}}
        />
      </Region>

      <Region title="Minutes">
        <Minutes {...props} />
      </Region>

      {revisions ? <Region title="Revision items">{revisions}</Region> : null}

      <Region title="Close the stage">
        {closed ? (
          <p className="text-base text-foreground">{C6_TEXT.unlocked}</p>
        ) : (
          <Permanent label="Close stage" blocked={closeBlocked} copy={confirmCopy({ kind: "closeStage", student: identity.student })} run={() => onClose({}, form({ milestoneId }))} />
        )}
        {certify ? (
          <Permanent label="Record the Certification" blocked={certify.blocked} copy={confirmCopy({ kind: "certify", student: identity.student })} run={() => onCertify({}, form({ milestoneId }))} />
        ) : null}
      </Region>
    </div>
  );
}
