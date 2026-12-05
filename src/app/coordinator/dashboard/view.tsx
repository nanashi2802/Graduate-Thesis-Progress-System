"use client";
// The markup of the Coordinator overview (C1, design/screens/C1.md, FR-TRK-04, FR-TRK-05, FR-TRK-06, BR-17, BR-18,
// UX-033, Task R7d.7). `page.tsx` loads `coordinatorOverview` and passes plain data here. /lab renders this view with
// mock props. This file composes patterns only. It imports nothing from src/server except types (IMPLEMENTATION_PLAN.md §2).
// Regions: the KPI strip (a cell filters the queue with ?q=), the action queue grouped by queue, the Students table
// with filter chips (?s=). Late after 5 days (decision R3-a A). Flags are information only (BR-17).
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { EmptyState } from "@/components/patterns/empty-state";
import { FilterChips } from "@/components/patterns/filter-chips";
import { Flag } from "@/components/patterns/flag";
import type { GlyphName } from "@/components/patterns/glyphs";
import { KpiStrip, type KpiItem } from "@/components/patterns/kpi-strip";
import { LATE_POLICIES, isLate, type QueueKind as KpiKind } from "@/components/patterns/kpi-strip/late";
import { QueueTable, TipText, type QueueColumn, type RowAction, type SortState } from "@/components/patterns/queue-table";
import { MilestoneStatusPill, formLabel } from "@/components/patterns/status";
import { buttonVariants } from "@/components/patterns/button";
import type { MilestoneCode, MilestoneStatus, PstDate } from "@/server/domain/milestone";
import type { Residency } from "@/server/domain/residency";
import type { QueueKind } from "@/server/data/overview";
import type { FormCode } from "@/server/data/schema";
import { STUDENT_FILTERS, type StudentFilter } from "./filters";

export const C1_TEXT = {
  emptyQueue: { title: "Nothing waits for you.", body: "Requests appear here when Students and faculty act. Start with the faculty accounts." },
  // R7d.11 live check: with faculty accounts, an empty queue is not the first day, so it names no step.
  emptyQuiet: { title: "Nothing waits for you.", body: "Requests appear here when Students and faculty act." },
  emptyFiltered: { title: "Nothing waits in this queue.", body: "Choose All waiting to see every request." },
  noStudents: { title: "No Students yet.", body: "Create a Student account after the Student is eligible." },
  noMatch: "No Students match this filter.",
  noFinalApprovalScreen: "No screen records the final approval yet.",
  pacing: (target: string) => `Past the target date, ${target}. Information only.`,
  residency: (end: string, daysLeft: number) =>
    daysLeft < 0 ? `Residency ended on ${end}. Information only.` : `Residency ends on ${end}, in ${daysLeft} ${daysLeft === 1 ? "day" : "days"}. Information only.`,
} as const;

export type C1QueueItem = {
  kind: QueueKind;
  thesisId: string;
  milestoneId: string;
  student: string;
  milestone: MilestoneCode;
  /** Scans waiting, for `review_documents`. */
  count: number;
  /** The form the item waits on, or null (D-16). */
  form: FormCode | null;
  attemptId: string | null;
  daysWaiting: number;
};

export type C1Student = {
  thesisId: string;
  student: string;
  adviser: string;
  milestone: MilestoneCode;
  /** The full thesis title, in the tooltip of the name (D-16, G5). */
  title: string | null;
  status: MilestoneStatus;
  targetDate: PstDate | null;
  pacingFlag: boolean;
  residency: Residency | null;
};


export type CoordinatorDashboardViewProps = {
  queue: C1QueueItem[];
  students: C1Student[];
  /** The KPI cell that filters the queue (?q=). */
  selected: KpiKind;
  /** An active Adviser or Panel Member exists. Without one, the empty queue is the first day and names "Add faculty". */
  hasFaculty?: boolean;
  /** The Students chip (?s=). */
  studentFilter: StudentFilter;
  /** The path the KPI cells and the chips link to: the live route, or the lab page with its own query. */
  base: string;
};

const MILESTONE: Record<MilestoneCode, string> = { proposal: "Proposal", pre_final: "Pre-Final", final: "Final" };

