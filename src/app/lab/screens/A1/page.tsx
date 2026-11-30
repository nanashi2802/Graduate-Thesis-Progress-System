// /lab/screens/A1 (Task R7b.1): the real A1 view (src/app/adviser/dashboard/view.tsx) with mock props and actions.
// Query: ?state=first-day|working. The live page keeps its old markup until gate UX-P-07b.
import { Suspense } from "react";
import { PageLoadingBlocks } from "@/components/patterns/loading";
import { Demo, LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";
import { A1Demo, MockScanUpload } from "../../_mock/r7b-demos";

const STATES = ["first-day", "working"] as const;
type State = (typeof STATES)[number];
/** Jan 2027, h:00 PHT. */
const at = (day: number, h: number) => new Date(Date.UTC(2027, 0, day, h - 8));

export default function Page(props: PageProps<"/lab/screens/A1">) {
  return (
    <Suspense fallback={<PageLoadingBlocks kind="advisees" label="Loading the lab page" />}>
      <Variant {...props} />
    </Suspense>
  );
}

async function Variant({ searchParams }: PageProps<"/lab/screens/A1">) {
  const q = flat(await searchParams);
  const state: State = STATES.includes(q.state as State) ? (q.state as State) : "working";
  const working = state === "working";
  return (
    <>
      <LabHeader
        title="A1 · Advisees (R7b.1)"
        round="R7b · UX-P-07b"
        states={["first day", "working (late item, gate tags, data gathering, TDW 03, advisee-limit and pacing flags)", "loading"]}
      />
      <OptionGroups base="/lab/screens/A1" groups={[{ label: "State", links: STATES.map((s) => ({ label: s, query: `?state=${s}`, current: state === s })) }]} />
      <ThemeStack>
        <A1Demo
          adviseeLimitFlag={working}
          queue={
            working
              ? [
                  { id: "q1", kind: "gate_1a", student: "Juan Dela Cruz (mock)", milestone: "proposal", daysWaiting: 9, prId: "pr-1", milestoneId: "m-1" },
                  { id: "q2", kind: "tdw03", student: "Juan Dela Cruz (mock)", milestone: "proposal", daysWaiting: 6, prId: "pr-1", milestoneId: "m-1", upload: <MockScanUpload /> },
                  { id: "q3", kind: "gate_1b", student: "Maria Reyes (mock)", milestone: "pre_final", daysWaiting: 3, prId: "pr-2", milestoneId: "m-2" },
                  { id: "q4", kind: "data_gathering", student: "Ana Santos (mock)", milestone: "proposal", daysWaiting: 1, prId: null, milestoneId: "m-3" },
                  { id: "q5", kind: "consultation_request", student: "Maria Reyes (mock)", milestone: null, daysWaiting: 0, prId: null, milestoneId: null },
                ]
              : []
          }
          advisees={
            working
              ? [
                  { thesisId: "t1", student: "Juan Dela Cruz (mock)", milestone: "proposal", status: "READY", prId: "pr-1", attemptId: null, pacingFlag: true, openComments: 3, defenseDate: null, nextConsultation: at(14, 10) },
                  { thesisId: "t2", student: "Maria Reyes (mock)", milestone: "pre_final", status: "DEFENSE_SCHEDULED", prId: "pr-2", attemptId: "a-2", pacingFlag: false, openComments: 0, defenseDate: at(28, 9), nextConsultation: null },
                  { thesisId: "t3", student: "Ana Santos (mock)", milestone: "proposal", status: "CERTIFIED", prId: "pr-3", attemptId: null, pacingFlag: false, openComments: 1, defenseDate: null, nextConsultation: null },
                ]
              : []
          }
        />
      </ThemeStack>
      <div className="mt-6">
        <ThemeStack>
          <Demo title="Loading: the advisees preset (R7b)">
            <div className="w-full">
              <PageLoadingBlocks kind="advisees" label="Loading your advisees" />
            </div>
          </Demo>
        </ThemeStack>
      </div>
    </>
  );
}
