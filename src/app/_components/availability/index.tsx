// The markup of the availability screens: the Adviser (A4, design/screens/A4.md, Task R7b.4) and the Panel Member (P3,
// design/screens/P3.md, Task R7c.3), FR-SCH-01, FR-SCH-02, FR-SCH-03, FR-SCH-07. R7c-b A (UX-P-07c): one view for
// both, with the role as a prop. Each `page.tsx` loads the data and passes it here, with the server actions. /lab
// renders this view with mock props. It imports nothing from src/server except types. The Adviser also answers
// consultation requests; the Panel Member has defense times only (P3). The meeting link shows only to the owner of the
// slot and the booked Student (FR-SCH-03). The viewer's own times are on one calendar, and "Edit times" changes one day
// (owner, 13 Dec 2026).
import type { ReactNode } from "react";
import { EmptyState } from "@/components/patterns/empty-state";
import type { SlotEntry } from "@/components/patterns/slot-list";
import type { DayKey } from "@/lib/date";
import { AvailabilityCalendar } from "./calendar";
import type { DayChanges } from "./draft";
import { RequestsTable } from "./parts";

type Result = Promise<{ ok?: true; error?: string }>;
export type SlotKind = "consultation" | "defense";
/** `saveTimesAction`. */
export type SaveTimes = (kind: SlotKind, changes: DayChanges) => Result;

export const AVAILABILITY_TEXT = {
  noRequests: { title: "No requests.", body: "Advisees request a consultation from your open slots." },
  noSlots: { title: "No slots yet.", body: "Choose a day and add a time, so advisees can book." },
  panelNoSlots: { title: "No slots yet.", body: "Publish your defense availability so the Coordinator can set dates." },
} as const;

export type A4Request = { bookingId: string; student: string; startsAt: Date; endsAt: Date; agenda: string | null };
export type A4Slot = SlotEntry & { kind: SlotKind };

type Common = {
  /** The viewer's own published slots. */
  slots: A4Slot[];
  onSave: SaveTimes;
  /** For tests and /lab: the calendar's today and first day. */
  today?: Date;
  initialDay?: DayKey;
};
export type AvailabilityViewProps =
  | (Common & {
      role: "adviser";
      /** Pending requests on the Adviser's own slots (FR-SCH-02). */
      requests: A4Request[];
      /** `decideBookingAction` (bound in the view to the booking and the answer). */
      onDecide: (bookingId: string, decision: "confirm" | "decline") => Result;
    })
  | (Common & { role: "panel_member" });

function Region({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      {children}
    </section>
  );
}

export function AvailabilityView(props: AvailabilityViewProps) {
  const adviser = props.role === "adviser";
  const empty = adviser ? AVAILABILITY_TEXT.noSlots : AVAILABILITY_TEXT.panelNoSlots;
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold text-foreground">Availability</h1>
        <p className="text-sm text-muted-foreground">All times are Philippine Standard Time (PHT).</p>
      </div>
      {props.role === "adviser" ? (
        <Region title={`Requests · ${props.requests.length}`}>
          <RequestsTable
            empty={AVAILABILITY_TEXT.noRequests}
            rows={props.requests.map((r) => ({ ...r, onConfirm: props.onDecide.bind(null, r.bookingId, "confirm"), onDecline: props.onDecide.bind(null, r.bookingId, "decline") }))}
          />
        </Region>
      ) : null}
      <Region title={adviser ? "My times" : "My defense availability"}>
        {props.slots.length === 0 ? <EmptyState title={empty.title} body={empty.body} /> : null}
        <AvailabilityCalendar slots={props.slots} kinds={adviser ? ["consultation", "defense"] : ["defense"]} onSave={props.onSave} today={props.today} initialDay={props.initialDay} />
      </Region>
    </div>
  );
}
