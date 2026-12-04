// /lab/screens/C5 (Task R7d.14, design/screens/C5.md): the real schedule view with mock actions.
// Query: ?state=first-day|working|blocked|late|return|copies. The live page keeps its old markup until gate 2 (R7d.21).
import { Suspense } from "react";
import type { DateRequestRow, DefenseRow } from "@/app/coordinator/schedule/rows";
import { LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";
import { C5Demo } from "../../_mock/r7d-demos";

const STATES = ["first-day", "working", "blocked", "late", "return", "copies"] as const;
type State = (typeof STATES)[number];

const request = (id: string, student: string, proposedDate: string, ageDays: number, over: Partial<DateRequestRow> = {}): DateRequestRow => ({
  id,
  student: `${student} (mock)`,
  milestone: "Proposal",
  proposedDate,
  ageDays,
  late: ageDays > 5,
  members: [
    { name: "Prof. Ana Cruz (mock)", free: "9:00 AM to 12:00 PM, in person" },
    { name: "Engr. Rey Lim (mock)", free: "1:00 PM to 3:00 PM, online" },
    { name: "Dr. Lea Ramos (mock)", free: null },
  ],
  checklist: [
    { label: "TDW 03 submitted", done: true },
    { label: "TDW 06 appointment form verified", done: true },
    { label: "Every NDA verified", done: true },
    { label: "Official receipt verified", done: true },
  ],
  blocked: null,
  copiesDueDate: "2027-02-03",
  expectedCopies: 5,
  copiesLate: false,
  ...over,
});
const REQUESTS = [request("m1", "Bea Santos", "2027-02-10", 3), request("m2", "Carlo Mendoza", "2027-02-15", 1, { milestone: "Final" })];
const DEFENSES: DefenseRow[] = [
  { attemptId: "a1", student: "Ana Reyes (mock)", milestone: "Proposal", when: new Date("2027-01-20T01:00:00Z"), room: "Room 204 (mock)", status: "scheduled", copiesDueDate: "2027-01-13", expectedCopies: 5, receipt: null, copiesLate: true },
  { attemptId: "a2", student: "Dino Aquino (mock)", milestone: "Final", when: new Date("2027-01-11T05:00:00Z"), room: "https://meet.example.test/defense", status: "held", copiesDueDate: "2027-01-04", expectedCopies: 6, receipt: { count: 6, receivedOn: "2027-01-03", result: "pending" }, copiesLate: false },
  { attemptId: "a3", student: "Gio Tan (mock)", milestone: "Pre-Final", when: new Date("2026-12-01T01:00:00Z"), room: "Room 101 (mock)", status: "closed", copiesDueDate: "2026-11-24", expectedCopies: 5, receipt: { count: 5, receivedOn: "2026-11-23", result: "matched" }, copiesLate: false },
];

export default function Page(props: PageProps<"/lab/screens/C5">) {
  return (
    <Suspense fallback={null}>
      <Variant {...props} />
    </Suspense>
  );
}

async function Variant({ searchParams }: PageProps<"/lab/screens/C5">) {
  const p = flat(await searchParams);
  const state: State = STATES.includes(p.state as State) ? (p.state as State) : "working";
  const requests =
    state === "first-day"
      ? []
      : state === "blocked"
        ? [request("m1", "Bea Santos", "2027-02-10", 7, { blocked: "An item is missing: Every NDA verified, Official receipt verified.", checklist: [{ label: "TDW 03 submitted", done: true }, { label: "Every NDA verified", done: false }, { label: "Official receipt verified", done: false }] })]
        : state === "late"
          ? [request("m1", "Bea Santos", "2027-02-10", 3, { copiesLate: true })]
          : REQUESTS;
  const view = (
    <C5Demo
      base="/lab/screens/C5"
      defenseBase="/lab/screens/C6"
      requests={requests}
      selected={p.m ?? null}
      defenses={state === "first-day" ? [] : DEFENSES}
      initialReturn={state === "return"}
      initialCopies={state === "copies" ? "a2" : undefined}
    />
  );
  return (
    <>
      <LabHeader title="C5 · Schedule (R7d.14)" round="R7d · gate 2 · UX-P-07d2" states={["first day", "working", "checklist incomplete", "late printed copies", "writing a Return", "the printed copies sheet"]} />
      <OptionGroups base="/lab/screens/C5" groups={[{ label: "State", links: STATES.map((s) => ({ label: s, query: `?state=${s}`, current: state === s })) }]} />
      {/* The copies sheet is a portal: one copy of the view only, so it opens once. */}
      {state === "copies" ? view : <ThemeStack>{view}</ThemeStack>}
    </>
  );
}
