// /lab/screens/P1 (Task R7c.1): the real P1 view (src/app/panel/dashboard/view.tsx) with mock props.
// Query: ?state=first-day|locked|working. D-9 B: the queue by defense date. D-10 A: the held date after the close.
import { Suspense } from "react";
import { PanelDashboardView, type P1Assignment } from "@/app/panel/dashboard/view";
import { PageLoadingBlocks } from "@/components/patterns/loading";
import { Demo, LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";

const STATES = ["first-day", "locked", "working"] as const;
type State = (typeof STATES)[number];
const at = (month: number, day: number, h = 9) => new Date(Date.UTC(2027, month - 1, day, h - 8));

const row = (over: Partial<P1Assignment>): P1Assignment => ({
  milestoneId: "m1",
  student: "Juan Dela Cruz (mock)",
  milestone: "proposal",
  status: "COMMITTEE_APPOINTED",
  designation: "none",
  isSubstitute: false,
  prId: "pr-1",
  attemptId: null,
  access: { open: true },
  actionRequired: null,
  defense: null,
  ...over,
});

const WORKING: P1Assignment[] = [
  row({ milestoneId: "m1", designation: "lead_panel_member", actionRequired: "Review the commit and endorse it (Gate 1b)." }),
  row({ milestoneId: "m2", student: "Maria Santos (mock)", milestone: "pre_final", status: "DEFENSE_SCHEDULED", attemptId: "att-2", actionRequired: "Save your evaluation sheet.", defense: { startsAt: at(2, 1), roomOrLink: "Room 301", status: "scheduled" } }),
  row({ milestoneId: "m3", student: "Paolo Reyes (mock)", milestone: "final", status: "DEFENSE_SCHEDULED", designation: "panel_chair", attemptId: "att-3", actionRequired: "Record the verdict.", defense: { startsAt: at(1, 25), roomOrLink: "Online", status: "scheduled" } }),
  row({ milestoneId: "m4", student: "Ana Lim (mock)", status: "CLOSED", attemptId: "att-4", defense: { startsAt: at(1, 11), roomOrLink: "Room 204", status: "closed" } }),
  row({ milestoneId: "m5", student: "Ben Tan (mock)", milestone: "pre_final", status: "COMMITTEE_ENDORSED", isSubstitute: true }),
];
const LOCKED: P1Assignment[] = [
  row({ access: { open: false, ended: false, reason: "Record the appointment form first." } }),
  row({ milestoneId: "m6", student: "Rosa Cruz (mock)", milestone: "final", status: "CLOSED", access: { open: false, ended: true, reason: "Access to the manuscript has ended." }, attemptId: "att-6", defense: { startsAt: at(1, 4), roomOrLink: "Room 301", status: "closed" } }),
];

export default function Page(props: PageProps<"/lab/screens/P1">) {
  return (
    <Suspense fallback={<PageLoadingBlocks kind="advisees" label="Loading the lab page" />}>
      <Variant {...props} />
    </Suspense>
  );
}

async function Variant({ searchParams }: PageProps<"/lab/screens/P1">) {
  const q = flat(await searchParams);
  const state: State = STATES.includes(q.state as State) ? (q.state as State) : "working";
  const assignments = state === "first-day" ? [] : state === "locked" ? LOCKED : WORKING;
  return (
    <>
      <LabHeader title="P1 · Assignments (R7c.1)" round="R7c · UX-P-07c" states={["first day", "access locked and ended", "working (queue by defense date, held date)", "loading"]} />
      <OptionGroups base="/lab/screens/P1" groups={[{ label: "State", links: STATES.map((s) => ({ label: s, query: `?state=${s}`, current: state === s })) }]} />
      <ThemeStack>
        <PanelDashboardView assignments={assignments} />
      </ThemeStack>
      <div className="mt-6">
        <ThemeStack>
          <Demo title="Loading: the advisees preset (R7b), used for P1">
            <div className="w-full">
              <PageLoadingBlocks kind="advisees" label="Loading the assignments" />
            </div>
          </Demo>
        </ThemeStack>
      </div>
    </>
  );
}
