"use server";
// The C10 export (Task R7d.1, FR-RPT-02). The data layer checks the role (NFR-01). Read only (BR-19).
import { AccessDeniedError } from "@/server/data/access";
import { listAudit } from "@/server/data/audit";
import { sessionContext } from "../_lib/action";
import { auditCsv } from "./csv";
import { auditFilters } from "./filters";

export type ExportResult = { csv?: string; error?: string };

/** Up to 10,000 rows that match the filters, newest first. */
export async function exportAuditAction(query: Record<string, string>): Promise<ExportResult> {
  try {
    const rows = await listAudit(await sessionContext(), { ...auditFilters(query), limit: 10_000 });
    return { csv: auditCsv(rows.map((r) => ({ ...r, at: r.at.toISOString() }))) };
  } catch (e) {
    if (e instanceof AccessDeniedError) return { error: "You cannot do this action. Only an active Coordinator can." };
    console.error(e);
    return { error: "The system could not make the file. Try again." };
  }
}
