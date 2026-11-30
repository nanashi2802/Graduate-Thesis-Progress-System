// /lab/screens/A4 (Task R7b.4): the real A4 view (src/app/adviser/availability/view.tsx) with mock props and actions.
// Query: ?state=first-day|requests|slots. R7b-c A: "Publish a slot" opens the 480 px side sheet. The live page keeps
// its old markup until gate UX-P-07b.
import { Suspense } from "react";
import { PageLoadingBlocks } from "@/components/patterns/loading";
import { Demo, LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";
import { A4Demo } from "../../_mock/r7b-demos";

const STATES = ["first-day", "requests", "slots"] as const;
type State = (typeof STATES)[number];
/** Jan 2027, h:00 PHT. */
const at = (day: number, h: number) => new Date(Date.UTC(2027, 0, day, h - 8));

export default function Page(props: PageProps<"/lab/screens/A4">) {
  return (
    <Suspense fallback={<PageLoadingBlocks kind="availability" label="Loading the lab page" />}>
      <Variant {...props} />
    </Suspense>
  );
}

async function Variant({ searchParams }: PageProps<"/lab/screens/A4">) {
  const q = flat(await searchParams);
  const state: State = STATES.includes(q.state as State) ? (q.state as State) : "requests";
  const requests =
    state === "requests"
      ? [
          { bookingId: "b1", student: "Juan Dela Cruz (mock)", startsAt: at(12, 10), endsAt: at(12, 11), agenda: "Chapter 3: the sampling method and the sample size for the two campuses" },
          { bookingId: "b2", student: "Maria Reyes (mock)", startsAt: at(14, 14), endsAt: at(14, 15), agenda: null },
        ]
      : [];
  const slots =
    state === "first-day"
      ? []
      : [
          { id: "s1", kind: "consultation" as const, startsAt: at(12, 10), endsAt: at(12, 11), mode: "in_person" as const, meetingLink: null, status: "pending" as const, student: "Juan Dela Cruz (mock)" },
          { id: "s2", kind: "consultation" as const, startsAt: at(13, 10), endsAt: at(13, 11), mode: "online" as const, meetingLink: "https://meet.example.test/abc-defg-hij", status: "available" as const, student: null },
          { id: "s3", kind: "consultation" as const, startsAt: at(15, 9), endsAt: at(15, 10), mode: "online" as const, meetingLink: "https://meet.example.test/xyz", status: "confirmed" as const, student: "Ana Santos (mock)" },
          { id: "s4", kind: "defense" as const, startsAt: at(26, 8), endsAt: at(26, 12), mode: "in_person" as const, meetingLink: null, status: "available" as const, student: null },
        ];
  return (
    <>
      <LabHeader title="A4 · Availability (R7b.4)" round="R7b · UX-P-07b" states={["first day", "requests (Confirm and Decline)", "slots only", "Publish a slot (side sheet)", "loading"]} />
      <OptionGroups base="/lab/screens/A4" groups={[{ label: "State", links: STATES.map((s) => ({ label: s, query: `?state=${s}`, current: state === s })) }]} />
      <ThemeStack>
        <A4Demo requests={requests} slots={slots} />
      </ThemeStack>
      <div className="mt-6">
        <ThemeStack>
          <Demo title="Loading: the availability preset (R7b)">
            <div className="w-full">
              <PageLoadingBlocks kind="availability" label="Loading your availability" />
            </div>
          </Demo>
        </ThemeStack>
      </div>
    </>
  );
}
