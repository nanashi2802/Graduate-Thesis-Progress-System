// The markup of the Student clearance screen (S6, design/screens/S6.md, FR-CLR-01, FR-CLR-02, Task R7a.7).
// `page.tsx` loads the data and passes it here. /lab renders this view with mock props.
// This file composes patterns only and imports nothing from src/server except types (IMPLEMENTATION_PLAN.md §2).
// The Coordinator verifies each item; the Student has no verify control. R7a-c A: an item that needs evidence links to
// its row on the Documents page, where the upload stays (one upload place, no new data path).
import Link from "next/link";
import { EmptyState } from "@/components/patterns/empty-state";
import { IdentityLine } from "@/components/patterns/identity-line";
import { StatusPill, type DocumentState } from "@/components/patterns/status";
import { TaskList, type TaskItem, type TaskStamp } from "@/components/patterns/task-list";
import { docAnchor } from "@/lib/forms";

export const S6_TEXT = {
  closed: { title: "Clearance opens after the Final Defense.", body: "Your checklist appears here." },
  coordinatorVerifies: "The Coordinator verifies each item, then closes your thesis as Cleared.",
  fromRecord: "This item follows its own record.",
  waitVerify: "The Coordinator checks the evidence.",
} as const;

export type ClearanceItemView = {
  kind: string;
  label: string;
  done: boolean;
  /** An outside chip (IPMO, RPO, copyright), a document stamp (evidence, D-2) or a status pill (Gate 2). */
  stamp: TaskStamp;
  /** Data addition D-2 (approved 28 Nov 2026): the evidence state and the Return reason, word for word. */
  evidence: { state: DocumentState; returnReason: string | null } | null;
};

export type ClearanceViewProps = {
  identity: { title: string; degreeLevel: "masters" | "doctoral" } | null;
  /** False before Milestone 3 (FR-CLR-01). */
  open: boolean;
  cleared: boolean;
  items: ClearanceItemView[];
  documentsHref: string;
};

const LINK = "text-sm font-medium text-link underline-offset-4 hover:underline";
const NEEDS_UPLOAD: readonly DocumentState[] = ["not_started", "prepared", "returned"];

function itemOf(i: ClearanceItemView, documentsHref: string): TaskItem {
  let reason: TaskItem["reason"];
  let action = false;
  if (i.evidence) {
    if (i.evidence.state === "returned" && i.evidence.returnReason) reason = { text: i.evidence.returnReason, kind: "returned" };
    // An item that waits for the upload has the "Upload evidence" link only: a rule is said once (DESIGN.md §2.1).
    else if (!i.done && !NEEDS_UPLOAD.includes(i.evidence.state)) reason = { text: S6_TEXT.waitVerify, kind: "note" };
    action = !i.done && NEEDS_UPLOAD.includes(i.evidence.state);
  } else if (!i.done) {
    reason = { text: S6_TEXT.fromRecord, kind: "note" };
  }
  return {
    id: i.kind,
    stamp: i.stamp,
    label: i.label,
    reason,
    actions: action ? (
      <Link className={LINK} href={i.stamp.kind === "document" ? `${documentsHref}#${docAnchor(i.stamp.form)}` : documentsHref}>
        Upload evidence<span className="sr-only">: {i.label}</span>
      </Link>
    ) : undefined,
  };
}

export function ClearanceView({ identity, open, cleared, items, documentsHref }: ClearanceViewProps) {
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-serif text-2xl font-semibold text-foreground">Clearance</h1>
          {cleared ? <StatusPill tone="achieved" label="Cleared" /> : null}
        </div>
        {identity ? <IdentityLine title={identity.title} degreeLevel={identity.degreeLevel} ownView /> : null}
      </header>
      {!open ? (
        <EmptyState title={S6_TEXT.closed.title} body={S6_TEXT.closed.body} />
      ) : (
        <>
          <TaskList groups={[{ label: "Clearance items", items: items.map((i) => itemOf(i, documentsHref)) }]} />
          <section aria-label="Exit checklist" className="flex flex-col gap-2 border-t border-border pt-6">
            <h2 className="text-lg font-semibold text-foreground">Exit checklist</h2>
            <p className="max-w-[65ch] text-base text-foreground">{S6_TEXT.coordinatorVerifies}</p>
            <p className="text-sm text-muted-foreground">
              <span className="font-mono tabular-nums">
                {items.filter((i) => i.done).length} of {items.length}
              </span>{" "}
              items done.
            </p>
          </section>
        </>
      )}
    </div>
  );
}
