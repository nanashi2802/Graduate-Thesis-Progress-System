"use client";
// The A3 "All advisees" overview on the `queue-table` pattern (design/screens/A3.md region 2, FR-SCH-05, FR-SCH-06,
// Task R7b.3). A client part of the route: the column renders are functions, so they stay on this side.
// Each advisee: phase, entries to confirm, last and next meeting, TDW 03 state. The name opens that Student's log.
import Link from "next/link";
import { EmptyState } from "@/components/patterns/empty-state";
import { QueueTable } from "@/components/patterns/queue-table";
import { DocumentStamp, type DocumentState } from "@/components/patterns/status";
import { formatPht, formatPhtDate } from "@/lib/date";

export type OverviewRow = {
  thesisId: string;
  student: string;
  phase: string;
  toConfirm: number;
  lastMeeting: Date | null;
  nextMeeting: Date | null;
  tdw03: DocumentState | null;
};

export function AdviseeOverview({ rows, empty }: { rows: readonly OverviewRow[]; empty: { title: string; body: string } }) {
  return (
    <QueueTable<OverviewRow>
      caption="All advisees"
      density="comfortable"
      rows={rows}
      rowKey={(r) => r.thesisId}
      empty={<EmptyState title={empty.title} body={empty.body} />}
      columns={[
        {
          key: "student",
          label: "Student",
          width: "220px",
          text: (r) => r.student,
          // A3 region 2: a click opens that Student's log. The name is the link, so the table needs no action column.
          render: (r) => (
            <Link href={`?student=${r.thesisId}`} className="font-medium text-link underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring">
              {r.student}
              <span className="sr-only">: open the log</span>
            </Link>
          ),
        },
        { key: "phase", label: "Phase", width: "120px", text: (r) => r.phase },
        { key: "toConfirm", label: "Entries to confirm", width: "160px", mono: true, align: "end", text: (r) => String(r.toConfirm) },
        { key: "last", label: "Last meeting", mono: true, hideBelowLaptop: true, text: (r) => (r.lastMeeting ? formatPhtDate(r.lastMeeting) : "None yet") },
        { key: "next", label: "Next meeting", mono: true, text: (r) => (r.nextMeeting ? formatPht(r.nextMeeting) : "None booked") },
        {
          key: "tdw03",
          label: "TDW 03",
          width: "200px",
          text: (r) => r.tdw03 ?? "No form",
          render: (r) => (r.tdw03 ? <DocumentStamp form="TDW_03" state={r.tdw03} /> : <span className="text-muted-foreground">No form</span>),
        },
      ]}
    />
  );
}