/** The six C1 cells (C1.md region 1). Each data queue kind belongs to one cell; "All waiting" holds every item. */
const KPI: { kind: KpiKind; label: string; glyph: GlyphName }[] = [
  { kind: "all", label: "All waiting", glyph: "overview" },
  { kind: "scans", label: "Check scans", glyph: "scan" },
  { kind: "dates", label: "Confirm dates", glyph: "calendar" },
  { kind: "committees", label: "Appoint committees", glyph: "seat" },
  { kind: "defenses", label: "Close defenses", glyph: "defense" },
  { kind: "clearance", label: "Check clearance", glyph: "clear" },
];
const CELL: Record<QueueKind, Exclude<KpiKind, "all">> = {
  review_documents: "scans",
  confirm_date: "dates",
  appoint_committee: "committees",
  close_stage: "defenses",
  certify: "defenses",
  final_approval: "defenses",
  clearance: "clearance",
};
const GROUP_ORDER = KPI.slice(1).map((k) => k.label);
const GROUP_GLYPH = Object.fromEntries(KPI.map((k) => [k.label, k.glyph])) as Record<string, GlyphName>;
const groupOf = (q: C1QueueItem) => KPI.find((k) => k.kind === CELL[q.kind])!.label;

/** The request text of a row: the queue's own words, with the scan count. */
const REQUEST: Record<QueueKind, string> = {
  appoint_committee: "Appoint the Evaluation Committee",
  review_documents: "Check the uploaded scans",
  confirm_date: "Confirm the proposed defense date",
  close_stage: "Close the defense stage",
  certify: "Record the Certification",
  final_approval: "Record the final approval",
  clearance: "Check the clearance items",
};
const request = (q: C1QueueItem) => (q.kind === "review_documents" ? `${REQUEST[q.kind]} · ${q.count} ${q.count === 1 ? "scan" : "scans"}` : REQUEST[q.kind]);

const query = (base: string, key: string, value: string) => `${base}${base.includes("?") ? "&" : "?"}${key}=${value}`;

export function kpiItems(queue: readonly C1QueueItem[], selected: KpiKind, base: string): KpiItem[] {
  return KPI.map((k) => {
    const mine = k.kind === "all" ? queue : queue.filter((q) => CELL[q.kind] === k.kind);
    const oldest = mine.length ? Math.max(...mine.map((q) => q.daysWaiting)) : null;
    return {
      label: k.label,
      count: mine.length,
      oldestDays: oldest,
      late: isLate(k.kind, oldest, LATE_POLICIES.A),
      glyph: k.glyph,
      href: query(base, "q", k.kind),
      selected: k.kind === selected,
    };
  });
}

/** Where each row opens (SITEMAP C3 to C7), with the 1 or 2 word label (C1.md rules). No screen: the reason (BR-18). */
function rowAction(q: C1QueueItem): RowAction {
  switch (q.kind) {
    case "appoint_committee":
      return { label: "Appoint", href: `/coordinator/committees?thesis=${q.thesisId}` };
    case "review_documents":
      return { label: "Check scan", href: `/coordinator/documents?thesis=${q.thesisId}` };
    case "confirm_date":
      return { label: "Confirm date", href: "/coordinator/schedule" };
    case "close_stage":
    case "certify":
      return { label: "Open defense", href: q.attemptId ? `/coordinator/defense/${q.attemptId}` : "/coordinator/schedule" };
    case "final_approval":
      return { label: "Record", reason: C1_TEXT.noFinalApprovalScreen };
    case "clearance":
      return { label: "Check item", href: `/coordinator/clearance?thesis=${q.thesisId}` };
  }
}

const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;
const flip = (s: SortState, key: string): SortState => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: key === "days" ? "desc" : "asc" });

function ActionQueue({ queue, selected, hasFaculty }: { queue: C1QueueItem[]; selected: KpiKind; hasFaculty: boolean }) {
  const [sort, setSort] = useState<SortState>({ key: "days", dir: "desc" });
  const rows = useMemo(() => {
    const mine = selected === "all" ? queue : queue.filter((q) => CELL[q.kind] === selected);
    const sign = sort.dir === "asc" ? 1 : -1;
    return [...mine].sort((a, b) => sign * (sort.key === "days" ? a.daysWaiting - b.daysWaiting : a.student.localeCompare(b.student)));
  }, [queue, selected, sort]);
  const columns: QueueColumn<C1QueueItem>[] = [
    { key: "student", label: "Student", width: "240px", sortable: true, text: (q) => q.student, render: (q) => <span className="font-medium">{q.student}</span> },
    { key: "form", label: "Form", width: "96px", mono: true, text: (q) => (q.form ? formLabel(q.form) : "—") },
    { key: "request", label: "Request", long: true, text: request },
    { key: "milestone", label: "Milestone", width: "110px", hideBelowLaptop: true, text: (q) => MILESTONE[q.milestone] },
    { key: "days", label: "Waiting", width: "96px", sortable: true, mono: true, text: (q) => days(q.daysWaiting) },
  ];
  const filtered = selected !== "all" && queue.length > 0;
  return (
    <QueueTable
      caption="Action queue"
      columns={columns}
      rows={rows}
      rowKey={(q) => `${q.kind}-${q.milestoneId}`}
      density="compact"
      groupBy={{ key: groupOf, glyph: (g) => GROUP_GLYPH[g] ?? "queue", order: GROUP_ORDER, collapsible: true }}
      action={rowAction}
      sort={sort}
      onSort={(k) => setSort((s) => flip(s, k))}
      empty={
        filtered ? (
          <EmptyState title={C1_TEXT.emptyFiltered.title} body={C1_TEXT.emptyFiltered.body} />
        ) : hasFaculty ? (
          <EmptyState title={C1_TEXT.emptyQuiet.title} body={C1_TEXT.emptyQuiet.body} />
        ) : (
          <EmptyState
            title={C1_TEXT.emptyQueue.title}
            body={C1_TEXT.emptyQueue.body}
            action={
              <Link href="/coordinator/users" className={buttonVariants({ variant: "default" })}>
                Add faculty
              </Link>
            }
          />
        )
      }
    />
  );
}

