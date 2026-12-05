// The data of the C4 screen as the view shows it (R7d.13, design/screens/C4.md). Plain data and pure functions: the
// server loader and the tests call them. Nothing here reads the database.
import { isLate, LATE_POLICIES } from "@/components/patterns/kpi-strip/late";
import { formLabel } from "@/components/patterns/status/labels";
import type { WaitingScan } from "@/server/data/documents";
import type { OutsideStatuses } from "@/server/data/outside";
import type { OutsideKind } from "@/server/data/schema";
import type { MilestoneCode } from "@/server/domain/milestone";

export const MILESTONE_LABEL: Record<MilestoneCode, string> = { proposal: "Proposal", pre_final: "Pre-Final", final: "Final" };

export type C4Scan = {
  /** The document record. The list link and the review action use it. */
  id: string;
  /** The newest file: `scanUrl` signs its key (D-18). */
  fileId: string;
  form: string;
  name: string;
  student: string;
  milestone: string;
  state: "scan_uploaded" | "locked_as_submitted";
  ageDays: number;
  late: boolean;
  fileName: string;
  uploadedAt: Date;
  by: string;
  sha256: string;
};

const DAY_MS = 86_400_000;
const EXT: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" };

export function toScan(r: WaitingScan, now: Date): C4Scan {
  // The same age rule as the C1 queue. Late after 5 days (R3-a A).
  const ageDays = Math.max(0, Math.floor((now.getTime() - r.uploadedAt.getTime()) / DAY_MS));
  const form = formLabel(r.formCode);
  return {
    id: r.documentId,
    fileId: r.fileId,
    form,
    name: r.label ?? form,
    student: r.studentName,
    milestone: MILESTONE_LABEL[r.milestone],
    state: r.state as C4Scan["state"],
    ageDays,
    late: isLate("scans", ageDays, LATE_POLICIES.A),
    // The system keeps no original file name: the bar names the form, the Student and the version.
    fileName: `${form} ${r.studentName} v${r.versionNo}.${EXT[r.mimeType] ?? "pdf"}`,
    uploadedAt: r.uploadedAt,
    by: r.uploadedByName,
    sha256: r.sha256,
  };
}

/** One office of one Student. `current`: the Coordinator sets it now. Null: a blank cell, "not yet". */
export type OutsideCell = { current: boolean; value: string } | null;
export type OutsideCells = Record<OutsideKind, OutsideCell>;

// The milestone that reads each office (the checklist, the gates and clearance): Ethics at Proposal, IPMO from
// Pre-Final, RPO and copyright at Final.
const CURRENT: Record<MilestoneCode, readonly OutsideKind[]> = {
  proposal: ["ethics"],
  pre_final: ["ipmo"],
  final: ["ipmo", "rpo", "copyright"],
};

/** `proposal`: the statuses of the Proposal milestone. `current`: the statuses of the Student's newest milestone. */
export function outsideCells(milestone: MilestoneCode, proposal: OutsideStatuses, current: OutsideStatuses): OutsideCells {
  const now = (k: OutsideKind): OutsideCell => (CURRENT[milestone].includes(k) ? { current: true, value: current[k] } : null);
  const past = milestone !== "proposal" && proposal.ethics !== "NOT_SUBMITTED" ? { current: false, value: proposal.ethics } : null;
  return { ethics: now("ethics") ?? past, ipmo: now("ipmo"), rpo: now("rpo"), copyright: now("copyright") };
}

export type OutsideRow = { milestoneId: string; student: string; milestone: string; cells: OutsideCells };

export type HistoryRow = { id: string; form: string; name: string; milestone: string; state: string; files: number; events: string[] };
export type StudentHistory = { thesisId: string; student: string; rows: HistoryRow[] };
