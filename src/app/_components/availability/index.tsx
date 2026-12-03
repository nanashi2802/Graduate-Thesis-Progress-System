// The markup of the availability screens: the Adviser (A4, design/screens/A4.md, Task R7b.4) and the Panel Member (P3,
// design/screens/P3.md, Task R7c.3), FR-SCH-01, FR-SCH-02, FR-SCH-03, FR-SCH-07. R7c-b A (UX-P-07c): one view for
// both, with the role as a prop. Each `page.tsx` loads the data and passes it here, with the server actions. /lab
// renders this view with mock props. It imports nothing from src/server except types. R7b-c A: "Publish a slot" in
// the 480 px side sheet, the one maroon action (G1). The Adviser also answers consultation requests; the Panel Member
// publishes defense slots only, with no kind field (P3). The meeting link shows only to the owner of the slot and the
// booked Student (FR-SCH-03): this screen shows the viewer's own slots only.
import type { ReactNode } from "react";
import { EmptyState } from "@/components/patterns/empty-state";
import { SlotList, type SlotEntry } from "@/components/patterns/slot-list";
import { PublishSlot, RemoveSlot, RequestsTable } from "./parts";

type Result = Promise<{ ok?: true; error?: string }>;
type Publish = (form: FormData) => Result;

export const AVAILABILITY_TEXT = {
  noRequests: { title: "No requests.", body: "Advisees request a consultation from your open slots." },
  noSlots: { title: "No slots yet.", body: "Publish a slot so advisees can book." },
  noKind: { consultation: "No consultation slots.", defense: "No defense availability." },
  panelNoSlots: { title: "No slots yet.", body: "Publish your defense availability so the Coordinator can set dates." },
} as const;

export type A4Request = { bookingId: string; student: string; startsAt: Date; endsAt: Date; agenda: string | null };
export type A4Slot = SlotEntry & { kind: "consultation" | "defense" };

type Common = {
  /** The viewer's own published slots. */
  slots: A4Slot[];
  /** `withdrawSlotAction`. */
  onWithdraw: (slotId: string) => Result;
};
export type AvailabilityViewProps =
  | (Common & {
      role: "adviser";
      /** Pending requests on the Adviser's own slots (FR-SCH-02). */
      requests: A4Request[];
      /** `decideBookingAction` (bound in the view to the booking and the answer). */
      onDecide: (bookingId: string, decision: "confirm" | "decline") => Result;
      /** `publishConsultation` and `publishDefense` (the form fields of the old publish form, deleted at R7c.6). */
      onPublish: { consultation: Publish; defense: Publish };
    })
  | (Common & {
      role: "panel_member";
      /** `publishDefense` only: a Panel Member takes no consultation requests (P3). */
      onPublish: { defense: Publish };
    });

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
  const remove = (s: SlotEntry) => (s.status === "available" ? <RemoveSlot onRemove={props.onWithdraw.bind(null, s.id)} /> : null);
  const header = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold text-foreground">Availability</h1>
      <PublishSlot onPublish={props.onPublish} />
    </div>
  );
  if (props.role === "panel_member") {
    const empty = AVAILABILITY_TEXT.panelNoSlots;
    return (
      <div className="flex flex-col gap-10">
        {header}
        <Region title="My defense availability">
          {props.slots.length === 0 ? <EmptyState title={empty.title} body={empty.body} /> : <SlotList label="Defense availability" slots={props.slots} empty={null} action={remove} />}
        </Region>
      </div>
    );
  }
  const groups = (["consultation", "defense"] as const).map((kind) => ({ kind, rows: props.slots.filter((s) => s.kind === kind) }));
  return (
    <div className="flex flex-col gap-10">
      {header}
      <Region title={`Requests · ${props.requests.length}`}>
        <RequestsTable
          empty={AVAILABILITY_TEXT.noRequests}
          rows={props.requests.map((r) => ({ ...r, onConfirm: props.onDecide.bind(null, r.bookingId, "confirm"), onDecline: props.onDecide.bind(null, r.bookingId, "decline") }))}
        />
      </Region>
      <Region title="My slots">
        {props.slots.length === 0 ? (
          <EmptyState title={AVAILABILITY_TEXT.noSlots.title} body={AVAILABILITY_TEXT.noSlots.body} />
        ) : (
          groups.map((g) => (
            <div key={g.kind} className="flex flex-col gap-2">
              <h3 className="text-base font-semibold text-foreground">{g.kind === "consultation" ? "Consultation" : "Defense availability"}</h3>
              <SlotList label={g.kind === "consultation" ? "Consultation slots" : "Defense availability"} slots={g.rows} empty={<p className="text-sm text-muted-foreground">{AVAILABILITY_TEXT.noKind[g.kind]}</p>} action={remove} />
            </div>
          ))
        )}
      </Region>
    </div>
  );
}
