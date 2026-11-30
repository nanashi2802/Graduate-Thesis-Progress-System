// /lab/screens/S1 (Task R7a.1): the real S1 view (src/app/student/dashboard/view.tsx) with mock props.
// Query: ?state=first-day|working|waiting|locked|no-record, ?form=1 (gap D-5, approved: the Docket form link while the next action is to choose a date).
// The live page keeps its old markup until gate UX-P-07a (IMPLEMENTATION_PLAN.md §11 step 6).
import { Suspense } from "react";
import { DashboardView } from "@/app/student/dashboard/view";
import { docketFormLink } from "@/app/student/process/steps";
import { PageLoadingBlocks } from "@/components/patterns/loading";
import { Demo, LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";
import { S1Demo } from "../../_mock/r7-demos";

const STATES = ["first-day", "working", "waiting", "locked", "no-record"] as const;
type State = (typeof STATES)[number];

export default function Page(props: PageProps<"/lab/screens/S1">) {
  return (
    <Suspense fallback={<PageLoadingBlocks kind="student-dashboard" label="Loading the lab page" />}>
      <Variant {...props} />
    </Suspense>
  );
}

function propsFor(state: State, form: boolean): Parameters<typeof S1Demo>[0] {
  const base: Parameters<typeof S1Demo>[0] = {
    identity: { title: "Latency-aware task scheduling for campus edge networks", degreeLevel: "masters", titleEditable: true },
    docket: {
      current: 1,
      completed: [],
      milestone: "Proposal",
      status: form ? "COMMITTEE_ENDORSED" : "DRAFT",
      blocker: null,
      action: form
        ? { label: "Choose a date", href: "#", text: "Choose a defense date at least 7 days after Gate 1b." }
        : { label: "Open the manuscript", href: "#", text: "Upload your manuscript, then mark it Ready for your Adviser." },
      formLink: form ? (docketFormLink("proposal", "Choose a date") ?? undefined) : undefined,
      processLink: true,
    },
    residency: null,
    keyDates: [],
    checklist: { label: "This milestone · Proposal", items: [] },
    adviser: { name: "Dr. Maria Santos (mock)", openComments: 0, anyComments: false, nextConsultation: null },
    defenseHref: null,
  };
  if (state === "first-day") return base;
  const working: Parameters<typeof S1Demo>[0] = {
    ...base,
    docket: { ...base.docket, current: 2, completed: [1], milestone: "Pre-Final", status: "DRAFT", processLink: false, action: { label: "Open the manuscript", href: "#", text: "Answer the open comments, then mark a version Ready." } },
    residency: "Your residency period ends on Thu 31 Dec 2026, in 33 days.",
    keyDates: [
      { label: "Earliest defense date", value: "Mon 18 Jan 2027" },
      { label: "Target date", value: "Fri 26 Feb 2027" },
    ],
    checklist: {
      label: "This milestone · Pre-Final",
      items: [
        { id: "tdw03", label: "TDW 03 submitted", done: true },
        { id: "or", label: "Official receipt verified", done: false },
      ],
    },
    adviser: { name: "Dr. Maria Santos (mock)", openComments: 4, anyComments: true, nextConsultation: "Tue 12 Jan 2027, 09:00 PHT" },
    defenseHref: "#",
  };
  if (state === "working") return working;
  if (state === "waiting") {
    return { ...working, docket: { ...working.docket, status: "READY", action: null, blocker: "Your Adviser reads v4. Your Adviser acts." } };
  }
  // Locked: after Gate 1b the title is a record (R7a-d A).
  return {
    ...working,
    identity: { ...working.identity, titleEditable: false },
    docket: { ...working.docket, status: "DATE_PROPOSED", action: null, blocker: "The Coordinator confirms your defense date. The Coordinator acts." },
  };
}

async function Variant({ searchParams }: PageProps<"/lab/screens/S1">) {
  const q = flat(await searchParams);
  const state: State = STATES.includes(q.state as State) ? (q.state as State) : "first-day";
  const form = q.form === "1";
  const query = (patch: Record<string, string | undefined>) => {
    const next = { state: state === "first-day" ? undefined : state, form: form ? "1" : undefined, ...patch };
    const s = Object.entries(next)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => `${k}=${v}`)
      .join("&");
    return s ? `?${s}` : "";
  };
  return (
    <>
      <LabHeader
        title="S1 · Dashboard (R7a.1)"
        round="R7a · UX-P-07a"
        states={["first day", "working (with the residency flag)", "waiting (no action)", "locked title (R7a-d A)", "no record", "Docket form link (gap D-5)", "loading"]}
      />
      <OptionGroups
        base="/lab/screens/S1"
        groups={[
          {
            label: "State",
            links: STATES.map((s) => ({ label: s, query: query({ state: s === "first-day" ? undefined : s }), current: state === s })),
          },
          {
            label: "Gap D-5: form link",
            note: "Approved (D-5). While the next action is to choose a date, the Docket links the blank endorsement form of the step: TDW 07, 09 or 12. No new data.",
            links: [
              { label: "Hidden (live)", query: query({ form: undefined }), current: !form, recommended: true },
              { label: "Shown (mock)", query: query({ form: "1" }), current: form },
            ],
          },
        ]}
      />
      <ThemeStack>
        <div className="mx-auto w-full max-w-[960px]">{state === "no-record" ? <DashboardView record={false} /> : <S1Demo {...propsFor(state, form)} />}</div>
      </ThemeStack>
      <div className="mt-6">
        <ThemeStack>
          <Demo title="Loading: the S1 preset (R7a.1)">
            <div className="w-full max-w-[960px]">
              <PageLoadingBlocks kind="student-dashboard" label="Loading the dashboard" />
            </div>
          </Demo>
        </ThemeStack>
      </div>
    </>
  );
}
