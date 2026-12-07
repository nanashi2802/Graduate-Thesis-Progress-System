// Source: Linear triage, Primer file view (DESIGN.md §7.4 inbox), design/screens/C4.md, C5.md, UX-034, Task R3.3.
// Three regions: the list (300 px), the viewer (flexible), the record (300 px) at laptop. From 640 px to 1023 px the
// record moves under the viewer; on a phone the regions stack. The list holds one link for each item, oldest first.
// The record: the stamp and the name, the Student and the milestone, a 2-step state bar, the actions, a result slot
// and the file details (always shown). The page owns the actions (Verify in a ConfirmDialog, Return in the composer).
import Link from "next/link";
import { PendingMark } from "@/components/patterns/loading/pending-mark";
import type { ReactNode, Ref } from "react";
import { BlockedAction } from "@/components/patterns/blocked-action";
import { Glyph } from "@/components/patterns/glyphs";
import { DocumentStamp, type DocumentState } from "@/components/patterns/status";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Inbox({ label, list, viewer, record }: { label: string; list: ReactNode; viewer: ReactNode; record: ReactNode }) {
  return (
    <section
      aria-label={label}
      data-slot="inbox"
      className={cn(
        "grid min-h-[540px] overflow-hidden rounded-card border border-border bg-card",
        "[grid-template-areas:'list'_'viewer'_'record'] sm:grid-cols-[260px_minmax(0,1fr)] sm:[grid-template-areas:'list_viewer'_'list_record']",
        "lg:grid-cols-[300px_minmax(0,1fr)_300px] lg:[grid-template-areas:'list_viewer_record']",
      )}
    >
      <div data-region="list" className="min-w-0 border-b border-border [grid-area:list] sm:row-span-2 sm:border-r sm:border-b-0 lg:row-span-1">
        {list}
      </div>
      <div data-region="viewer" className="min-w-0 bg-muted [grid-area:viewer]">
        {viewer}
      </div>
      <div data-region="record" className="min-w-0 border-t border-border [grid-area:record] lg:border-t-0 lg:border-l">
        {record}
      </div>
    </section>
  );
}

export type InboxItem = {
  id: string;
  href: string;
  student: string;
  /** Absent when no time is known for the record (C6 sheets). */
  ageDays?: number;
  late?: boolean;
  /** The document stamp. A date request has none (C5). */
  form?: string;
  state?: DocumentState;
  /** One line in place of the stamp, for example the proposed date. */
  detail?: string;
  milestone: string;
};

// A long stamp ("Official receipt · Locked as submitted") wraps inside the list and the record: it never spills.
const STAMP_WRAP = "max-w-full flex-wrap whitespace-normal";

