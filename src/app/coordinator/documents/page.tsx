// `/coordinator/documents` (C4) (R7d.13): the scan inbox, the outside offices and all documents (FR-DOC-06, FR-DOC-07,
// FR-DOC-11, FR-WFL-10, BR-13, BR-19). The R7d loader, live since R7d.21 (gate 2 approved 5 Dec 2026).
// `?thesis=` (the C1 queue link) starts the inbox on the oldest scan of that Student.
// The new read is `scanInbox` (D-12); the scan link is `scanUrl` (D-18). The other calls and both actions are the old
// page's. A refused role makes no data call (`pageContext`, issue #58); the data layer checks the role again (NFR-01).
import { documentHistoryLabel } from "@/components/status";
import { setOutsideAction } from "@/app/_lib/outside-actions";
import { scanUrlAction } from "@/app/_lib/scan-actions";
import type { DataContext } from "@/server/data/access";
import { deliverables, documentHistory, scanInbox } from "@/server/data/documents";
import { readOutsideStatuses } from "@/server/data/outside";
import { listStudents, type StudentRow } from "@/server/data/students";
import type { MilestoneCode } from "@/server/domain/milestone";
import { pageContext } from "../_lib/action";
import { reviewDocumentAction } from "./actions";
import { MILESTONE_LABEL, outsideCells, toScan, type OutsideRow, type StudentHistory } from "./inbox";
import { DocumentsView } from "./view";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

// One row for each Student: their newest milestone, and Ethics from the Proposal milestone.
async function outsideRow(ctx: DataContext, s: StudentRow): Promise<OutsideRow[]> {
  const latest = s.milestones.at(-1);
  if (!latest) return [];
  const proposal = s.milestones.find((m) => m.code === "proposal") ?? latest;
  const current = await readOutsideStatuses(ctx, latest.id);
  const first = proposal.id === latest.id ? current : await readOutsideStatuses(ctx, proposal.id);
  const code = latest.code as MilestoneCode;
  return [{ milestoneId: latest.id, student: s.studentName, milestone: MILESTONE_LABEL[code], cells: outsideCells(code, first, current) }];
}

// One read for each record, for the one chosen Student (FR-DOC-11).
async function historyOf(ctx: DataContext, s: StudentRow): Promise<StudentHistory> {
  const rows = await Promise.all(
    s.milestones.map(async (m) => {
      const records = (await deliverables(ctx, m.id)).flatMap((d) => d.records.map((r) => ({ d, r })));
      return Promise.all(
        records.map(async ({ d, r }) => {
          const h = await documentHistory(ctx, r.id);
          return {
            id: r.id,
            form: d.formCode,
            name: d.label,
            milestone: MILESTONE_LABEL[m.code as MilestoneCode],
            state: r.state,
            files: h.files.length,
            events: h.events.map((e) => `${documentHistoryLabel(e.fromState)} → ${documentHistoryLabel(e.toState)}${e.reason ? ` · ${e.reason}` : ""}`),
          };
        }),
      );
    }),
  );
  return { thesisId: s.thesisId, student: s.studentName, rows: rows.flat() };
}

export default async function Page({ searchParams }: PageProps<"/coordinator/documents">) {
  const ctx = await pageContext();
  if (!ctx) return null;
  const [scans, students, sp] = await Promise.all([scanInbox(ctx), listStudents(ctx), searchParams]);
  const tab = one(sp.tab);
  const thesis = one(sp.thesis);
  const chosen = students.find((s) => s.thesisId === thesis);
  const [outside, history] = await Promise.all([
    Promise.all(students.map((s) => outsideRow(ctx, s))),
    chosen ? historyOf(ctx, chosen) : null,
  ]);
  const now = new Date();
  return (
    <DocumentsView
      base="/coordinator/documents"
      tab={tab === "outside" || tab === "all" ? tab : "scans"}
      scans={scans.map((r) => toScan(r, now))}
      selected={one(sp.scan)}
      first={scans.find((r) => r.thesisId === thesis)?.documentId ?? null}
      outside={outside.flat()}
      students={students.map((s) => ({ thesisId: s.thesisId, name: s.studentName }))}
      history={history}
      onReview={reviewDocumentAction}
      onSetOutside={setOutsideAction}
      onScanUrl={scanUrlAction}
    />
  );
}
