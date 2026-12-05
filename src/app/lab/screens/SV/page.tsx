// /lab/screens/SV (Task R7d.19, design/screens/SV.md): the real shared submission view for each role, with a fake PDF.
// Query: ?state=student|adviser|panel|coordinator|closed. The 4 live routes keep the old markup until gate 2 (R7d.21).
import { Suspense } from "react";
import { SubmissionClosed, type SubmissionRecordProps, type SvRole } from "@/app/_components/submission/view";
import { LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";
import { SVDemo } from "../../_mock/r7d-demos";

const STATES = ["student", "adviser", "panel", "coordinator", "closed"] as const;
type State = (typeof STATES)[number];

const at = (d: string) => new Date(`${d}T01:00:00Z`);
const RECORD: Omit<SubmissionRecordProps, "manuscript" | "role" | "workspaceHref"> = {
  milestone: "Proposal",
  status: { label: "Closed", tone: "done" },
  identity: { title: "A mock thesis title about low-power sensor networks for flood warnings", student: "Bea Santos (mock)", degreeLevel: "masters", committee: ["Ana Cruz (mock) (Lead Panel Member)", "Noel Garcia (mock)"] },
  thesisId: "t1",
  lockedOrdinal: 3,
  gates: [
    { gate: "gate_1a", result: "endorsed", actor: "Rey Lim (mock)", at: at("2027-01-05") },
    { gate: "gate_1b", result: "endorsed", actor: "Rey Lim (mock)", at: at("2027-01-12") },
    { gate: "gate_2", result: "approved", actor: "Cora Reyes (mock)", at: at("2027-02-02") },
  ],
  documents: [
    { id: "d1", form: "TDW_07", label: "Proposal Defense Endorsement Form", state: "verified" },
    { id: "d2", form: "TDW_08", label: "Proposal Evaluation Sheet", state: "verified" },
    { id: "d3", form: "CERTIFICATION", label: "Certification of Proposal Approval", state: "not_started" },
  ],
  defense: { when: at("2027-01-22"), room: "Room 101 (mock)" },
  threads: { open: 0, resolved: 6 },
  documentComments: 2,
  minutes: { body: "The Evaluation Committee (mock) asked for a clearer test plan. The Student agreed to the revision items.", issuedAt: at("2027-01-23") },
};

export default function Page(props: PageProps<"/lab/screens/SV">) {
  return (
    <Suspense fallback={null}>
      <Variant {...props} />
    </Suspense>
  );
}

async function Variant({ searchParams }: PageProps<"/lab/screens/SV">) {
  const p = flat(await searchParams);
  const state: State = STATES.includes(p.state as State) ? (p.state as State) : "student";
  const role: SvRole = state === "panel" ? "panel_member" : state === "closed" ? "student" : state;
  const workspace = { student: "/student/pr/p1?commit=3", adviser: "/adviser/pr/p1?commit=3", panel_member: "/panel/pr/p1?commit=3", coordinator: null }[role];
  return (
    <>
      <LabHeader title="SV · Submission view (R7d.19)" round="R7d · gate 2 · UX-P-07d2" states={["Student", "Adviser", "Panel Member", "Coordinator", "not open yet"]} />
      <OptionGroups base="/lab/screens/SV" groups={[{ label: "State", links: STATES.map((s) => ({ label: s, query: `?state=${s}`, current: state === s })) }]} />
      <ThemeStack>
        {state === "closed" ? <SubmissionClosed milestone="Final" reason="The submission view opens when Gate 1b is passed." /> : <SVDemo {...RECORD} role={role} workspaceHref={workspace} />}
      </ThemeStack>
    </>
  );
}
