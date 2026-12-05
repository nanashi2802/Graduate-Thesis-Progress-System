// /lab/screens/C2 (Task R7d.8, design/screens/C2.md): the real Student accounts view with a mock create action.
// Query: ?state=first-day|no-adviser|working|sheet, plus the view's own ?s= (Students chip).
// "Create account" waits 600 ms; an email with "taken" answers with the duplicate error, else the sheet closes.
// The live page keeps its old markup until gate 1 is approved (R7d.11).
import { Suspense } from "react";
import { studentFilter } from "@/app/coordinator/_lib/student-filters";
import type { C2Student } from "@/app/coordinator/students/view";
import { LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";
import { C2Demo } from "../../_mock/r7d-demos";

const STATES = ["first-day", "no-adviser", "working", "sheet"] as const;
type State = (typeof STATES)[number];
const ADVISERS = [
  { id: "a1", fullName: "Dr. Rosa Villanueva (mock)" },
  { id: "a2", fullName: "Engr. Paolo Cruz (mock)" },
];
const st = (n: number, student: string, code: "proposal" | "pre_final" | "final", status: NonNullable<C2Student["milestone"]>["status"], over: Partial<C2Student> = {}): C2Student => ({
  thesisId: `t${n}`,
  student,
  email: `student${n}@example.test`,
  isActive: true,
  degreeLevel: n % 3 === 0 ? "doctoral" : "masters",
  adviser: ADVISERS[n % 2]!.fullName,
  milestone: { id: `m${n}`, code, status },
  residency: { endDate: "2030-12-31", daysLeft: 1488, warning: false },
  title: "A fake thesis title (mock)",
  titleLocked: n === 3,
  ...over,
});
const STUDENTS: C2Student[] = [
  st(1, "Ana Reyes (mock)", "proposal", "DRAFT"),
  st(2, "Bea Santos (mock)", "proposal", "READY", { residency: { endDate: "2026-12-31", daysLeft: 27, warning: true } }),
  st(3, "Carlo Mendoza (mock)", "pre_final", "COMMITTEE_ENDORSED"),
  st(4, "Dino Aquino (mock)", "final", "DEFENSE_SCHEDULED", { isActive: false }),
  st(5, "Ella Bautista (mock)", "pre_final", "DATE_PROPOSED", { residency: { endDate: "2026-11-30", daysLeft: -4, warning: true } }),
];

export default function Page(props: PageProps<"/lab/screens/C2">) {
  return (
    <Suspense fallback={null}>
      <Variant {...props} />
    </Suspense>
  );
}

async function Variant({ searchParams }: PageProps<"/lab/screens/C2">) {
  const p = flat(await searchParams);
  const state: State = STATES.includes(p.state as State) ? (p.state as State) : "working";
  const base = `/lab/screens/C2?state=${state}`;
  const props = {
    base,
    filter: studentFilter(p),
    students: state === "first-day" || state === "no-adviser" ? [] : STUDENTS,
    advisers: state === "no-adviser" ? [] : ADVISERS,
  };
  return (
    <>
      <LabHeader
        title="C2 · Students (R7d.8)"
        round="R7d · gate 1 · UX-P-07d1"
        states={["first day (Add a Student)", "no active Adviser (Add a Student blocked with its reason)", "working (chips, status labels, residency flags, a deactivated account)", "Create account side sheet open"]}
      />
      <OptionGroups base="/lab/screens/C2" groups={[{ label: "State", links: STATES.map((s) => ({ label: s, query: `?state=${s}`, current: state === s })) }]} />
      {state === "sheet" ? (
        <C2Demo {...props} sheetOpen />
      ) : (
        <ThemeStack>
          <C2Demo {...props} />
        </ThemeStack>
      )}
    </>
  );
}
