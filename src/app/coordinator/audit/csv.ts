// The audit export (C10, Task R7d.1, FR-RPT-02). A plain module: the export action and the lab use it.
// Each cell is quoted. A cell that starts with = + - @ or a tab gets a leading apostrophe, so a spreadsheet does not
// run it as a formula (CSV injection).
import { formatPht } from "@/lib/date";

export type CsvAuditRow = { at: string; actorName: string; actorRole: string | null; action: string; studentName: string | null; detail: string };

const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replaceAll('"', '""')}"`;

export function auditCsv(rows: readonly CsvAuditRow[]): string {
  const head = ["Time (PHT)", "Actor", "Role", "Action", "Student", "Detail"];
  const body = rows.map((r) => [formatPht(new Date(r.at)), r.actorName, r.actorRole ?? "system", r.action, r.studentName ?? "", r.detail]);
  return [head, ...body].map((line) => line.map(cell).join(",")).join("\r\n") + "\r\n";
}
