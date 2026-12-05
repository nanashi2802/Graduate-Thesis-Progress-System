// /lab/screens/P3 (Task R7c.3): the real shared availability view (src/app/_components/availability, role
// panel_member) with mock props. Query: ?state=first-day|slots. Defense slots only, no kind field, no requests.
import { Suspense } from "react";
import { PageLoadingBlocks } from "@/components/patterns/loading";
import { Demo, LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";
import { P3Demo } from "../../_mock/r7c-demos";

const STATES = ["first-day", "slots"] as const;
type State = (typeof STATES)[number];
const at = (day: number, h: number) => new Date(Date.UTC(2027, 1, day, h - 8));

export default function Page(props: PageProps<"/lab/screens/P3">) {
  return (
    <Suspense fallback={<PageLoadingBlocks kind="availability" label="Loading the lab page" />}>
      <Variant {...props} />
    </Suspense>
  );
}

async function Variant({ searchParams }: PageProps<"/lab/screens/P3">) {
  const q = flat(await searchParams);
  const state: State = STATES.includes(q.state as State) ? (q.state as State) : "slots";
  const slots =
    state === "first-day"
      ? []
      : [
          { id: "s1", kind: "defense" as const, startsAt: at(1, 9), endsAt: at(1, 12), mode: "in_person" as const, meetingLink: null, status: "available" as const, student: null },
          { id: "s2", kind: "defense" as const, startsAt: at(3, 13), endsAt: at(3, 16), mode: "online" as const, meetingLink: "https://meet.example.test/def", status: "available" as const, student: null },
          { id: "s3", kind: "defense" as const, startsAt: at(5, 9), endsAt: at(5, 12), mode: "in_person" as const, meetingLink: null, status: "confirmed" as const, student: "Juan Dela Cruz (mock)" },
        ];
  return (
    <>
      <LabHeader title="P3 · Availability (R7c.3)" round="R7c · UX-P-07c" states={["first day", "slots (defense only)", "Publish a slot side sheet (no kind field)", "loading"]} />
      <OptionGroups base="/lab/screens/P3" groups={[{ label: "State", links: STATES.map((s) => ({ label: s, query: `?state=${s}`, current: state === s })) }]} />
      <ThemeStack>
        <P3Demo slots={slots} />
      </ThemeStack>
      <div className="mt-6">
        <ThemeStack>
          <Demo title="Loading: the availability preset (R7b)">
            <div className="w-full">
              <PageLoadingBlocks kind="availability" label="Loading the availability" />
            </div>
          </Demo>
        </ThemeStack>
      </div>
    </>
  );
}
