"use client";
// The A1 action queue on the `queue-table` pattern (design/screens/A1.md region 1, FR-TRK-02, FR-REV-09, Task R7b.1).
// A client part of the route: the column renders are functions, so they stay on this side. The view passes plain rows
// and, for the rows whose action is a form (data gathering, TDW 03), that form as an element.
// Oldest on top (the page sorts). A late item (more than 5 days) is amber with the word "late", never red (A1 states).
import type { ReactNode } from "react";
import { EmptyState } from "@/components/patterns/empty-state";
import Link from "next/link";
import { QueueTable } from "@/components/patterns/queue-table";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type QueueRowView = {
  id: string;
  student: string;
  /** "Proposal", "Pre-Final", "Final", or null for a consultation request. */
  milestone: string | null;
  request: string;
  /** "Gate 1a" or "Gate 1b" (DESIGN.md §8.3), else null. */
  gate: string | null;
  daysWaiting: number;
  /** A link action, or null when the row's action is a form (`control`). Both show in the Action column. */
  link: { label: string; href: string } | null;
  /** The form of the row (approve data gathering, the TDW 03 upload). */
  control?: ReactNode;
};

/** More than this many days waiting is late (IMPLEMENTATION_PLAN.md R7b.1: late in `pending` amber after 5 days). */
export const LATE_AFTER_DAYS = 5;

/**
 * UX-P-07b feedback (owner): every button of the queue has one width, the links and the row forms alike. 176 px fits
 * the longest label ("Approve data gathering") at the row size; the pattern's 132 px (`--row-action-w`) does not.
 */
const ACTION_W = "w-44"; // Also written out as `[&_button]:w-44` on the form cell (Tailwind reads whole class names).

const days = (n: number) => (n === 1 ? "1 day" : `${n} days`);

export function ActionQueue({ rows, empty }: { rows: readonly QueueRowView[]; empty: { title: string; body: string } }) {
  return (
    <QueueTable<QueueRowView>
      caption="Action queue, oldest first"
      density="comfortable"
      rows={rows}
      rowKey={(r) => r.id}
      empty={<EmptyState title={empty.title} body={empty.body} />}
      columns={[
        { key: "student", label: "Student", width: "220px", text: (r) => (r.milestone ? `${r.student} · ${r.milestone}` : r.student) },
        {
          key: "request",
          label: "Request",
          text: (r) => r.request,
          // UX-P-07b feedback 2: the gate tag stays at the right of the text on one line; a long request is cut with
          // an ellipsis, and the full text is in `title` and stays in the DOM for screen readers.
          render: (r) => (
            // `max-w-0 min-w-full`: the cell content takes no width of its own, so the column shares what is left.
            <span className="flex max-w-0 min-w-full items-center gap-2">
              <span className="min-w-0 truncate" title={r.request}>
                {r.request}
              </span>
              {r.gate ? <span className="shrink-0 rounded-stamp border border-border px-1.5 font-mono text-[0.75rem] text-muted-foreground">{r.gate}</span> : null}
            </span>
          ),
        },
        {
          key: "waiting",
          label: "Waiting",
          width: "140px",
          mono: true,
          text: (r) => (r.daysWaiting > LATE_AFTER_DAYS ? `${days(r.daysWaiting)} · late` : days(r.daysWaiting)),
          render: (r) => (
            <span className={cn(r.daysWaiting > LATE_AFTER_DAYS && "font-medium text-tone-pending-fg")}>
              {r.daysWaiting > LATE_AFTER_DAYS ? `${days(r.daysWaiting)} · late` : days(r.daysWaiting)}
            </span>
          ),
        },
        {
          // UX-P-07b feedback (owner): every action of the queue sits in this one column at the right, the links and
          // the row forms (approve data gathering, the TDW 03 upload) alike.
          key: "action",
          label: "Action",
          width: "220px",
          align: "end",
          render: (r) =>
            r.link ? (
              <Link href={r.link.href as never} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-(--row-action-h) justify-center", ACTION_W)}>
                {r.link.label}
              </Link>
            ) : (
              // UX-P-07b feedback 2: the button sits at the middle of the row. The form keeps its 2-line message slot
              // under the button (UX-D-16), so an empty space of the same height (h-10, gap-1) sits above it.
              <div className="flex flex-col items-end gap-1 py-1 [&_form]:items-end [&_button]:h-(--row-action-h) [&_button]:w-44">
                <span aria-hidden="true" className="h-10" />
                {r.control ?? null}
              </div>
            ),
        },
      ]}
    />
  );
}
