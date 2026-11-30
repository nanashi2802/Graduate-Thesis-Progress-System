// /lab/screens/A5 (Task R7b.5): the real A5 view (src/app/adviser/defense/[defenseId]/view.tsx) with mock props.
// Query: ?state=before|open|verified|final, ?form=TDW_08|TDW_10. R7b-d B: TDW 10 on form-field. The live page keeps
// its old markup until gate UX-P-07b.
import { Suspense } from "react";
import type { AdviserDefenseViewProps } from "@/app/adviser/defense/[defenseId]/view";
import { PageLoadingBlocks } from "@/components/patterns/loading";
import { Demo, LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";
import { A5Demo } from "../../_mock/r7b-demos";

const STATES = ["before", "open", "verified", "final"] as const;
type State = (typeof STATES)[number];
const FORMS = ["TDW_08", "TDW_10"] as const;
type Form = (typeof FORMS)[number];

const RUBRIC = [
  { id: "r1", code: "A1", name: "Statement of the problem", weight: 20 },
  { id: "r2", code: "A2", name: "Review of related literature", weight: 20 },
  { id: "r3", code: "A3", name: "Methodology", weight: 30 },
  { id: "r4", code: "A4", name: "Presentation and defense", weight: 30 },
];

export default function Page(props: PageProps<"/lab/screens/A5">) {
  return (
    <Suspense fallback={<PageLoadingBlocks kind="defense-day" label="Loading the lab page" />}>
      <Variant {...props} />
    </Suspense>
  );
}

async function Variant({ searchParams }: PageProps<"/lab/screens/A5">) {
  const q = flat(await searchParams);
  const state: State = STATES.includes(q.state as State) ? (q.state as State) : "open";
  const form: Form = FORMS.includes(q.form as Form) ? (q.form as Form) : "TDW_08";
  const filled = state === "verified";
  const final = state === "final";
  const props: Omit<AdviserDefenseViewProps, "onSave"> = {
    identity: {
      title: "Latency-aware task scheduling for campus edge networks",
      student: "Juan Dela Cruz (mock)",
      degreeLevel: "masters",
      milestone: final ? "Final" : form === "TDW_10" ? "Pre-Final" : "Proposal",
      when: "Mon 1 Feb 2027, 09:00 PHT",
      place: "Room 301, CpE Building",
    },
    status: final ? "DEFENSE_HELD" : "DEFENSE_SCHEDULED",
    phase: state,
    form: final ? "TDW_13" : form,
    rows: final || form === "TDW_10" ? [] : RUBRIC.map((r, i) => ({ ...r, score: filled ? [18, 17, 26, 27][i]! : i < 2 ? [18, 17][i]! : null })),
    comments: filled ? { general_observations: "Clear problem statement. Add the sample size to Chapter 3.", chapter_1: "Clarify the scope.", chapter_3: "Add the sample size." } : {},
    actionTaken: filled ? "approved_with_revisions" : null,
    blockedReason: undefined,
    verdict: final ? "approved_with_revisions" : null,
    sheets: { saved: final ? 4 : 1, expected: 4 },
  };
  const link = (patch: Record<string, string>) => `?${new URLSearchParams({ state, form, ...patch }).toString()}`;
  return (
    <>
      <LabHeader title="A5 · Defense Day (R7b.5)" round="R7b · UX-P-07b" states={["before the start", "open", "verified (read only, done stamp)", "Final (no sheet, results)", "TDW 10 (comments only)", "loading"]} />
      <OptionGroups
        base="/lab/screens/A5"
        groups={[
          { label: "State", links: STATES.map((s) => ({ label: s, query: link({ state: s }), current: state === s })) },
          { label: "Form", links: FORMS.map((f) => ({ label: f.replace("_", " "), query: link({ form: f }), current: form === f })) },
        ]}
      />
      <ThemeStack>
        <A5Demo {...props} />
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
