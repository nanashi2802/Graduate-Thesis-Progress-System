// The C9 role chips (Task R7d.9): ?r=. A plain module, so the server loader and the lab page can read it (a value
// from a "use client" file is only a client reference on the server).
import { one } from "../_lib/student-filters";

export const ROLE_FILTERS = ["all", "adviser", "panel_member", "coordinator", "student"] as const;
export type RoleFilter = (typeof ROLE_FILTERS)[number];

/** The chip from the query. An unknown value means "all". */
export function roleFilter(sp: Record<string, string | string[] | undefined>): RoleFilter {
  const r = one(sp.r);
  return ROLE_FILTERS.includes(r as RoleFilter) ? (r as RoleFilter) : "all";
}
