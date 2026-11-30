// /lab/screens/A3 (Task R7b.3): the real A3 view (src/app/adviser/consultations/view.tsx) with mock props and actions.
// Query: ?state=first-day|one|all|many, ?student=<id> (a chip). The live page keeps its old markup until gate UX-P-07b.
import { Suspense } from "react";
import type { A3Advisee } from "@/app/adviser/consultations/view";
import { PageLoadingBlocks } from "@/components/patterns/loading";
import { Demo, LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";
import { A3Demo } from "../../_mock/r7b-demos";

const STATES = ["first-day", "one", "all", "many"] as const;
type State = (typeof STATES)[number];
/** Jan 2027, h:00 PHT. */
const at = (day: number, h: number) => new Date(Date.UTC(2027, 0, day, h - 8));

const juan: A3Advisee = {
  thesisId: "t1",
  student: "Juan Dela Cruz (mock)",
  current: "pre_final",
  phases: [
    {
      milestoneId: "m1",
      code: "proposal",
      status: "CERTIFIED",
      entries: [
        { id: "e1", heldAt: at(5, 10), place: "Room 301", topic: "Research questions", recommendations: "Narrow the scope to two campuses.", confirmed: true },
        { id: "e2", heldAt: at(12, 10), place: "Google Meet", topic: "Sampling", recommendations: null, confirmed: true },
      ],
      tdw03: { state: "verified", requiredItemId: "i1" },
    },
    {
      milestoneId: "m2",
      code: "pre_final",
      status: "DRAFT",
      entries: [
        { id: "e3", heldAt: at(19, 14), place: "Room 301", topic: "Chapter 4 tables", recommendations: "Add the units to Table 4.", confirmed: true },
        { id: "e4", heldAt: at(26, 14), place: "Google Meet", topic: "Results discussion", recommendations: null, confirmed: false },
        { id: "e5", heldAt: at(28, 9), place: "Room 301", topic: null, recommendations: null, confirmed: false },
      ],
      tdw03: { state: "not_started", requiredItemId: "i2" },
    },
  ],
  toLog: [{ bookingId: "b1", startsAt: at(29, 10), endsAt: at(29, 11), mode: "in_person", started: true }],
  lastMeeting: at(28, 9),
  nextMeeting: at(31, 10),
};
const first: A3Advisee = { ...juan, thesisId: "t0", student: "Ana Santos (mock)", current: "proposal", phases: [{ milestoneId: "m0", code: "proposal", status: "DRAFT", entries: [], tdw03: { state: "not_started", requiredItemId: "i0" } }], toLog: [], lastMeeting: null, nextMeeting: null };
const maria: A3Advisee = { ...first, thesisId: "t2", student: "Maria Reyes (mock)", nextMeeting: at(30, 13) };

export default function Page(props: PageProps<"/lab/screens/A3">) {
  return (
    <Suspense fallback={<PageLoadingBlocks kind="consultations" label="Loading the lab page" />}>
      <Variant {...props} />
    </Suspense>
  );
}

async function Variant({ searchParams }: PageProps<"/lab/screens/A3">) {
  const q = flat(await searchParams);
  const state: State = STATES.includes(q.state as State) ? (q.state as State) : "all";
  const advisees =
    state === "first-day"
      ? [first]
      : state === "one"
        ? [juan]
        : state === "all"
          ? [first, juan, maria]
          : Array.from({ length: 10 }, (_, i) => ({ ...first, thesisId: `t${i + 10}`, student: `Advisee ${String(i + 1).padStart(2, "0")} (mock)` })).concat(juan);
  // The chips and the overview links use `?student=`; the lab keeps the state in the query too.
  return (
    <>
      <LabHeader
        title="A3 · Consultations (R7b.3)"
        round="R7b · UX-P-07b"
        states={["first day (one advisee, empty log)", "one advisee (phase tabs, entries to confirm, TDW 03 card)", "all advisees (chips, overview)", "more than 8 advisees (select, R7b-e)", "loading"]}
      />
      <OptionGroups base="/lab/screens/A3" groups={[{ label: "State", links: STATES.map((s) => ({ label: s, query: `?state=${s}`, current: state === s })) }]} />
      <p className="mb-4 text-sm text-muted-foreground">The chips and the &quot;Open log&quot; links go to the live query (?student=…). In the lab, add &amp;state=all to keep the advisee list.</p>
      <ThemeStack>
        <A3Demo advisees={advisees} selected={typeof q.student === "string" ? q.student : null} />
      </ThemeStack>
      <div className="mt-6">
        <ThemeStack>
          <Demo title="Loading: the consultations preset (R7b)">
            <div className="w-full">
              <PageLoadingBlocks kind="consultations" label="Loading the consultations" />
            </div>
          </Demo>
        </ThemeStack>
      </div>
    </>
  );
}
