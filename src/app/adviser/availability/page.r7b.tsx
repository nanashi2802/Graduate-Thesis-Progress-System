// `/adviser/availability` (A4) (R7b.4): requests, own slots and "Publish a slot" (FR-SCH-01, FR-SCH-02, FR-SCH-03,
// FR-SCH-07). Not a route yet: R7b.7 renames this file to `page.tsx` after gate UX-P-07b. R7b-a A: P3 keeps the shared
// `AvailabilityPage` until UX-P-07c.
// The data calls are the Adviser path of `AvailabilityPage`: `listSlots` (own slots, with the Student name on a
// requested or confirmed slot, R6.9) and `listBookings` (pending requests). The same 4 server actions.
import { decideBookingAction, publishConsultation, publishDefense, withdrawSlotAction } from "@/app/_lib/schedule-actions";
import { getRoleState } from "@/server/auth/session";
import { listBookings, listSlots } from "@/server/data/consultations";
import { getDb } from "@/server/data/db";
import { AvailabilityView } from "./view";

export default async function Page() {
  const state = await getRoleState("adviser");
  if (state.status !== "ok") return null; // The portal layout already blocks this case.
  const ctx = { db: getDb(), actor: state.actor };
  const [slots, bookings] = await Promise.all([listSlots(ctx), listBookings(ctx)]);
  const nameOf = new Map(slots.map((s) => [s.id, s.studentName]));
  const requests = bookings.filter((b) => b.booking.status === "pending");

  return (
    <AvailabilityView
      requests={requests.map((r) => ({ bookingId: r.booking.id, student: nameOf.get(r.slot.id) ?? "An advisee", startsAt: r.slot.startsAt, endsAt: r.slot.endsAt, agenda: r.booking.agenda }))}
      slots={slots.map((s) => ({ id: s.id, kind: s.slotType, startsAt: s.startsAt, endsAt: s.endsAt, mode: s.mode, meetingLink: s.meetingLink, status: s.status, student: s.studentName }))}
      onDecide={decideBookingAction}
      onWithdraw={withdrawSlotAction}
      onPublish={{ consultation: publishConsultation, defense: publishDefense }}
    />
  );
}
