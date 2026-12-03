// /lab/screens/A2 (Task R7b.2): the real A2 view (src/app/_components/review-view.tsx, role adviser) with mock slots and actions.
// Query: ?state=first-day|not-met|met|locked, ?m=proposal|pre_final|final (the extra gate row), ?commit=n, ?page=n.
// R7c-b A: P2 uses the same view with the Panel Member role (/lab/screens/P2).
import { Suspense } from "react";
import { PageLoadingBlocks } from "@/components/patterns/loading";
import type { ReviewGate } from "@/app/_components/review-view";
import { Demo, LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";
import { commitsFor, threadsFor } from "../../_mock/r5-data";
import { A2Demo } from "../../_mock/r7b-demos";

const STATES = ["first-day", "not-met", "met", "locked"] as const;
type State = (typeof STATES)[number];
const MILESTONES = ["proposal", "pre_final", "final"] as const;
type M = (typeof MILESTONES)[number];
const NAME: Record<M, string> = { proposal: "Proposal", pre_final: "Pre-Final", final: "Final" };

export default function Page(props: PageProps<"/lab/screens/A2">) {
  return (
    <Suspense fallback={<PageLoadingBlocks kind="workspace" label="Loading the lab page" />}>
      <Variant {...props} />
    </Suspense>
  );
}

async function Variant({ searchParams }: PageProps<"/lab/screens/A2">) {
  const q = flat(await searchParams);
  const state: State = STATES.includes(q.state as State) ? (q.state as State) : "not-met";
  const m: M = MILESTONES.includes(q.m as M) ? (q.m as M) : "proposal";
  const first = state === "first-day";
  const commits = first ? [] : commitsFor("adviser");
  const selected = commits.find((c) => String(c.ordinal) === q.commit) ?? commits.at(-1) ?? null;
  const all = first ? [] : threadsFor("adviser");
  const threads = state === "met" || state === "locked" ? all.map((t) => (t.own ? { ...t, state: "RESOLVED" as const } : t)) : all;
  // Gate 1a at Proposal and Pre-Final (READY); Gate 1b at the Final (the Adviser is on the Final Panel's gate too).
  const gate1b = m === "final";
  const reason = state === "not-met" ? "You have open threads. Resolve them first." : state === "met" && m === "pre_final" && q.ipmo === "fail" ? "The IPMO check has not passed." : undefined;
  const gate: ReviewGate = first
    ? { kind: "none" }
    : state === "locked"
      ? { kind: "waiting", text: "Your Evaluation Committee endorsed v4. The manuscript is locked until the defense closes." }
      : gate1b
        ? { kind: "gate1b", reason: state === "met" && q.rev === "fail" ? "Accept the Pre-Final revisions first." : reason, locks: false }
        : { kind: "gate1a", reason };
  const status = first ? "DRAFT" : state === "locked" ? "COMMITTEE_ENDORSED" : gate1b ? "COMMITTEE_APPOINTED" : "READY";
  const base = `/lab/screens/A2?state=${state}&m=${m}`;
  const link = (patch: Record<string, string>) => `?${new URLSearchParams({ state, m, ...patch }).toString()}`;
  return (
    <>
      <LabHeader
        title="A2 · Review and gates (R7b.2)"
        round="R7b · UX-P-07b"
        states={["first day (no Ready commit)", "conditions not met", "all met", "locked", "Milestone 2: IPMO row", "Milestone 3: Pre-Final revisions row", "loading"]}
      />
      <OptionGroups
        base="/lab/screens/A2"
        groups={[
          { label: "State", links: STATES.map((s) => ({ label: s, query: link({ state: s }), current: state === s })) },
          { label: "Milestone", links: MILESTONES.map((x) => ({ label: NAME[x], query: link({ m: x }), current: m === x })) },
          {
            label: "Extra row fails (with all met)",
            links: [
              { label: "IPMO (Pre-Final)", query: link({ state: "met", m: "pre_final", ipmo: "fail" }), current: q.ipmo === "fail" },
              { label: "Revisions (Final)", query: link({ state: "met", m: "final", rev: "fail" }), current: q.rev === "fail" },
            ],
          },
        ]}
      />
      <ThemeStack>
        <A2Demo
          base={base}
          page={q.page ? Number(q.page) : undefined}
          identity={{
            title: "Latency-aware task scheduling for campus edge networks",
            student: "Juan Dela Cruz (mock)",
            degreeLevel: "masters",
            committee: ["Dr. Ana Reyes (Lead Panel Member)", "Engr. Paolo Cruz (mock)"],
            milestone: NAME[m],
          }}
          status={status}
          milestoneCode={m}
          returnReason={null}
          locked={state === "locked"}
          commits={commits}
          selectedId={selected?.id ?? null}
          readyId={first ? null : (commits.at(-1)?.id ?? null)}
          threads={threads}
          gate={gate}
          postBlockedReason={first ? "Upload a commit first." : state === "locked" ? "The comment window is closed." : undefined}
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
