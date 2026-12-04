// /lab/screens/C10 (Task R7d.1, design/screens/C10.md): the real audit log view with mock rows and a mock export.
// Query: ?state=working|filtered|none|capped, plus the view's own filters (?g= works on the mock rows).
import { Suspense } from "react";
import { auditFilters } from "@/app/coordinator/audit/filters";
import type { C10Row } from "@/app/coordinator/audit/view";
import { LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";
import { C10Demo } from "../../_mock/r7d-demos";

const STATES = ["working", "filtered", "none", "capped", "calendar"] as const;
type State = (typeof STATES)[number];
const T1 = "11111111-1111-4111-8111-111111111111";
const ROSA = "Dr. Rosa Villanueva (mock)";
const ANA = "Ana Reyes (mock)";
const r = (key: string, at: string, actorName: string, actorRole: C10Row["actorRole"], action: string, studentName: string | null, detail = "", source: C10Row["source"] = "audit"): C10Row => ({
  key,
  at,
  actorName,
  actorRole,
  action,
  studentName,
  detail,
  source,
});
const ROWS: C10Row[] = [
  r("e-2", "2027-01-07T01:02:00Z", "System", null, "email.failed", ANA, `Event A1 to ${ROSA}, error: The mail server refused the address.`, "email"),
  r("e-1", "2027-01-07T01:01:00Z", "System", null, "email.sent", ANA, "Event B2 to Ana Reyes (mock)", "email"),
  r("a-6", "2027-01-06T08:30:00Z", "Maria Coordinator (mock)", "coordinator", "milestone.return", ANA, "reason: The signed endorsement page is missing from the scan. Upload the full TDW form with all signatures."),
  r("a-5", "2027-01-06T01:00:00Z", ROSA, "adviser", "gate_1b.endorse", ANA),
  r("a-4", "2027-01-05T06:15:00Z", ANA, "student", "manuscript.commit", ANA, "ordinal: 3"),
  r("a-3", "2027-01-05T02:00:00Z", "Dr. Lea Mercado (mock)", "panel_member", "thread.post", "Bea Santos (mock)"),
  r("a-2", "2027-01-04T03:00:00Z", "Maria Coordinator (mock)", "coordinator", "user.update", null, "email: changed"),
  r("a-1", "2027-01-04T01:00:00Z", "Maria Coordinator (mock)", "coordinator", "student.create", ANA, "degreeLevel: masters"),
];
const GROUP_OF: Record<string, string> = { "email.failed": "email", "email.sent": "email", "milestone.return": "gate", "gate_1b.endorse": "gate", "manuscript.commit": "manuscript", "thread.post": "manuscript", "user.update": "account", "student.create": "account" };

export default function Page(props: PageProps<"/lab/screens/C10">) {
  return (
    <Suspense fallback={null}>
      <Variant {...props} />
    </Suspense>
  );
}

async function Variant({ searchParams }: PageProps<"/lab/screens/C10">) {
  const p = flat(await searchParams);
  const state: State = STATES.includes(p.state as State) ? (p.state as State) : "working";
  const filters = state === "filtered" ? { ...auditFilters(p), thesisId: T1, from: "2027-01-05", to: "2027-01-07" } : auditFilters(p);
  const all = state === "none" ? [] : state === "filtered" ? ROWS.filter((x) => x.studentName === ANA && x.at >= "2027-01-05") : ROWS;
  const rows = filters.group ? all.filter((x) => GROUP_OF[x.action] === filters.group) : all;
  return (
    <>
      <LabHeader
        title="C10 · Audit log (R7d.1)"
        round="R7d · gate 1 · UX-P-07d1"
        states={["working (audit records and email events)", "filtered (one Student, 3 days)", "no results", "capped (the list shows the newest rows only)", "calendar (From open: type the day, or choose it)"]}
      />
      <OptionGroups base="/lab/screens/C10" groups={[{ label: "State", links: STATES.map((s) => ({ label: s, query: `?state=${s}`, current: state === s })) }]} />
      {state === "calendar" ? (
        <C10Demo base={`/lab/screens/C10?state=${state}`} filters={{ ...filters, from: "2027-01-05" }} limit={200} rows={rows} students={[]} actors={[]} calendarOpen />
      ) : (
      <ThemeStack>
        <C10Demo
          base={`/lab/screens/C10?state=${state}`}
          filters={filters}
          limit={state === "capped" ? rows.length : 200}
          rows={rows}
          students={[
            { thesisId: T1, name: ANA },
            { thesisId: "22222222-2222-4222-8222-222222222222", name: "Bea Santos (mock)" },
          ]}
          actors={[
            { id: "33333333-3333-4333-8333-333333333333", name: "Maria Coordinator (mock)" },
            { id: "44444444-4444-4444-8444-444444444444", name: ROSA },
          ]}
        />
      </ThemeStack>
      )}
    </>
  );
}
