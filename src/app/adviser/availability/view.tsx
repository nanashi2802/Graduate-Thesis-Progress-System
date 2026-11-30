// The markup of the Adviser availability screen (A4, design/screens/A4.md, FR-SCH-01, FR-SCH-02, FR-SCH-03, FR-SCH-07,
// Task R7b.4). `page.tsx` loads the data and passes it here, with the server actions. /lab renders this view with mock
// props. This file composes patterns and the route's own parts. It imports nothing from src/server except types.
// R7b-a A: only the Adviser path leaves `AvailabilityPage`; P3 keeps it until UX-P-07c. R7b-c A: "Publish a slot" in
// the 480 px side sheet. "Publish a slot" is the one maroon action (G1). The meeting link shows only to the Adviser
// and the booked Student (FR-SCH-03): this screen shows the Adviser's own slots only.
import type { ReactNode } from "react";
import { EmptyState } from "@/components/patterns/empty-state";
import { SlotList, type SlotEntry } from "@/components/patterns/slot-list";
import { PublishSlot, RemoveSlot, RequestsTable } from "./parts";

type Result = Promise<{ ok?: true; error?: string }>;
type Publish = (form: FormData) => Result;

export const A4_TEXT = {
  noRequests: { title: "No requests.", body: "Advisees request a consultation from your open slots." },
  noSlots: { title: "No slots yet.", body: "Publish a slot so advisees can book." },
  noKind: { consultation: "No consultation slots.", defense: "No defense availability." },
} as const;

export type A4Request = { bookingId: string; student: string; startsAt: Date; endsAt: Date; agenda: string | null };
export type A4Slot = SlotEntry & { kind: "consultation" | "defense" };

export type AvailabilityViewProps = {
  /** Pending requests on the Adviser's own slots (FR-SCH-02). */
  requests: A4Request[];
  /** The Adviser's own published slots. */
  slots: A4Slot[];
  /** `decideBookingAction` (bound in the view to the booking and the answer). */
  onDecide: (bookingId: string, decision: "confirm" | "decline") => Result;
  /** `withdrawSlotAction`. */
  onWithdraw: (slotId: string) => Result;
  /** `publishConsultation` and `publishDefense` (the form fields of the old `SlotPublishForm`). */
  onPublish: { consultation: Publish; defense: Publish };
};

function Region({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function AvailabilityView(props: AvailabilityViewProps) {
  const groups = (["consultation", "defense"] as const).map((kind) => ({ kind, rows: props.slots.filter((s) => s.kind === kind) }));
  const remove = (s: SlotEntry) => (s.status === "available" ? <RemoveSlot onRemove={props.onWithdraw.bind(null, s.id)} /> : null);
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-foreground">Availability</h1>
        <PublishSlot onPublish={props.onPublish} />
      </div>
      <Region title={`Requests · ${props.requests.length}`}>
        <RequestsTable
          empty={A4_TEXT.noRequests}
          rows={props.requests.map((r) => ({ ...r, onConfirm: props.onDecide.bind(null, r.bookingId, "confirm"), onDecline: props.onDecide.bind(null, r.bookingId, "decline") }))}
        />
      </Region>
      <Region title="My slots">
        {props.slots.length === 0 ? (
          <EmptyState title={A4_TEXT.noSlots.title} body={A4_TEXT.noSlots.body} />
        ) : (
          groups.map((g) => (
            <div key={g.kind} className="flex flex-col gap-2">
              <h3 className="text-base font-semibold text-foreground">{g.kind === "consultation" ? "Consultation" : "Defense availability"}</h3>
              <SlotList label={g.kind === "consultation" ? "Consultation slots" : "Defense availability"} slots={g.rows} empty={<p className="text-sm text-muted-foreground">{A4_TEXT.noKind[g.kind]}</p>} action={remove} />
            </div>
          ))
        )}
      </Region>
    </div>
  );
}
