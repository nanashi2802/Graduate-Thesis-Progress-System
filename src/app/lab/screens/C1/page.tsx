// /lab/screens/C1 (Task R7d.7, design/screens/C1.md): the real Coordinator overview view with mock props.
// Query: ?state=first-day|working, plus the view's own ?q= (KPI filter) and ?s= (Students chip).
// The live page keeps its old markup until gate 1 is approved (R7d.11).
import { Suspense } from "react";
import { c1Filters } from "@/app/coordinator/dashboard/filters";
import { CoordinatorDashboardView, type C1QueueItem, type C1Student } from "@/app/coordinator/dashboard/view";
import { LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";

const STATES = ["first-day", "working"] as const;
type State = (typeof STATES)[number];

const q = (kind: C1QueueItem["kind"], n: number, student: string, milestone: C1QueueItem["milestone"], daysWaiting: number, count = 1, form: C1QueueItem["form"] = null): C1QueueItem => ({
  kind,
  thesisId: `t${n}`,
  milestoneId: `m${n}`,
  student,
  milestone,
  count,
  form,
  attemptId: kind === "close_stage" || kind === "certify" ? `d${n}` : null,
  daysWaiting,
});
const QUEUE: C1QueueItem[] = [
  q("review_documents", 1, "Dino Aquino (mock)", "final", 6, 2),
  q("review_documents", 2, "Bea Santos (mock)", "proposal", 3, 1, "TDW_07"),
  q("review_documents", 3, "Carlo Mendoza (mock)", "pre_final", 1, 1, "TDW_09"),
  q("confirm_date", 4, "Ella Bautista (mock)", "pre_final", 3),
  q("appoint_committee", 5, "Gia Torres (mock)", "proposal", 2, 1, "TDW_06"),
  q("close_stage", 6, "Hugo Ramos (mock)", "proposal", 1, 1, "TDW_08"),
  q("final_approval", 7, "Jose Villar (mock)", "final", 2),
  q("clearance", 8, "Iris Navarro (mock)", "final", 4),
];
const st = (n: number, student: string, milestone: C1Student["milestone"], status: C1Student["status"], over: Partial<C1Student> = {}): C1Student => ({
  thesisId: `t${n}`,
  student,
  adviser: n % 2 ? "Dr. Rosa Villanueva (mock)" : "Engr. Paolo Cruz (mock)",
  milestone,
  title: `A fake study ${n}: low-cost sensing for campus energy use, with a long title that runs past the column (mock)`,
  status,
  targetDate: "2027-03-15",
  pacingFlag: false,
  residency: null,
  ...over,
});
const STUDENTS: C1Student[] = [
  st(1, "Dino Aquino (mock)", "final", "COMMITTEE_ENDORSED"),
  st(2, "Bea Santos (mock)", "proposal", "DRAFT", { residency: { endDate: "2027-03-31", daysLeft: 118, warning: false } }),
  st(3, "Carlo Mendoza (mock)", "pre_final", "READY", { targetDate: "2026-11-30", pacingFlag: true }),
  st(4, "Ella Bautista (mock)", "pre_final", "DATE_PROPOSED", { residency: { endDate: "2026-12-31", daysLeft: 28, warning: true } }),
  st(5, "Gia Torres (mock)", "proposal", "ADVISER_ENDORSED"),
  st(6, "Hugo Ramos (mock)", "proposal", "DEFENSE_SCHEDULED", { targetDate: null }),
];

export default function Page(props: PageProps<"/lab/screens/C1">) {
  return (
    <Suspense fallback={null}>
      <Variant {...props} />
    </Suspense>
  );
}

async function Variant({ searchParams }: PageProps<"/lab/screens/C1">) {
  const p = flat(await searchParams);
  const state: State = STATES.includes(p.state as State) ? (p.state as State) : "working";
  const working = state === "working";
  return (
    <>
      <LabHeader
        title="C1 · Overview (R7d.7)"
        round="R7d · gate 1 · UX-P-07d1"
        states={["first day (all counts 0, Add faculty)", "working (late age after 5 days, a KPI cell filters the queue, Students chips, flags with their reasons, a row with no screen)"]}
      />
      <OptionGroups base="/lab/screens/C1" groups={[{ label: "State", links: STATES.map((s) => ({ label: s, query: `?state=${s}`, current: state === s })) }]} />
      <ThemeStack>
        <CoordinatorDashboardView
          base={`/lab/screens/C1?state=${state}`}
          queue={working ? QUEUE : []}
          students={working ? STUDENTS : []}
          {...c1Filters(p)}
        />
      </ThemeStack>
    </>
  );
}
