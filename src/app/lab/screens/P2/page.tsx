// /lab/screens/P2 (Task R7c.2): the real shared review view (src/app/_components/review-view.tsx, role panel_member)
// with mock slots and actions. Query: ?state=no-gate|gate1b|gate2|before-start|closed-window, ?commit=n, ?page=n.
// No Return (issue #84).
import { Suspense } from "react";
import { REVIEW_TEXT, type ReviewGate } from "@/app/_components/review-view";
import { PageLoadingBlocks } from "@/components/patterns/loading";
import { Demo, LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";
import { commitsFor, threadsFor } from "../../_mock/r5-data";
import { P2Demo } from "../../_mock/r7c-demos";

const STATES = ["no-gate", "gate1b", "gate2", "before-start", "closed-window"] as const;
type State = (typeof STATES)[number];

export default function Page(props: PageProps<"/lab/screens/P2">) {
  return (
    <Suspense fallback={<PageLoadingBlocks kind="workspace" label="Loading the lab page" />}>
      <Variant {...props} />
    </Suspense>
  );
}

async function Variant({ searchParams }: PageProps<"/lab/screens/P2">) {
  const q = flat(await searchParams);
  const state: State = STATES.includes(q.state as State) ? (q.state as State) : "gate1b";
  const final = state === "gate2" || state === "before-start" || state === "closed-window";
  const commits = commitsFor("panel");
  const selected = commits.find((c) => String(c.ordinal) === q.commit) ?? commits.at(-1) ?? null;
  const gate: ReviewGate =
    state === "gate1b" ? { kind: "gate1b", reason: q.own === "open" ? "You have open threads. Resolve them first." : undefined, locks: false } : state === "gate2" ? { kind: "gate2", reason: q.done === "1" ? "You already approved the final manuscript." : undefined } : { kind: "none" };
  const status = state === "gate2" || state === "closed-window" ? "CLOSED" : state === "before-start" ? "DEFENSE_SCHEDULED" : state === "gate1b" ? "COMMITTEE_APPOINTED" : "COMMITTEE_ENDORSED";
  const post = state === "before-start" ? "The comment window opens at the scheduled start of the Final Defense." : state === "closed-window" ? "You approved Gate 2. The comment window is closed for you." : undefined;
  const base = `/lab/screens/P2?state=${state}`;
  return (
    <>
      <LabHeader
        title="P2 · Manuscript reader and gates (R7c.2)"
        round="R7c · UX-P-07c"
        states={["no gate open", "Gate 1b (no Return)", "Gate 2 at Milestone 3", "Final Panel before the start (banner)", "comment window closed", "loading"]}
      />
      <OptionGroups
        base="/lab/screens/P2"
        groups={[
          { label: "State", links: STATES.map((s) => ({ label: s, query: `?state=${s}`, current: state === s })) },
          {
            label: "Blocked gate",
            links: [
              { label: "Gate 1b: own open thread", query: "?state=gate1b&own=open", current: q.own === "open" },
              { label: "Gate 2: already approved", query: "?state=gate2&done=1", current: q.done === "1" },
            ],
          },
        ]}
      />
      <ThemeStack>
        <P2Demo
          base={base}
          page={q.page ? Number(q.page) : undefined}
          identity={{ title: "Latency-aware task scheduling for campus edge networks", student: "Juan Dela Cruz (mock)", degreeLevel: "masters", committee: ["Dr. Ana Reyes (Lead Panel Member)", "Engr. Paolo Cruz (mock)"], milestone: final ? "Final" : "Proposal" }}
          status={status}
          milestoneCode={final ? "final" : "proposal"}
          returnReason={null}
          locked={state === "no-gate" || state === "before-start"}
          commits={commits}
          selectedId={selected?.id ?? null}
          readyId={commits.at(-1)?.id ?? null}
          threads={q.own === "open" ? threadsFor("panel") : threadsFor("panel").map((t) => (t.own ? { ...t, state: "RESOLVED" as const } : t))}
          gate={gate}
          banner={state === "before-start" ? REVIEW_TEXT.finalPanelBefore : undefined}
          postBlockedReason={post}
        />
      </ThemeStack>
      <div className="mt-6">
        <ThemeStack>
          <Demo title="Loading: the workspace preset (R5.7)">
            <div className="w-full">
              <PageLoadingBlocks kind="workspace" label="Loading the manuscript" />
            </div>
          </Demo>
        </ThemeStack>
      </div>
    </>
  );
}