export function InboxList({ label, items, selectedId, empty }: { label: string; items: readonly InboxItem[]; selectedId?: string; empty: ReactNode }) {
  if (items.length === 0) return <div className="p-4 text-sm text-muted-foreground">{empty}</div>;
  const sorted = [...items].sort((a, b) => (b.ageDays ?? 0) - (a.ageDays ?? 0));
  return (
    <ul aria-label={label} className="flex flex-col">
      {sorted.map((i) => {
        const on = i.id === selectedId;
        return (
          <li key={i.id} className="border-b border-border">
            <Link
              href={i.href as never}
              aria-current={on ? "true" : undefined}
              className={cn(
                "relative grid grid-cols-[minmax(0,1fr)_auto] gap-y-1.5 px-4 py-3.5 outline-none transition-colors duration-(--motion-state) hover:bg-muted focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none",
                on && "bg-accent shadow-[inset_3px_0_0_var(--primary)] hover:bg-accent",
              )}
            >
              <span className="min-w-0 break-words text-sm font-medium text-foreground">{i.student}</span>
              {i.ageDays === undefined ? (
                <span />
              ) : (
                <span className={cn("inline-flex items-center gap-0.5 self-center font-mono text-[0.8rem] font-medium", i.late ? "text-tone-pending-fg" : "text-text-secondary")}>
                  {i.late ? <Glyph name="pending" size={16} /> : null}
                  {i.ageDays}d<span className="sr-only">{i.late ? " waiting, late" : " waiting"}</span>
                </span>
              )}
              <span className="col-span-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8rem] text-muted-foreground">
                {i.form && i.state ? <DocumentStamp form={i.form} state={i.state} className={cn(STAMP_WRAP, "gap-x-1 gap-y-0.5 text-[0.8rem]")} /> : null}
                {i.detail ? <span className="text-foreground">{i.detail}</span> : null}
                <span className="truncate">{i.milestone}</span>
              </span>
              <PendingMark />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export type StateStep = { label: string; state: "done" | "current" | "returned" | "todo" };

const STEP_BAR: Record<StateStep["state"], string> = {
  done: "bg-tone-done-fg",
  current: "bg-tone-active-fg",
  returned: "bg-tone-returned-fg",
  todo: "bg-border",
};
const STEP_WORD: Record<StateStep["state"], string> = { done: "done", current: "now", returned: "returned", todo: "not yet" };

/** The 2-step state bar of the record ("Scan uploaded", then "Verified" or "Returned"). Each step has a text label. */
export function StateBar({ steps }: { steps: readonly StateStep[] }) {
  return (
    <ol className="grid gap-1" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
      {steps.map((s) => (
        <li key={s.label} className="flex flex-col gap-1.5">
          <span aria-hidden="true" className={cn("h-1 rounded-full", STEP_BAR[s.state])} />
          <span className={cn("text-[0.8rem] leading-4", s.state === "todo" ? "text-muted-foreground" : "font-medium text-foreground")}>
            {s.label}
            <span className="sr-only">, {STEP_WORD[s.state]}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/**
 * The 2 actions of a record, always 2 and always full width (R7d.12): the maroon one (Verify, Confirm date), then
 * Return. A blocked first action keeps its place and shows its reason (BR-18).
 */
export function InboxActions({
  primaryLabel,
  onPrimary,
  blocked,
  onReturn,
  returnBlocked,
  returnRef,
}: {
  primaryLabel: string;
  onPrimary: () => void;
  /** Why the first action is not possible now (SITEMAP §9 words). */
  blocked?: string;
  onReturn: () => void;
  /** Why a Return is not possible now, for example a verified document (BR-19). */
  returnBlocked?: string;
  /** The composer gives the focus back to Return on "Cancel". */
  returnRef?: Ref<HTMLButtonElement>;
}) {
  return (
    <>
      {blocked ? (
        <BlockedAction reason={blocked} wrapperClassName="w-full" className="w-full">
          {primaryLabel}
        </BlockedAction>
      ) : (
        <Button type="button" className="w-full" onClick={onPrimary}>
          {primaryLabel}
        </Button>
      )}
      {returnBlocked ? (
        <BlockedAction variant="return" reason={returnBlocked} wrapperClassName="w-full" className="w-full">
          <Glyph name="return" size={16} />
          Return
        </BlockedAction>
      ) : (
        <Button ref={returnRef} type="button" variant="return" className="w-full" onClick={onReturn}>
          <Glyph name="return" size={16} />
          Return
        </Button>
      )}
    </>
  );
}

export type FileDetails = { uploadedAt: Date; by: string; sha256: string };

const pht = (d: Date) => d.toLocaleString("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" }) + " PHT";

export function InboxRecord({
  form,
  state,
  name,
  student,
  milestone,
  steps,
  facts,
  actions,
  result,
  details,
}: {
  form?: string;
  state?: DocumentState;
  name: string;
  student: string;
  milestone: string;
  steps?: readonly StateStep[];
  /** What the Coordinator reads or fills before the actions: the saved scores, the room field. */
  facts?: ReactNode;
  /** Verify (maroon) and Return, full width; or the Return composer while the Coordinator writes a reason. */
  actions?: ReactNode;
  /** The on-screen result after Verify or Return (UX-D-04). */
  result?: ReactNode;
  /** Absent when the record is not a stored file. */
  details?: FileDetails;
}) {
  return (
    <div className="flex flex-col gap-5 p-4">
      <div className="flex flex-col gap-1.5">
        {form && state ? <DocumentStamp form={form} state={state} className={STAMP_WRAP} /> : null}
        <h3 className="text-[0.9375rem] leading-6 font-semibold text-foreground">{name}</h3>
        <p className="text-sm text-muted-foreground">
          {student} · {milestone}
        </p>
      </div>
      {steps ? <StateBar steps={steps} /> : null}
      {facts}
      {result ? <div>{result}</div> : null}
      {actions ? <div className="flex flex-col gap-2">{actions}</div> : null}
      {details ? (
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5 border-t border-border pt-4 text-[0.8rem]">
        <dt className="text-muted-foreground">Uploaded</dt>
        <dd>
          <time dateTime={details.uploadedAt.toISOString()} className="font-mono">
            {pht(details.uploadedAt)}
          </time>
        </dd>
        <dt className="text-muted-foreground">By</dt>
        <dd className="truncate">{details.by}</dd>
        <dt className="text-muted-foreground">SHA-256</dt>
        <dd className="font-mono break-all text-muted-foreground">{details.sha256}</dd>
      </dl>
      ) : null}
    </div>
  );
}
