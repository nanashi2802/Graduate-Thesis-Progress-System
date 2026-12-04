// /lab/screens/C4 (Task R7d.13, design/screens/C4.md): the real documents view with mock actions and fake scans.
// Query: ?state=first-day|checking|image|broken|return|returned|verified|outside|all, plus the view's own ?scan=.
// The live page keeps its old markup until gate 2 (R7d.21).
import { Suspense } from "react";
import type { C4Scan, OutsideRow, StudentHistory } from "@/app/coordinator/documents/inbox";
import { LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";
import { C4Demo } from "../../_mock/r7d-demos";

const STATES = ["first-day", "checking", "image", "broken", "return", "returned", "verified", "outside", "all"] as const;
type State = (typeof STATES)[number];

const scan = (id: string, form: string, name: string, student: string, milestone: string, ageDays: number): C4Scan => ({
  id,
  fileId: `file-${id}`,
  form,
  name,
  student: `${student} (mock)`,
  milestone,
  state: "locked_as_submitted",
  ageDays,
  late: ageDays > 5,
  fileName: `${form} ${student} (mock) v1.pdf`,
  uploadedAt: new Date("2027-01-09T13:14:00Z"),
  by: `${student} (mock)`,
  sha256: "9f2c".repeat(15) + "a71e",
});
const SCANS = [
  scan("d1", "TDW 12", "Final Defense Endorsement", "Dino Aquino", "Final", 6),
  scan("d2", "TDW 07", "Proposal Defense Endorsement", "Bea Santos", "Proposal", 3),
  scan("d3", "Official receipt", "Official receipt", "Carlo Mendoza", "Pre-Final", 2),
  scan("d4", "TDW 03", "Consultation Log", "Ana Reyes", "Proposal", 1),
];
const cell = (value: string, current = true) => ({ current, value });
const OUTSIDE: OutsideRow[] = [
  { milestoneId: "m1", student: "Ana Reyes (mock)", milestone: "Proposal", cells: { ethics: cell("UNDER_REVIEW"), ipmo: null, rpo: null, copyright: null } },
  { milestoneId: "m2", student: "Carlo Mendoza (mock)", milestone: "Pre-Final", cells: { ethics: cell("APPROVED", false), ipmo: cell("UNDER_CHECK"), rpo: null, copyright: null } },
  { milestoneId: "m3", student: "Gio Tan (mock)", milestone: "Final", cells: { ethics: cell("APPROVED", false), ipmo: cell("PASSED"), rpo: cell("UNDER_EDITING"), copyright: cell("NOT_APPLIED") } },
];
const STUDENTS = [
  { thesisId: "t1", name: "Ana Reyes (mock)" },
  { thesisId: "t2", name: "Dino Aquino (mock)" },
];
const HISTORY: StudentHistory = {
  thesisId: "t2",
  student: "Dino Aquino (mock)",
  rows: [
    { id: "d1", form: "TDW_12", name: "Final Defense Endorsement", milestone: "Final", state: "locked_as_submitted", files: 1, events: ["Prepared → Scan uploaded", "Scan uploaded → Locked as submitted"] },
    { id: "d9", form: "OR", name: "Official receipt", milestone: "Proposal", state: "returned", files: 1, events: ["Scan uploaded → Locked as submitted", "Locked as submitted → Returned · The receipt number is not readable."] },
  ],
};
const AT = new Date("2027-01-12T02:02:00Z");

export default function Page(props: PageProps<"/lab/screens/C4">) {
  return (
    <Suspense fallback={null}>
      <Variant {...props} />
    </Suspense>
  );
}

async function Variant({ searchParams }: PageProps<"/lab/screens/C4">) {
  const p = flat(await searchParams);
  const state: State = STATES.includes(p.state as State) ? (p.state as State) : "checking";
  const props = {
    base: `/lab/screens/C4?state=${state}`,
    tab: state === "outside" ? ("outside" as const) : state === "all" ? ("all" as const) : ("scans" as const),
    scans: state === "first-day" ? [] : state === "returned" || state === "verified" ? SCANS.slice(1) : SCANS,
    selected: p.scan ?? null,
    outside: state === "first-day" ? [] : OUTSIDE,
    students: state === "first-day" ? [] : STUDENTS,
    history: state === "all" ? HISTORY : null,
    initialDone:
      state === "returned"
        ? { kind: "returned" as const, scan: SCANS[0]!, reason: "The Dean's signature is missing.", at: AT }
        : state === "verified"
          ? { kind: "verified" as const, scan: SCANS[0]!, at: AT }
          : undefined,
    initialReturn: state === "return",
    scan: state === "image" ? ("image" as const) : state === "broken" ? ("broken" as const) : ("pdf" as const),
  };
  return (
    <>
      <LabHeader
        title="C4 · Documents (R7d.13)"
        round="R7d · gate 2 · UX-P-07d2"
        states={["first day", "checking a PDF scan", "checking a photo scan", "a scan that does not load", "writing a Return", "returned", "verified", "Outside offices", "All documents"]}
      />
      <OptionGroups base="/lab/screens/C4" groups={[{ label: "State", links: STATES.map((s) => ({ label: s, query: `?state=${s}`, current: state === s })) }]} />
      <ThemeStack>
        <C4Demo {...props} />
      </ThemeStack>
    </>
  );
}
