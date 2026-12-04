// `/coordinator/clearance` (C7) (R7d.16): the Students in clearance, then the items of one Student (FR-CLR-01 to
// FR-CLR-04, FR-WFL-07, FR-WFL-10, BR-02). The R7d loader. It goes live as `page.tsx` at R7d.21, after gate 2.
// `clearanceView`, `listStudents`, `readOutsideStatuses` and `checkTransition` are existing calls. `scanInbox` (D-12)
// gives the waiting age, `documentHistory` gives the newest file and `scanUrl` signs it (D-18). A refused role makes no
// data call (`pageContext`, issue #58).
import { setOutsideAction } from "@/app/_lib/outside-actions";
import { scanUrlAction } from "@/app/_lib/scan-actions";
import { isLate, LATE_POLICIES } from "@/components/patterns/kpi-strip/late";
import { formLabel } from "@/components/patterns/status/labels";
import type { DataContext } from "@/server/data/access";
import { clearanceView, type ClearanceRow } from "@/server/data/clearance";
import { documentHistory, scanInbox } from "@/server/data/documents";
import { checkTransition } from "@/server/data/milestones";
import { readOutsideStatuses } from "@/server/data/outside";
import { listStudents, type StudentRow } from "@/server/data/students";
import { pageContext } from "../_lib/action";
import { reviewDocumentAction } from "../documents/actions";
import { closeClearanceAction, verifyItemAction } from "./actions";
import { closeBlock, type ClearanceDetail, type EvidenceRow, type StudentLine } from "./rows";
import { ClearanceView } from "./view";

const DAY_MS = 86_400_000;
const EXT: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" };
const finalOf = (s: StudentRow) => s.milestones.find((m) => m.code === "final")!;

async function lines(ctx: DataContext, students: StudentRow[]): Promise<StudentLine[]> {
  const waiting = await scanInbox(ctx); // Oldest first.
  const now = Date.now();
  return Promise.all(
    students.map(async (s) => {
      const view = await clearanceView(ctx, finalOf(s).id);
      const forms = new Set(view.rows.flatMap((r) => (r.evidence && !r.done ? [r.evidence.formCode] : [])));
      const oldest = waiting.find((w) => w.thesisId === s.thesisId && w.milestone === "final" && forms.has(w.formCode));
      const ageDays = oldest ? Math.max(0, Math.floor((now - oldest.uploadedAt.getTime()) / DAY_MS)) : undefined;
      return {
        thesisId: s.thesisId,
        name: s.studentName,
        done: view.rows.filter((r) => r.done).length,
        total: view.rows.length,
        ageDays,
        late: isLate("clearance", ageDays ?? null, LATE_POLICIES.A),
        cleared: view.status === "CLEARED",
      };
    }),
  );
}

const KINDS = ["final_copy", "conference_cert", "journal_pub"] as const;

async function evidenceRow(ctx: DataContext, student: string, row: ClearanceRow): Promise<EvidenceRow[]> {
  const kind = KINDS.find((k) => k === row.kind);
  if (!kind || !row.evidence) return [];
  const { documentId, formCode, state, returnReason } = row.evidence;
  const newest = documentId ? (await documentHistory(ctx, documentId)).files.at(-1) : undefined;
  const form = formLabel(formCode);
  return [
    {
      kind,
      label: row.label,
      documentId,
      form,
      state,
      returnReason,
      itemDone: row.done,
      // The Student uploads each evidence item (FR-CLR-02). The system keeps no original file name.
      file: newest
        ? { id: newest.id, name: `${form} ${student} v${newest.versionNo}.${EXT[newest.mimeType] ?? "pdf"}`, uploadedAt: newest.uploadedAt, by: student, sha256: newest.sha256 }
        : null,
    },
  ];
}

async function detailOf(ctx: DataContext, s: StudentRow): Promise<ClearanceDetail> {
  const final = finalOf(s);
  const view = await clearanceView(ctx, final.id);
  const cleared = view.status === "CLEARED";
  const [outside, evidence, decision] = await Promise.all([
    readOutsideStatuses(ctx, final.id),
    Promise.all(view.rows.map((r) => evidenceRow(ctx, s.studentName, r))),
    cleared ? null : checkTransition(ctx, final.id, "CLEARED"),
  ]);
  return {
    thesisId: s.thesisId,
    student: s.studentName,
    milestoneId: final.id,
    cleared,
    offices: (["ipmo", "rpo", "copyright"] as const).map((kind) => ({ kind, value: outside[kind] })),
    gate2Done: view.rows.some((r) => r.kind === "gate_2" && r.done),
    evidence: evidence.flat(),
    verifyBlocked: view.status === "FINAL_APPROVED" ? null : "Verify items after Gate 2 is approved.",
    closeBlocked: decision ? closeBlock(view.rows, decision) : null,
  };
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

export default async function Page({ searchParams }: PageProps<"/coordinator/clearance">) {
  const ctx = await pageContext();
  if (!ctx) return null;
  const [all, sp] = await Promise.all([listStudents(ctx), searchParams]);
  const students = all.filter((s) => s.milestones.some((m) => m.code === "final"));
  const chosen = students.find((s) => s.thesisId === one(sp.thesis));
  return (
    <ClearanceView
      base="/coordinator/clearance"
      students={chosen ? [] : await lines(ctx, students)}
      detail={chosen ? await detailOf(ctx, chosen) : null}
      selected={one(sp.item)}
      onVerify={verifyItemAction}
      onReview={reviewDocumentAction}
      onSetOutside={setOutsideAction}
      onClose={closeClearanceAction}
      onScanUrl={scanUrlAction}
    />
  );
}
