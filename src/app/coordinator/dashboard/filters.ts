// The C1 query values (Task R7d.7): ?q= (the KPI cell that filters the queue) and ?s= (the Students chip).
// A plain module, so the server loader and the lab page can read them: a value from a "use client" file is only a
// client reference on the server.
import type { QueueKind as KpiKind } from "@/components/patterns/kpi-strip/late";
import { one, studentFilter, type StudentFilter } from "../_lib/student-filters";

export { STUDENT_FILTERS, type StudentFilter } from "../_lib/student-filters";
export const KPI_KINDS: readonly KpiKind[] = ["all", "scans", "dates", "committees", "defenses", "clearance"];

/** The two filters from the query. An unknown value means "all". */
export function c1Filters(sp: Record<string, string | string[] | undefined>): { selected: KpiKind; studentFilter: StudentFilter } {
  const q = one(sp.q);
  return { selected: KPI_KINDS.includes(q as KpiKind) ? (q as KpiKind) : "all", studentFilter: studentFilter(sp) };
}
