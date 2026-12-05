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

export type RubricLine = TemplateRow["rubric"][number];

/**
 * Why the rubric lines cannot be saved, or null (FR-TPL-01, FR-TPL-03). The checks and the words are those of
 * `rubricProblem` in the data layer, which checks again; a test holds the 2 equal. For the forms with scores only.
 */
export function rubricLinesProblem(lines: readonly RubricLine[]): string | null {
  if (lines.length === 0) return "Add the rubric indicators. The weights must total 100%.";
  if (new Set(lines.map((l) => l.code.trim())).size !== lines.length) return "Each rubric indicator needs its own code.";
  if (lines.some((l) => !l.code.trim() || !l.label.trim())) return "Each rubric line needs a code and a name.";
  if (lines.some((l) => !Number.isInteger(l.weightPct) || l.weightPct < 1 || l.weightPct > 100)) return "Each weight must be a whole number from 1 to 100.";
  const total = lines.reduce((sum, l) => sum + l.weightPct, 0);
  return total === 100 ? null : `The rubric weights total ${total}%. They must total 100%.`;
}

/** The rubric a form sends: the whole list, in order. */
export function rubricFromForm(form: FormData): RubricLine[] {
  const codes = form.getAll("rubricCode");
  const labels = form.getAll("rubricLabel");
  const weights = form.getAll("rubricWeight");
  return codes.map((code, i) => ({ code: String(code).trim(), label: String(labels[i] ?? "").trim(), weightPct: Number(weights[i] ?? NaN) }));
}
