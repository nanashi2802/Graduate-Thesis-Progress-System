// /lab/screens/A4 (Task R7b.4): the real A4 view (src/app/_components/availability, role adviser) with mock props and actions.
// Query: ?state=first-day|requests|slots|busy. "Edit times" opens the side sheet.
import { Suspense } from "react";
import { PageLoadingBlocks } from "@/components/patterns/loading";
import { Demo, LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";
import { A4Demo } from "../../_mock/r7b-demos";

const STATES = ["first-day", "requests", "slots", "busy"] as const;
type State = (typeof STATES)[number];
/** Jan 2027, h:00 PHT. */
const at = (day: number, h: number) => new Date(Date.UTC(2027, 0, day, 0, (h - 8) * 60));

/** 19 January has five consultation times and six defense times. Most weekdays have some. */
const busy = () => {
  const slot = (id: string, kind: "consultation" | "defense", day: number, h: number, hours: number, n: number) => ({ id, kind, startsAt: at(day, h), endsAt: at(day, h + hours), mode: n % 3 === 2 ? ("online" as const) : ("in_person" as const), meetingLink: n % 3 === 2 ? "https://meet.example.test/busy" : null, status: "available" as "available" | "confirmed" | "pending", student: null as string | null });
  const other = [7, 8, 14, 18, 20, 21, 22, 25, 27, 28, 29].flatMap((d, i) => [slot(`c${d}`, "consultation", d, 8, 1, i), slot(`d${d}`, "defense", d, 13, 3, i)]);
  const day = [9.5, 11, 12.5, 14.5, 16].map((h, i) => slot(`cb${i}`, "consultation", 19, h, 0.5, i));
  const defense = [[8, 1.5], [10, 1], [11.5, 1], [13, 1.5], [15, 1], [16.5, 1.5]].map(([h, n], i) => slot(`db${i}`, "defense", 19, h!, n!, i));
  Object.assign(day[0]!, { status: "confirmed", student: "Ana Santos (mock)" });
  Object.assign(day[3]!, { status: "pending", student: "Juan Dela Cruz (mock)" });
  return [...other, ...day, ...defense];
};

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
          ...(state === "busy" ? busy() : []),
        ];
  return (
    <>
      <LabHeader title="A4 · Availability (R7b.4)" round="R7b · UX-P-07b" states={["first day", "requests (Confirm and Decline)", "slots only", "busy (many times)", "Edit times (side sheet)", "loading"]} />
      <OptionGroups base="/lab/screens/A4" groups={[{ label: "State", links: STATES.map((s) => ({ label: s, query: `?state=${s}`, current: state === s })) }]} />
      <ThemeStack>
        <A4Demo requests={requests} slots={slots} today={at(6, 8)} initialDay={state === "busy" ? "2027-01-19" : undefined} />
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
