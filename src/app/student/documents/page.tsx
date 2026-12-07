// `/student/documents` (S3) (R7a.10): the deliverables of the current milestone and the scan upload
// (FR-DOC-01, FR-DOC-03, FR-DOC-12, BR-18, BR-19).
// The data calls are the ones of the live page, plus `studentTracker` (existing, own checks) for the identity line and
// `deliverables` of the earlier milestones (existing). D-3 (UX-P-07a): one `documentHistory` read for each record
// (existing, its own access check) gives the Return reason and the History tab.
import { loadStudentTracker } from "@/app/_lib/dashboards";
import { formatPht } from "@/lib/date";
import { blankFormHref } from "@/lib/forms";
import { getSessionState } from "@/server/auth/session";
import { getDb } from "@/server/data/db";
import { advisingCopies, deliverables, documentHistory, readableMilestones, type AdvisingForm, type Deliverable } from "@/server/data/documents";
import type { DataContext } from "@/server/data/access";
import { ScanUploader } from "./scan-uploader";
import { historyEvents, lastReturnReason } from "./history";
import { DocumentsView, type AdvisingRow, type DocRow, type HistoryEntry } from "./view";

const MILESTONE_LABEL = { proposal: "Proposal", pre_final: "Pre-Final", final: "Final" } as const;
const ADVISING_NAME: Record<AdvisingForm, string> = {
  TDW_01: "Concept Paper Adviser Endorsement Form",
  TDW_04: "Adviser Appointment and Acknowledgement Form",
  TDW_02: "Advising Contract",
};

type Loaded = { row: DocRow; history: HistoryEntry | null };

// D-3: the history of the item's record gives the Return reason word for word (FR-DOC-07, BR-13) and the History tab.
async function rowOf(ctx: DataContext, item: Deliverable): Promise<Loaded> {
  const record = item.records[0];
  const state = record?.state ?? "not_started";
  const events = record ? (await documentHistory(ctx, record.id)).events : [];
  return {
    row: {
      id: item.requiredItemId,
      formCode: item.formCode,
      label: item.label,
      state,
      paperSigners: item.paperSigners,
      downloadHref: blankFormHref(item.formCode),
      upload: item.uploaderRole === "student" ? { kind: "student" } : { kind: "other", who: item.uploaderRole === "adviser" ? "Adviser" : "Coordinator" },
      returnReason: lastReturnReason(state, events),
    },
    history: record ? { id: record.id, formCode: item.formCode, label: item.label, events: historyEvents(events, formatPht) } : null,
  };
}
const loadAll = (ctx: DataContext, items: Deliverable[]) => Promise.all(items.map((i) => rowOf(ctx, i)));

export default async function Page() {
  const state = await getSessionState();
  if (state.status !== "ok") return null; // The portal layout already blocks this case.
  const ctx = { db: getDb(), actor: state.actor };
  const milestones = await readableMilestones(ctx);
  const milestone = milestones.at(-1);
  // FR-DOC-12, D-25: the advising-form copies live on Milestone 1 only.
  const proposal = milestones.find((m) => m.code === "proposal");
  // Issue #97: these 4 groups need only the milestone list, so they run together. Each read keeps its own access check (NFR-01).
  const [current, earlier, copies, t] = await Promise.all([
    milestone ? deliverables(ctx, milestone.id).then((items) => loadAll(ctx, items)) : [],
    Promise.all(
      milestones.slice(0, -1).map(async (m) => ({ label: MILESTONE_LABEL[m.code], loaded: await loadAll(ctx, await deliverables(ctx, m.id)) })),
    ),
    proposal ? advisingCopies(ctx, proposal.id) : [],
    loadStudentTracker(ctx.db, ctx.actor),
  ]);
  const rows = current.map((l) => l.row);
  const completed = earlier.map((m) => ({ label: m.label, rows: m.loaded.map((l) => l.row) }));
  // The newest milestone first in the History tab.
  const history = [current, ...earlier.map((m) => m.loaded).reverse()].flat().flatMap((l) => (l.history ? [l.history] : []));

  return (
    <DocumentsView
      identity={t && milestone ? { title: t.identity.title ?? "Your thesis", degreeLevel: t.identity.degreeLevel, milestone: MILESTONE_LABEL[milestone.code] } : null}
      rows={rows}
      completed={completed.filter((m) => m.rows.length > 0)}
      history={history}
      advising={copies.map((c) => ({ formCode: c.formCode, label: ADVISING_NAME[c.formCode], state: c.state }))}
      renderUpload={(row, kind) =>
        kind === "copy" ? (
          <ScanUploader advisingForm={(row as AdvisingRow).formCode as AdvisingForm} label={`copy of ${(row as AdvisingRow).formCode.replace("_", " ")}`} />
        ) : milestone ? (
          <ScanUploader milestoneId={milestone.id} requiredItemId={(row as DocRow).id} label={row.state === "returned" ? "new scan" : "scan"} />
        ) : null
      }
    />
  );
}
