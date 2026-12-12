// The link of a blank TDW form (DESIGN.md §8.12, decision R4-b A at UX-P-04, FR-DOC-01).
// The 13 blank forms are public university forms with no student data. The originals are static files in public/forms,
// copied byte for byte from docs/reference/tdw-forms. After Phase 4 (FR-DOC-04, FR-DOC-05) "Download form" gives the
// prefilled form; the control does not change, only this link.

/** `TDW-07` for `TDW_07`, or null when the record has no blank form (OR, Minutes, evidence). */
export function blankFormName(code: string): string | null {
  const m = /^TDW[_ ](\d{2})$/.exec(code);
  if (!m) return null;
  const n = Number(m[1]);
  return n >= 1 && n <= 13 ? `TDW-${m[1]}` : null;
}

/** `/forms/TDW-07` for `TDW_07`. The route gives the Coordinator's newest upload, else the original (issue #139). */
export function blankFormHref(code: string): string | null {
  const name = blankFormName(code);
  return name && `/forms/${name}`;
}

/** The original file in public/forms: `/forms/TDW-07.doc`. */
export function originalFormHref(code: string): string | null {
  const name = blankFormName(code);
  return name && `/forms/${name}.doc`;
}

/** The anchor of a document row on S3 (`doc-conference_cert`), so S6 "Upload evidence" opens S3 at that row (UX-P-07a). */
export const docAnchor = (code: string) => `doc-${code.toLowerCase()}`;
