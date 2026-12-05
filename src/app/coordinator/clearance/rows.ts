// The data of the C7 screen as the view shows it (R7d.16, design/screens/C7.md). Plain data and pure functions: the
// server loader and the tests call them. Nothing here reads the database.
import type { DocumentState } from "@/components/patterns/status";

export type StudentLine = {
  thesisId: string;
  name: string;
  done: number;
  total: number;
  /** Days that the oldest evidence scan waits for the Coordinator. Absent when none waits. */
  ageDays?: number;
  late: boolean;
  cleared: boolean;
};

export type EvidenceRow = {
  kind: "final_copy" | "conference_cert" | "journal_pub";
  label: string;
  documentId: string | null;
  form: string;
  state: DocumentState;
  /** The Coordinator's last Return reason, word for word. */
  returnReason: string | null;
  /** The clearance item is verified. It stays (BR-19). */
  itemDone: boolean;
  file: { id: string; name: string; uploadedAt: Date; by: string; sha256: string } | null;
};

export type ClearanceDetail = {
  thesisId: string;
  student: string;
  milestoneId: string;
  cleared: boolean;
  offices: { kind: "ipmo" | "rpo" | "copyright"; value: string }[];
  gate2Done: boolean;
  evidence: EvidenceRow[];
  /** Why no item can be verified now, or null (the milestone is not FINAL_APPROVED). */
  verifyBlocked: string | null;
  /** Why "Record cleared" is not possible now (BR-18), or null. */
  closeBlocked: string | null;
};

export const INCOMPLETE = "A clearance item is incomplete.";
const NO_EVIDENCE = "The Student has not uploaded the evidence for this item yet.";

/** The tick "the final copy matches" belongs to one file (FR-CLR-03). */
export const matchChecked = (checkedFileId: string | null, file: { id: string } | null): boolean => file !== null && checkedFileId === file.id;

/** An open item first, else the data layer's own reason. */
export function closeBlock(items: readonly { done: boolean }[], decision: { ok: boolean; reason?: string }): string | null {
  if (items.some((i) => !i.done)) return INCOMPLETE;
  return decision.ok ? null : (decision.reason ?? null);
}

/** Why "Verify" and "Return" are not possible for one evidence row (BR-18). The data layer checks again. */
export function evidenceBlocks(e: EvidenceRow, gateBlock: string | null, matches: boolean): { verify: string | null; return: string | null } {
  if (!e.documentId || e.state === "not_started" || e.state === "prepared") return { verify: NO_EVIDENCE, return: NO_EVIDENCE };
  if (e.state === "returned") return { verify: "The evidence is returned. The Student uploads a new scan.", return: "This scan is returned already." };
  return {
    verify: gateBlock ?? (e.kind === "final_copy" && !matches ? "Check the final copy against the approved manuscript first." : null),
    return: e.state === "verified" ? "A verified document cannot be returned." : null,
  };
}
