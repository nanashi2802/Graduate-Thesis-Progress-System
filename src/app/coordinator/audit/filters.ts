// The C10 filters (Task R7d.1, FR-RPT-02): ?s= Student (thesis id), ?a= actor (user id), ?g= action group, ?from= and
// ?to= PHT days. A plain module, so the server loader, the export action and the lab page can read it.
import type { AuditFilters, AuditGroup } from "@/server/data/audit";
import { one } from "../_lib/student-filters";

export const AUDIT_GROUP_KEYS = ["gate", "manuscript", "document", "committee", "schedule", "defense", "account", "template", "email"] as const satisfies readonly AuditGroup[];
export const AUDIT_GROUP_LABEL: Record<AuditGroup, string> = {
  gate: "Gates",
  manuscript: "Manuscript",
  document: "Documents",
  committee: "Committees",
  schedule: "Consultations",
  defense: "Defense",
  account: "Accounts",
  template: "Templates",
  email: "Emails",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
type Query = Record<string, string | string[] | undefined>;

/** The filters from the query. A value of the wrong shape is left out, so a bad link shows every record. */
export function auditFilters(sp: Query): Required<Pick<AuditFilters, "thesisId" | "actorId" | "group" | "from" | "to">> {
  const pick = (k: string, ok: (v: string) => boolean) => {
    const v = one(sp[k]);
    return v && ok(v) ? v : null;
  };
  return {
    thesisId: pick("s", (v) => UUID.test(v)),
    actorId: pick("a", (v) => UUID.test(v)),
    group: pick("g", (v) => (AUDIT_GROUP_KEYS as readonly string[]).includes(v)) as AuditGroup | null,
    from: pick("from", (v) => DAY.test(v)),
    to: pick("to", (v) => DAY.test(v)),
  };
}

export type C10Filters = ReturnType<typeof auditFilters>;

/** A link to the page with the current filters and one value changed (null removes it). */
export function filterHref(base: string, f: C10Filters, key: "s" | "a" | "g" | "from" | "to", value: string | null): string {
  const q = new URLSearchParams();
  const now: Record<string, string | null> = { s: f.thesisId, a: f.actorId, g: f.group, from: f.from, to: f.to, [key]: value };
  for (const [k, v] of Object.entries(now)) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `${base}${base.includes("?") ? "&" : "?"}${s}` : base;
}
