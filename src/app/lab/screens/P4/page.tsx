// /lab/screens/P4 (Task R7c.4): the real P4 view (src/app/panel/defense/[defenseId]/view.tsx) with mock props.
// Query: ?state=before|member|seat-before|seat-open|verified|final. R7c-a A: tabs. R7c-c A: the shared sheet.
import { Suspense } from "react";
import type { PanelDefenseViewProps } from "@/app/panel/defense/[defenseId]/view";
import { PageLoadingBlocks } from "@/components/patterns/loading";
import { Demo, LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";
import { P4Demo } from "../../_mock/r7c-demos";

const STATES = ["before", "member", "seat-before", "seat-open", "verified", "final"] as const;
type State = (typeof STATES)[number];

const RUBRIC = [
  { id: "r1", code: "A1", name: "Statement of the problem", weight: 20 },
  { id: "r2", code: "A2", name: "Review of related literature", weight: 20 },
  { id: "r3", code: "A3", name: "Methodology", weight: 30 },
  { id: "r4", code: "A4", name: "Presentation and defense", weight: 30 },
];

export default function Page(props: PageProps<"/lab/screens/P4">) {
  return (
    <Suspense fallback={<PageLoadingBlocks kind="defense-day" label="Loading the lab page" />}>
      <Variant {...props} />
    </Suspense>
  );
}

async function Variant({ searchParams }: PageProps<"/lab/screens/P4">) {
  const q = flat(await searchParams);
  const state: State = STATES.includes(q.state as State) ? (q.state as State) : "seat-open";
  const final = state === "final";
  const filled = state === "verified" || state === "seat-open" || final;
  const seat = state === "seat-before" || state === "seat-open" || final;
  const props: Omit<PanelDefenseViewProps, "onSave" | "onRecord" | "onMarkHeld"> = {
    identity: { title: "Latency-aware task scheduling for campus edge networks", student: "Juan Dela Cruz (mock)", degreeLevel: "masters", milestone: final ? "Final" : "Proposal", when: "Mon 1 Feb 2027, 09:00 PHT", place: "Room 301, CpE Building" },
    status: "DEFENSE_SCHEDULED",
    isSubstitute: q.sub === "1",
    phase: state === "before" ? "before" : state === "verified" ? "verified" : "open",
    form: final ? "TDW_13" : "TDW_08",
    rows: RUBRIC.map((r, i) => ({ ...r, score: filled ? [18, 17, 26, 27][i]! : i < 2 ? [18, 17][i]! : null })),
    comments: filled ? { general_observations: "Clear problem statement. Add the sample size to Chapter 3." } : {},
    actionTaken: filled ? "approved_with_revisions" : null,
    blockedReason: undefined,
    sheets: { saved: 3, expected: 4 },
    manuscriptHref: final ? "/lab/screens/P2?state=gate2" : null,
    verdict: seat
      ? {
          members: [
            { name: "Dr. Ana Reyes (mock)", designation: final ? "Panel Chair" : "Lead Panel Member", total: 88, actionTaken: "approved_with_revisions" },
            { name: "Engr. Paolo Cruz (mock)", total: 91, actionTaken: "approved", differs: q.differs === "1" },
            { name: "Dr. Liza Tan (mock)", total: 85, actionTaken: "approved_with_revisions" },
            { name: "Dr. Mark Uy (mock)", total: null, actionTaken: null },
          ],
          canRecord: state !== "seat-before",
          reason: state === "seat-before" ? "The verdict is for the defense date or later." : undefined,
          recorded: q.differs === "1" ? "approved_with_revisions" : null,
          closed: false,
          heldReason: "Record the verdict before you mark the defense held.",
          updatedAt: new Date("2027-02-01T06:05:00Z"),
        }
      : null,
  };
  const link = (patch: Record<string, string>) => `?${new URLSearchParams({ state, ...patch }).toString()}`;
  return (
    <>
      <LabHeader
        title="P4 · Defense Day and verdict (R7c.4)"
        round="R7c · UX-P-07c"
        states={["before the start", "member (no Verdict tab)", "verdict seat before the date", "verdict seat open (missing-sheet flag)", "verified", "Final (Manuscript and comments tab)", "substitute banner", "Action Taken differs", "loading"]}
      />
      <OptionGroups
        base="/lab/screens/P4"
        groups={[
          { label: "State", links: STATES.map((s) => ({ label: s, query: `?state=${s}`, current: state === s })) },
          {
            label: "Extras",
            links: [
              { label: "Substitute", query: link({ sub: "1" }), current: q.sub === "1" },
              { label: "Action Taken differs", query: link({ state: "seat-open", differs: "1" }), current: q.differs === "1" },
            ],
          },
        ]}
      />
      <ThemeStack>
        <P4Demo {...props} />
      </ThemeStack>
      <div className="mt-6">
        <ThemeStack>
          <Demo title="Loading: the Defense Day preset (R7b)">
            <div className="w-full">
              <PageLoadingBlocks kind="defense-day" label="Loading Defense Day" />
            </div>
          </Demo>
        </ThemeStack>
      </div>
    </>
  );
}
