// /lab/screens/S4 (Task R7a.5): the real S4 view (src/app/student/schedule/view.tsx) with mock props and mock actions.
// Query: ?state=first-day|working|gate1b|proposed. The live page keeps its old markup until gate UX-P-07a.
// Decisions shown as built: R7a-b A (tabs), R7a-e A (the log in the Consultations tab), R7a-f A (a declined request).
import { Suspense } from "react";
import { PageLoadingBlocks } from "@/components/patterns/loading";
import { Demo, LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";
import { S4Demo } from "../../_mock/r7-demos";

const STATES = ["first-day", "working", "gate1b", "proposed"] as const;
type State = (typeof STATES)[number];
/** 12 Jan 2027, h:00 PHT. */
const at = (day: number, h: number) => new Date(Date.UTC(2027, 0, day, h - 8));

export default function Page(props: PageProps<"/lab/screens/S4">) {
  return (
    <Suspense fallback={<PageLoadingBlocks kind="schedule" label="Loading the lab page" />}>
      <Variant {...props} />
    </Suspense>
  );
}

async function Variant({ searchParams }: PageProps<"/lab/screens/S4">) {
  const q = flat(await searchParams);
  const state: State = STATES.includes(q.state as State) ? (q.state as State) : "working";
  const first = state === "first-day";
  const locked = { block: "Locked until Gate 1b.", nextStep: "Your Evaluation Committee endorses the manuscript at Gate 1b.", earliest: null, proposed: null, freeDays: [], formHref: "/forms/TDW-07.doc" };
  const defense =
    state === "gate1b"
      ? { block: null, nextStep: null, earliest: at(18, 0), proposed: null, freeDays: [{ day: "2027-01-15", times: ["13:00 to 16:00"] }, { day: "2027-01-19", times: ["09:00 to 12:00", "14:00 to 16:00"] }, { day: "2027-01-22", times: ["13:00 to 16:00"] }, { day: "2027-01-29", times: ["13:00 to 16:00"] }], formHref: "/forms/TDW-07.doc" }
      : state === "proposed"
        ? { ...locked, block: "A date is proposed already.", nextStep: null, proposed: { date: "Mon 18 Jan 2027", state: "proposed" as const, confirmed: null } }
        : locked;
  return (
    <>
      <LabHeader title="S4 · Schedule (R7a.5)" round="R7a · UX-P-07a" states={["first day (no slots)", "working (slots, requests, log)", "after Gate 1b (calendar)", "date proposed", "loading"]} />
      <OptionGroups
        base="/lab/screens/S4"
        groups={[{ label: "State", links: STATES.map((s) => ({ label: s, query: `?state=${s}`, current: state === s })) }]}
      />
      <ThemeStack>
        <div className="mx-auto w-full max-w-[960px]">
          <S4Demo
            slots={first ? [] : [
              { id: "s1", startsAt: at(12, 9), endsAt: at(12, 10), mode: "in_person", place: null },
              { id: "s2", startsAt: at(13, 14), endsAt: at(13, 15), mode: "online", place: null },
            ]}
            adviserHasSlots={!first}
            nextBooking={first ? null : { startsAt: at(15, 10), endsAt: at(15, 11), mode: "online", place: null, meetingLink: "https://meet.example.test/abc", agenda: "Chapter 3 sample size" }}
            requests={first ? [] : [
              { id: "b1", startsAt: at(15, 10), endsAt: at(15, 11), mode: "online", place: null, meetingLink: "https://meet.example.test/abc", status: "confirmed", agenda: "Chapter 3 sample size" },
              { id: "b2", startsAt: at(19, 9), endsAt: at(19, 10), mode: "in_person", place: null, meetingLink: null, status: "pending", agenda: null },
              { id: "b3", startsAt: at(8, 9), endsAt: at(8, 10), mode: "in_person", place: null, meetingLink: null, status: "declined", agenda: null },
            ]}
            threads={first ? [] : [{ id: "t1", label: "v3: Table 4 has no units." }, { id: "t2", label: "v3: Cite the source of the latency data." }]}
            log={first ? [] : [
              { id: "e1", heldAt: at(5, 9), place: "Room 301", topic: "Scope of the study", confirmed: true },
              { id: "e2", heldAt: at(8, 14), place: "Google Meet", topic: null, confirmed: false },
            ]}
            defense={defense}
          />
        </div>
      </ThemeStack>
      <div className="mt-6">
        <ThemeStack>
          <Demo title="Loading: the S4 preset (R7a.5)">
            <div className="w-full max-w-[960px]">
              <PageLoadingBlocks kind="schedule" label="Loading the schedule" />
            </div>
          </Demo>
        </ThemeStack>
      </div>
    </>
  );
}
