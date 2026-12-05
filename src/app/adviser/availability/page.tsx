// `/adviser/availability` (A4) (R7b.4): requests, own slots and "Publish a slot" (FR-SCH-01, FR-SCH-02, FR-SCH-03,
// FR-SCH-07). R7c-b A: the shared availability view with the Adviser role.
// The data calls are the Adviser path of the old availability page (deleted at R7c.6): `listSlots` (own slots, with the Student name on a
// requested or confirmed slot, R6.9) and `listBookings` (pending requests). The same 4 server actions.
import { decideBookingAction, publishConsultation, publishDefense, withdrawSlotAction } from "@/app/_lib/schedule-actions";
import { getRoleState } from "@/server/auth/session";
import { listBookings, listSlots } from "@/server/data/consultations";
import { getDb } from "@/server/data/db";
import { AvailabilityView } from "@/app/_components/availability";

export default async function Page() {
  const state = await getRoleState("adviser");
  if (state.status !== "ok") return null; // The portal layout already blocks this case.
  const ctx = { db: getDb(), actor: state.actor };
  const [slots, bookings] = await Promise.all([listSlots(ctx), listBookings(ctx)]);
  const nameOf = new Map(slots.map((s) => [s.id, s.studentName]));
  const requests = bookings.filter((b) => b.booking.status === "pending");

  return (
    <AvailabilityView
      role="adviser"
      requests={requests.map((r) => ({ bookingId: r.booking.id, student: nameOf.get(r.slot.id) ?? "An advisee", startsAt: r.slot.startsAt, endsAt: r.slot.endsAt, agenda: r.booking.agenda }))}
      slots={slots.map((s) => ({ id: s.id, kind: s.slotType, startsAt: s.startsAt, endsAt: s.endsAt, mode: s.mode, meetingLink: s.meetingLink, status: s.status, student: s.studentName }))}
      onDecide={decideBookingAction}
      onWithdraw={withdrawSlotAction}
      onPublish={{ consultation: publishConsultation, defense: publishDefense }}
    />
  );
}
