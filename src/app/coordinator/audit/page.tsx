// `/coordinator/audit` (C10) (R7d.1): the audit log with email events (FR-RPT-01, FR-RPT-02, FR-NTF-07, BR-19).
// The R7d loader, live since R7d.11 (gate 1 approved 4 Dec 2026).
// `listAudit` is the one new read (IMPLEMENTATION_PLAN §2 exception). A refused role makes no data call
// (`pageContext`, issue #58); the data layer checks the role again (NFR-01).
import { listAudit } from "@/server/data/audit";
import { listStudents } from "@/server/data/students";
import { listUsers } from "@/server/data/users";
import { pageContext } from "../_lib/action";
import { exportAuditAction } from "./actions";
import { auditFilters } from "./filters";
import { AuditView } from "./view";

const LIMIT = 200;

export default async function Page({ searchParams }: PageProps<"/coordinator/audit">) {
  const ctx = await pageContext();
  if (!ctx) return null;
  const filters = auditFilters(await searchParams);
  const [rows, students, users] = await Promise.all([listAudit(ctx, { ...filters, limit: LIMIT }), listStudents(ctx), listUsers(ctx)]);
  return (
    <AuditView
      base="/coordinator/audit"
      filters={filters}
      limit={LIMIT}
      rows={rows.map((r) => ({ key: r.key, source: r.source, at: r.at.toISOString(), actorName: r.actorName, actorRole: r.actorRole, action: r.action, studentName: r.studentName, detail: r.detail }))}
      students={students.map((s) => ({ thesisId: s.thesisId, name: s.studentName }))}
      actors={users.map((u) => ({ id: u.id, name: u.fullName }))}
      onExport={exportAuditAction}
    />
  );
}
