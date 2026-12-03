"use client";
// The P1 action queue on the `queue-table` pattern (design/screens/P1.md: the A1 structure, Task R7c.1). A client part
// of the route: the column renders are functions, so they stay on this side. D-9 B (UX-P-07c): no days-waiting column;
// the view orders the rows by the defense date, then the Student name. One action for each row.
import Link from "next/link";
import { BlockedAction } from "@/components/patterns/blocked-action";
import { EmptyState } from "@/components/patterns/empty-state";
import { QueueTable } from "@/components/patterns/queue-table";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type P1QueueRow = {
  id: string;
  student: string;
  milestone: string;
  request: string;
  /** "Gate 1b" (DESIGN.md §8.3), else null. */
  gate: string | null;
  /** The defense start in PHT words, or null. */
  defense: string | null;
  /** R7d.5 (BR-18): a link, a blocked action with its reason, or a note that names the next step. */
  action: { kind: "link"; label: string; href: string } | { kind: "blocked"; label: string; reason: string } | { kind: "note"; text: string };
};

export function PanelQueue({ rows, empty }: { rows: readonly P1QueueRow[]; empty: { title: string; body: string } }) {
  return (
    <QueueTable<P1QueueRow>
      caption="Action queue, by defense date"
      density="comfortable"
      rows={rows}
      rowKey={(r) => r.id}
      empty={<EmptyState title={empty.title} body={empty.body} />}
      columns={[
        { key: "student", label: "Student", width: "220px", text: (r) => `${r.student} · ${r.milestone}` },
        {
          key: "request",
          label: "Request",
          text: (r) => r.request,
          render: (r) => (
            <span className="flex max-w-0 min-w-full items-center gap-2">
              <span className="min-w-0 truncate" title={r.request}>
                {r.request}
              </span>
              {r.gate ? <span className="shrink-0 rounded-stamp border border-border px-1.5 font-mono text-[0.75rem] text-muted-foreground">{r.gate}</span> : null}
            </span>
          ),
        },
        { key: "defense", label: "Defense", width: "240px", mono: true, text: (r) => r.defense ?? "Not scheduled" },
        {
          key: "action",
          label: "Action",
          width: "200px",
          align: "end",
          render: (r) =>
            r.action.kind === "link" ? (
              <Link href={r.action.href as never} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-(--row-action-h) w-44 justify-center")}>
                {r.action.label}
                <span className="sr-only"> of {r.student}</span>
              </Link>
            ) : r.action.kind === "blocked" ? (
              <BlockedAction variant="text" reason={r.action.reason}>
                {r.action.label}
              </BlockedAction>
            ) : (
              <span className="text-sm text-muted-foreground">{r.action.text}</span>
            ),
        },
      ]}
    />
  );
}
