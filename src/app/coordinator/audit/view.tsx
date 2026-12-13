"use client";
// The markup of the audit log screen (C10, design/screens/C10.md, FR-RPT-01, FR-RPT-02, FR-NTF-07, BR-19, Task R7d.1).
// `page.tsx` loads `listAudit` and passes plain rows here. /lab renders this view with mock props. This file composes
// patterns only. It imports nothing from src/server except types.
// Regions: the filters (action chips ?g=, and a GET form for Student, actor and dates), the results (queue table),
// "Export CSV" (secondary). Read only: no row action, no maroon button.
import { useTransition } from "react";
import Link from "next/link";
import { DateField } from "@/components/patterns/date-picker/date-field";
import { EmptyState } from "@/components/patterns/empty-state";
import { FilterChips } from "@/components/patterns/filter-chips";
import { FormField, control } from "@/components/patterns/form-field";
import { Glyph } from "@/components/patterns/glyphs";
import { QueueTable, type QueueColumn } from "@/components/patterns/queue-table";
import { useToast } from "@/components/patterns/toast";
import { Button } from "@/components/patterns/button";
import { formatPht } from "@/lib/date";
import type { AuditRow } from "@/server/data/audit";
import { AUDIT_GROUP_KEYS, AUDIT_GROUP_LABEL, filterHref, type C10Filters } from "./filters";

export const C10_TEXT = {
  noMatch: "No records match these filters.",
  readOnly: "The system adds a record for each action and each email. Nobody can change or delete a record (BR-19).",
  capped: (n: number) => `The list shows the newest ${n} records. Make the filters narrower, or export the CSV file (up to 10,000 records).`,
  exported: "The CSV file is ready.",
} as const;

const ACTION_LABEL: Record<string, string> = {
  "booking.agenda": "Agenda added",
  "booking.request": "Consultation requested",
  "booking.confirm": "Consultation confirmed",
  "booking.decline": "Consultation declined",
  "clearance.verify": "Clearance item checked",
  "committee.appoint": "Committee appointed",
  "committee.link_appointment_form": "Appointment form linked",
  "committee_member.link_nda": "NDA linked",
  "committee_member.propose": "Panel Member proposed",
  "committee_member.accepted": "Panel seat accepted",
  "committee_member.declined": "Panel seat declined",
  "data_gathering.approve": "Data gathering approved",
  "defense.verdict": "Verdict recorded",
  "document.prepared": "Document prepared",
  "document.upload_scan": "Scan uploaded",
  "document.verified": "Scan verified",
  "document.returned": "Scan returned",
  "dossier.export": "Dossier exported",
  "gate_1b.endorse": "Gate 1b endorsed",
  "gate_2.approve": "Gate 2 approved",
  "log.confirm": "Consultation log confirmed",
  "log.draft": "Consultation log drafted",
  "log.topic": "Consultation topic added",
  "manuscript.commit": "Commit uploaded",
  "manuscript.ready": "Marked ready for review",
  "milestone.open": "Milestone opened",
  "milestone.return": "Returned",
  "milestone.status": "Stage closed",
  "milestone.target_date": "Target date set",
  "minutes.issue": "Minutes issued",
  "outside.set": "Outside status set",
  "printed.receive": "Printed copies received",
  "printed.matched": "Printed copies match",
  "printed.mismatch": "Printed copies do not match",
  "revision.accept": "Revision accepted",
  "revision.add": "Revision item added",
  "revision.link": "Revision linked to a commit",
  "sheet.save": "Evaluation sheet saved",
  "sheet.scan": "Evaluation sheet scan uploaded",
  "sheet.matched": "Evaluation sheet matches",
  "sheet.mismatch": "Evaluation sheet does not match",
  "slot.publish": "Slot published",
  "slot.change": "Slot changed",
  "slot.withdraw": "Slot withdrawn",
  "student.create": "Student account made",
  "template.blank_form": "Blank form uploaded",
  "template.version": "Template version made",
  "thesis.title": "Thesis title changed",
  "thread.post": "Critique Thread posted",
  "thread.reply": "Reply posted",
  "thread.resolve": "Critique Thread resolved",
  "user.update": "Account changed",
  "user.deactivate": "Account deactivated",
  "user.reactivate": "Account reactivated",
  "privacy.block": "Account blocked (privacy request)",
  "privacy.unblock": "Account unblocked (privacy request)",
  "privacy.delete": "Account deleted (privacy request)",
  "privacy.delete_finish": "Deletion step finished (privacy request)",
  "user.password_reset": "Password reset to the default",
  "email.sent": "Email sent",
  "email.failed": "Email failed",
};
const ROLE_LABEL: Record<string, string> = { student: "Student", adviser: "Adviser", panel_member: "Panel Member", coordinator: "Coordinator" };

/** The words for an action code. An unknown code (an old record keeps its code, BR-19) shows as words, never raw
 * (UX-016): "document.physical_received" → "Document: physical received". */
export function actionLabel(code: string): string {
  if (ACTION_LABEL[code]) return ACTION_LABEL[code];
  const [head = "", ...rest] = code.split(".");
  const say = (s: string) => s.replace(/_/g, " ");
  const first = say(head).charAt(0).toUpperCase() + say(head).slice(1);
  return rest.length ? `${first}: ${say(rest.join(" "))}` : first;
}

export type C10Row = Omit<AuditRow, "at" | "thesisId"> & { at: string };
type ExportResult = { csv?: string; error?: string };