const flagged = (s: C1Student) => s.pacingFlag || (s.residency?.warning ?? false);
const keep = (s: C1Student, f: StudentFilter) => (f === "all" ? true : f === "flagged" ? flagged(s) : s.milestone === f);
const FILTER_LABEL: Record<StudentFilter, string> = { all: "All", proposal: "Proposal", pre_final: "Pre-Final", final: "Final", flagged: "Flagged" };

function Students({ students, filter, base }: { students: C1Student[]; filter: StudentFilter; base: string }) {
  const rows = students.filter((s) => keep(s, filter));
  const columns: QueueColumn<C1Student>[] = [
    {
      key: "student",
      label: "Student",
      width: "220px",
      text: (s) => s.student,
      render: (s) => <span className="font-medium">{s.title ? <TipText text={s.student} tip={s.title} tipLabel="Thesis title" /> : s.student}</span>,
    },
    { key: "adviser", label: "Adviser", long: true, text: (s) => s.adviser },
    { key: "milestone", label: "Milestone", width: "110px", text: (s) => MILESTONE[s.milestone] },
    { key: "status", label: "Status", width: "272px", render: (s) => <MilestoneStatusPill status={s.status} milestone={s.milestone} /> },
    { key: "target", label: "Target", width: "120px", mono: true, hideBelowLaptop: true, text: (s) => s.targetDate ?? "Not set" },
    {
      key: "flags",
      label: "Flags",
      width: "88px",
      text: (s) => (flagged(s) ? "Flagged" : ""),
      render: (s) => (
        <span className="flex items-center gap-1">
          {s.pacingFlag && s.targetDate ? <Flag compact>{C1_TEXT.pacing(s.targetDate)}</Flag> : null}
          {s.residency?.warning ? <Flag compact>{C1_TEXT.residency(s.residency.endDate, s.residency.daysLeft)}</Flag> : null}
        </span>
      ),
    },
  ];
  if (students.length === 0) {
    return (
      <EmptyState
        title={C1_TEXT.noStudents.title}
        body={C1_TEXT.noStudents.body}
        action={
          <Link href="/coordinator/students" className={buttonVariants({ variant: "outline" })}>
            Add a Student
          </Link>
        }
      />
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterChips
          label="Filter the Students"
          chips={STUDENT_FILTERS.map((f) => ({ label: FILTER_LABEL[f], href: query(base, "s", f), current: f === filter, count: students.filter((s) => keep(s, f)).length }))}
        />
        <Link href="/coordinator/students" className={buttonVariants({ variant: "outline" })}>
          Add a Student
        </Link>
      </div>
      <QueueTable caption="Students" columns={columns} rows={rows} rowKey={(s) => s.thesisId} density="compact" empty={<EmptyState title={C1_TEXT.noMatch} />} />
    </div>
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

export function CoordinatorDashboardView({ queue, students, selected, studentFilter, base, hasFaculty = false }: CoordinatorDashboardViewProps) {
  return (
    <div className="flex flex-col gap-10">
      <h1 className="text-2xl font-semibold text-foreground">Overview</h1>
      <KpiStrip items={kpiItems(queue, selected, base)} label="Queues: a count filters the action queue" />
      <Region title="Action queue">
        <ActionQueue queue={queue} selected={selected} hasFaculty={hasFaculty} />
      </Region>
      <Region title="Students">
        <Students students={students} filter={studentFilter} base={base} />
      </Region>
    </div>
  );
}
