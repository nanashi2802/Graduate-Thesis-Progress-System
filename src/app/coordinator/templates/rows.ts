// The data of the C8 screen as the view shows it (R7d.18, design/screens/C8.md). Plain data and pure functions.
export type TemplateCode = "proposal" | "pre_final" | "final";

export type TemplateValues = {
  minNoticeDays: number;
  printedCopiesDueDays: number;
  panelSizeMasters: number;
  panelSizeDoctoral: number;
  printedCopiesMasters: number;
  printedCopiesDoctoral: number;
  reviewerWaitDays: number | null;
  /** FR-TRK-06: null is Off. Only the Proposal value counts. */
  adviseeLimit: number | null;
};

export type TemplateRow = {
  code: TemplateCode;
  name: string;
  versionNo: number;
  /** The open milestones of this type. Each keeps the version it started with (FR-TPL-04). */
  open: number;
  values: TemplateValues;
  items: { id: string; form: string; label: string; signers: string | null; uploader: string; forDate: boolean }[];
  rubric: { code: string; label: string; weightPct: number }[];
  targets: { milestoneId: string; student: string; date: string | null }[];
};

/**
 * Why the weights cannot be saved, or null (FR-TPL-03). The words are those of `rubricProblem` in the data layer, which
 * checks again; a test holds the 2 equal.
 */
export function weightsProblem(weights: readonly number[]): string | null {
  if (weights.length === 0) return null;
  const total = weights.reduce((sum, w) => sum + w, 0);
  return total === 100 ? null : `The rubric weights total ${total}%. They must total 100%.`;
}
