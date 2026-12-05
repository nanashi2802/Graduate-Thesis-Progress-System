// /lab/screens/S5 (Task R7a.6): the real S5 view (src/app/student/defense/[defenseId]/view.tsx) with mock props.
// Query: ?state=not-ready|verified|second. Data addition D-1 (approved 28 Nov 2026): the member names and designations.
// The live page keeps its old markup until gate UX-P-07a.
import { Suspense } from "react";
import { ResultsView } from "@/app/student/defense/[defenseId]/view";
import { PageLoadingBlocks } from "@/components/patterns/loading";
import { Demo, LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";

const STATES = ["not-ready", "verified", "second"] as const;
type State = (typeof STATES)[number];

export default function Page(props: PageProps<"/lab/screens/S5">) {
  return (
    <Suspense fallback={<PageLoadingBlocks kind="results" label="Loading the lab page" />}>
      <Variant {...props} />
    </Suspense>
  );
}

async function Variant({ searchParams }: PageProps<"/lab/screens/S5">) {
  const q = flat(await searchParams);
  const state: State = STATES.includes(q.state as State) ? (q.state as State) : "verified";
  const identity = { title: "Latency-aware task scheduling for campus edge networks", degreeLevel: "masters" as const, milestone: "Proposal", defenseDate: "Tue 12 Jan 2027, 09:00 PHT" };
  return (
    <>
      <LabHeader title="S5 · Defense results (R7a.6)" round="R7a · UX-P-07a" states={["not ready (before the verification)", "verified (D-1 member names)", "second attempt with history", "loading"]} />
      <OptionGroups base="/lab/screens/S5" groups={[{ label: "State", links: STATES.map((s) => ({ label: s, query: `?state=${s}`, current: state === s })) }]} />
      <ThemeStack>
        <div className="mx-auto w-full max-w-[960px]">
          <ResultsView
            identity={identity}
            attemptNo={state === "second" ? 2 : 1}
            results={
              state === "not-ready"
                ? null
                : {
                    verdict: "approved_with_revisions",
                    members: [
                      { name: "Dr. Maria Santos (mock)", designation: "Adviser", total: 88, actionTaken: "approved_with_revisions" },
                      { name: "Dr. Jose Reyes (mock)", designation: "Lead Panel Member", total: 91.5, actionTaken: "approved" },
                      { name: "Dr. Ana Lim (mock)", designation: "Panel Member", total: 84, actionTaken: "approved_with_revisions" },
                    ],
                    minutes: "The panel asks for 2 more test sites and a sample-size table in Chapter 3.",
                    nextSteps: [
                      { id: "r1", body: "Add 2 more test sites to the data gathering plan.", done: false },
                      { id: "r2", body: "Add a sample-size table to Chapter 3.", done: true },
                    ],
                  }
            }
            history={
              state === "second"
                ? [
                    { id: "a1", attemptNo: 1, label: "Disapproved" },
                    { id: "a2", attemptNo: 2, label: "Approved with Revisions" },
                  ]
                : [{ id: "a1", attemptNo: 1, label: state === "not-ready" ? "Results not ready" : "Approved with Revisions" }]
            }
          />
        </div>
      </ThemeStack>
      <div className="mt-6">
        <ThemeStack>
          <Demo title="Loading: the S5 preset (R7a.6)">
            <div className="w-full max-w-[960px]">
              <PageLoadingBlocks kind="results" label="Loading the defense results" />
            </div>
          </Demo>
        </ThemeStack>
      </div>
    </>
  );
}
