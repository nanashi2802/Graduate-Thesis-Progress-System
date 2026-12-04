// The markup of the Panel Member dashboard (P1, design/screens/P1.md, FR-TRK-03, FR-REV-09, BR-08, BR-17, BR-18,
// BR-21, Task R7c.1). `page.tsx` loads the data and passes it here. /lab renders this view with mock props. This file
// composes patterns and the route's own parts. It imports nothing from src/server except types (IMPLEMENTATION_PLAN.md §2).
// The A1 structure (P1 regions): the action queue first, then one row for each assignment. D-9 B: the queue is ordered
// by the defense date, then the Student name. D-10 A: the defense date stays after the close (UX-028). Times in PHT.
import Link from "next/link";
import type { ReactNode } from "react";
import { BlockedAction } from "@/components/patterns/blocked-action";
import { EmptyState } from "@/components/patterns/empty-state";
import { MilestoneStatusPill, StatusPill } from "@/components/patterns/status";
import { formatPht } from "@/lib/date";
import type { MilestoneCode, MilestoneStatus } from "@/server/domain/milestone";
import { PanelQueue, type P1QueueRow } from "./queue";

export const P1_TEXT = {
  none: { title: "No assignments yet.", body: "The Coordinator appoints Panel Members after Gate 1a." },
  noQueue: { title: "Nothing is due from you now.", body: "A request appears here when a gate, a sheet or a verdict waits for you." },
  locked: "Locked until the appointment form and your NDA are recorded.",
  ended: "Access to the manuscript has ended.",
  /** R7d.5: the queue action when the row has no link. */
  answer: "Answer the Coordinator",
  noManuscript: "No manuscript yet.",
  noDefense: "No defense yet.",
} as const;

const MILESTONE: Record<MilestoneCode, string> = { proposal: "Proposal", pre_final: "Pre-Final", final: "Final" };
const DESIGNATION = { none: "Panel Member", lead_panel_member: "Lead Panel Member", panel_chair: "Panel Chair" } as const;

export type P1Assignment = {
  milestoneId: string;
  student: string;
  milestone: MilestoneCode;
  status: MilestoneStatus;
  designation: keyof typeof DESIGNATION;
  isSubstitute: boolean;
  prId: string | null;
  /** The open attempt, else the last closed one (D-10), for the Defense Day link. */
  attemptId: string | null;
  /** BR-08: open after the verified form and the member's own verified NDA. `ended`: BR-21. `reason`: the data layer's. */
  access: { open: true } | { open: false; ended: boolean; reason: string };
  /** One sentence from the data layer, or null when nothing is due. */
  actionRequired: string | null;
  defense: { startsAt: Date; roomOrLink: string | null; status: "scheduled" | "held" | "closed" } | null;
};

export type PanelDashboardViewProps = { assignments: P1Assignment[] };

/** D-9 B: the rows with an action, by the defense date (none last), then the Student name. */
export function queueOrder(rows: readonly P1Assignment[]): P1Assignment[] {
  const t = (a: P1Assignment) => a.defense?.startsAt.getTime() ?? Number.POSITIVE_INFINITY;
  return rows.filter((a) => a.actionRequired !== null).sort((a, b) => t(a) - t(b) || a.student.localeCompare(b.student));
}

function queueRow(a: P1Assignment): P1QueueRow {
  const text = a.actionRequired ?? "";
  const gate = /\(Gate 1b\)/.test(text) ? "Gate 1b" : null;
  return { id: a.milestoneId, student: a.student, milestone: MILESTONE[a.milestone], request: text.replace(" (Gate 1b)", ""), gate, defense: a.defense ? formatPht(a.defense.startsAt) : null, action: queueAction(a, text, gate) };
}

/** R7d.5 (BR-08, BR-18, BR-21): the row's true next step. A locked manuscript is a blocked action with its reason. */
function queueAction(a: P1Assignment, text: string, gate: string | null): P1QueueRow["action"] {
  if (gate) {
    if (!a.prId) return { kind: "note", text: P1_TEXT.noManuscript };
    if (!a.access.open) return { kind: "blocked", label: "Open the manuscript", reason: a.access.reason };
    return { kind: "link", label: "Open the manuscript", href: `/panel/pr/${a.prId}` };
  }
  if (/sheet|verdict/.test(text)) {
    if (!a.attemptId) return { kind: "note", text: P1_TEXT.noDefense };
    return { kind: "link", label: "Open Defense Day", href: `/panel/defense/${a.attemptId}` };
  }
  return { kind: "note", text: P1_TEXT.answer };
}

const defenseFact = (d: P1Assignment["defense"]) => (d ? `${d.status === "scheduled" ? "Defense" : "Defense held"} ${formatPht(d.startsAt)}` : "Defense not scheduled");
const LINK = "text-sm font-medium text-link underline-offset-4 hover:underline";

function AssignmentRow({ a }: { a: P1Assignment }) {
  const role = a.isSubstitute ? "Substitute" : DESIGNATION[a.designation];
  return (
    <li className="flex flex-col gap-3 py-4 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
      <div className="flex min-w-0 flex-col gap-2">
        <p className="flex flex-wrap items-center gap-3">
          <span className="text-base font-semibold text-foreground">{a.student}</span>
          <MilestoneStatusPill status={a.status} milestone={a.milestone} />
          {a.access.open ? null : <StatusPill tone="locked" label={a.access.ended ? P1_TEXT.ended : P1_TEXT.locked} />}
        </p>
        <p className="text-sm text-muted-foreground">
          {MILESTONE[a.milestone]} · {role} · {defenseFact(a.defense)}
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap items-start gap-x-2 gap-y-1">
        {!a.prId ? (
          <span className="text-sm text-muted-foreground">No manuscript yet</span>
        ) : !a.access.open && a.access.ended ? null : a.access.open ? (
          <Link href={`/panel/pr/${a.prId}`} className={LINK}>
            Open the manuscript<span className="sr-only"> of {a.student}</span>
          </Link>
        ) : (
          <BlockedAction variant="text" reason={a.access.reason}>
            Open the manuscript
          </BlockedAction>
        )}
        {a.attemptId ? (
          <>
            {/* The dot only between two links; an ended access shows the Defense Day link alone (the pill says why). */}
            <span aria-hidden="true" className={a.access.open ? "text-sm text-muted-foreground" : "hidden"}>
              ·
            </span>
            <Link href={`/panel/defense/${a.attemptId}`} className={LINK}>
              Defense Day<span className="sr-only"> of {a.student}</span>
            </Link>
          </>
        ) : null}
      </div>
    </li>
  );
}

function Region({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      {children}
    </section>
  );
}

export function PanelDashboardView({ assignments }: PanelDashboardViewProps) {
  const queue = queueOrder(assignments);
  return (
    <div className="flex flex-col gap-10">
      <h1 className="text-2xl font-semibold text-foreground">Assignments</h1>
      <Region title={`Action queue · ${queue.length}`}>
        <PanelQueue rows={queue.map(queueRow)} empty={P1_TEXT.noQueue} />
      </Region>
      <Region title="Your assignments">
        {assignments.length === 0 ? (
          <EmptyState title={P1_TEXT.none.title} body={P1_TEXT.none.body} />
        ) : (
          <ul className="flex flex-col divide-y divide-border border-y border-border">
            {assignments.map((a) => (
              <AssignmentRow key={a.milestoneId} a={a} />
            ))}
          </ul>
        )}
      </Region>
    </div>
  );
}