export type AuditViewProps = {
  rows: C10Row[];
  students: { thesisId: string; name: string }[];
  actors: { id: string; name: string }[];
  filters: C10Filters;
  base: string;
  /** The most rows the page loads. When the list is this long, a note says so. */
  limit: number;
  onExport: (query: Record<string, string>) => Promise<ExportResult>;
  /** Lab only: open the From calendar for a still shot. */
  calendarOpen?: boolean;
};

/** The base query (the lab's ?state=) as hidden fields, so the GET form keeps it. */
function baseFields(base: string) {
  const q = base.includes("?") ? new URLSearchParams(base.slice(base.indexOf("?") + 1)) : null;
  return q ? [...q].map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />) : null;
}

function ExportButton({ filters, onExport }: { filters: C10Filters; onExport: AuditViewProps["onExport"] }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const query = Object.fromEntries(
    Object.entries({ s: filters.thesisId, a: filters.actorId, g: filters.group, from: filters.from, to: filters.to }).filter((e): e is [string, string] => !!e[1]),
  );
  return (
    <Button
      type="button"
      variant="secondary"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await onExport(query);
          if (res.error || res.csv === undefined) return toast.show({ label: res.error ?? "The system could not make the file. Try again.", tone: "returned" });
          const url = URL.createObjectURL(new Blob([res.csv], { type: "text/csv;charset=utf-8" }));
          const a = document.createElement("a");
          a.href = url;
          a.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
          a.click();
          URL.revokeObjectURL(url);
          toast.show({ label: C10_TEXT.exported, tone: "done" });
        })
      }
    >
      <Glyph name="export" />
      {pending ? "Exporting…" : "Export CSV"}
    </Button>
  );
}

export function AuditView({ rows, students, actors, filters, base, limit, onExport, calendarOpen }: AuditViewProps) {
  const any = !!(filters.thesisId || filters.actorId || filters.group || filters.from || filters.to);
  const columns: QueueColumn<C10Row>[] = [
    // The header names the zone, so the cell drops " PHT". 212 px fits a 2-digit day ("Mon 23 Nov 2026, 04:30"; live
    // check R7d.11: "04:…"; owner check 4 Dec 2026: "09:02 P…").
    { key: "at", label: "Time (PHT)", width: "212px", mono: true, text: (r) => formatPht(new Date(r.at)).replace(/ PHT$/, "") },
    {
      key: "actor",
      label: "Actor",
      width: "180px",
      text: (r) => r.actorName,
      render: (r) => (
        <span className="flex min-w-0 flex-col">
          <span className="truncate max-sm:whitespace-normal">{r.actorName}</span>
          <span className="text-xs text-muted-foreground">{r.actorRole ? ROLE_LABEL[r.actorRole] : "The system"}</span>
        </span>
      ),
    },
    { key: "action", label: "Action", width: "210px", text: (r) => actionLabel(r.action) },
    { key: "student", label: "Student", width: "180px", hideBelowLaptop: true, text: (r) => r.studentName ?? "—" },
    { key: "detail", label: "Detail", long: true, text: (r) => r.detail || "—" },
  ];
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold text-foreground">Audit log</h1>
          <p className="max-w-prose text-sm text-muted-foreground">{C10_TEXT.readOnly}</p>
        </div>
        <ExportButton filters={filters} onExport={onExport} />
      </div>
      <section aria-label="Filters" className="flex flex-col gap-4">
        <FilterChips
          label="Filter by action"
          chips={[
            { label: "All actions", href: filterHref(base, filters, "g", null), current: !filters.group },
            ...AUDIT_GROUP_KEYS.map((g) => ({ label: AUDIT_GROUP_LABEL[g], href: filterHref(base, filters, "g", g), current: filters.group === g })),
          ]}
        />
        {/* The key remounts the fields when the filters change: "Clear filters" navigates with no reload. */}
        <form method="get" key={JSON.stringify(filters)} action={base.split("?")[0]} className="grid grid-cols-1 items-end gap-x-4 gap-y-3 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_11rem_11rem_auto]">
          {baseFields(base)}
          {filters.group ? <input type="hidden" name="g" value={filters.group} /> : null}
          <FormField label="Student" id="audit-s" reserve={false}>
            <select name="s" defaultValue={filters.thesisId ?? ""} className={control.select}>
              <option value="">All Students</option>
              {students.map((s) => (
                <option key={s.thesisId} value={s.thesisId}>
                  {s.name}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Actor" id="audit-a" reserve={false}>
            <select name="a" defaultValue={filters.actorId ?? ""} className={control.select}>
              <option value="">All actors</option>
              {actors.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </FormField>
          {/* Type the day, or open the calendar (owner, 4 Dec 2026). */}
          <DateField id="audit-from" label="From (PHT)" name="from" defaultValue={filters.from} defaultOpen={calendarOpen} />
          <DateField id="audit-to" label="To (PHT)" name="to" defaultValue={filters.to} />
          <div className="flex items-center gap-3 pt-4 lg:pt-0">
            <Button type="submit" variant="outline">
              Apply filters
            </Button>
            {any ? (
              <Link href={base as never} className="text-sm text-primary underline-offset-4 hover:underline">
                Clear filters
              </Link>
            ) : null}
          </div>
        </form>
      </section>
      <div className="flex flex-col gap-3">
        {rows.length >= limit ? <p className="text-sm text-muted-foreground">{C10_TEXT.capped(limit)}</p> : null}
        <QueueTable caption="Audit records" columns={columns} rows={rows} rowKey={(r) => r.key} density="compact" longText="tooltip" empty={<EmptyState title={C10_TEXT.noMatch} />} />
      </div>
    </div>
  );
}
