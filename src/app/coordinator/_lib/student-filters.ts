// The Students chips of C1 and C2 (Tasks R7d.7, R7d.8): ?s=. A plain module, so a server loader and a lab page can
// read it (a value from a "use client" file is only a client reference on the server).
export const STUDENT_FILTERS = ["all", "proposal", "pre_final", "final", "flagged"] as const;
export type StudentFilter = (typeof STUDENT_FILTERS)[number];
export const STUDENT_FILTER_LABEL: Record<StudentFilter, string> = { all: "All", proposal: "Proposal", pre_final: "Pre-Final", final: "Final", flagged: "Flagged" };

export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** The chip from the query. An unknown value means "all". */
export function studentFilter(sp: Record<string, string | string[] | undefined>): StudentFilter {
  const s = one(sp.s);
  return STUDENT_FILTERS.includes(s as StudentFilter) ? (s as StudentFilter) : "all";
}

/** A link to the same page with one query value set. `base` can hold a query already (the lab pages). */
export const withQuery = (base: string, key: string, value: string) => `${base}${base.includes("?") ? "&" : "?"}${key}=${value}`;
