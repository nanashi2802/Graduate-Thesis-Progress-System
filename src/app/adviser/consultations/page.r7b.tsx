// `/adviser/consultations` (A3) (R7b.3): the consultation log (TDW 03) of each advisee (FR-SCH-05, FR-SCH-06, BR-16).
// Not a route yet: R7b.7 renames this file to `page.tsx` after gate UX-P-07b.
// The data calls: `readableMilestones` and `listBookings` (as the old page), and the D-8 log read `logBook` (one read
// for each milestone, in place of `listLogEntries`): the phase, the Student name and the TDW 03 state. The same
// 2 server actions (`draftLogAction`, `confirmLogAction`); the TDW 03 upload is `ScanUploader` (as on A1).
import { confirmLogAction, draftLogAction } from "@/app/_lib/schedule-actions";
import { ScanUploader } from "@/app/student/documents/scan-uploader";
import { getRoleState } from "@/server/auth/session";
import { listBookings, logBook } from "@/server/data/consultations";
import { getDb } from "@/server/data/db";
import { readableMilestones } from "@/server/data/documents";
import { ConsultationsView, type A3Advisee, type A3Phase } from "./view";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { student } = await searchParams;
  const state = await getRoleState("adviser");
  if (state.status !== "ok") return null; // The portal layout already blocks this case.
  const ctx = { db: getDb(), actor: state.actor };
  const now = new Date();
  const [milestones, bookings] = await Promise.all([readableMilestones(ctx), listBookings(ctx)]);
  const books = await Promise.all(milestones.map((m) => logBook(ctx, m.id)));
  const confirmed = bookings.filter((b) => b.booking.status === "confirmed");
  const logged = new Set(books.flatMap((b) => b.entries.map((e) => e.bookingId)));

  // One advisee for each thesis, its milestones oldest first (`readableMilestones` order).
  const byThesis = new Map<string, A3Advisee>();
  for (const b of books) {
    const a = byThesis.get(b.thesisId) ?? { thesisId: b.thesisId, student: b.studentName, current: b.milestoneCode, phases: [], toLog: [], lastMeeting: null, nextMeeting: null };
    a.current = b.milestoneCode;
    a.phases.push({
      milestoneId: b.milestoneId,
      code: b.milestoneCode,
      status: b.milestoneStatus,
      entries: b.entries.map((e) => ({ id: e.id, heldAt: e.heldAt, place: e.placeOrPlatform ?? "Not recorded", topic: e.topic, recommendations: e.recommendations, confirmed: e.confirmedAt !== null })),
      // D-28: a current record never holds a removed state (`physical_received`, `mismatch`); only old history rows do.
      tdw03: b.tdw03 ? { requiredItemId: b.tdw03.requiredItemId, state: b.tdw03.state as NonNullable<A3Phase["tdw03"]>["state"] } : null,
    });
    for (const e of b.entries) if (!a.lastMeeting || e.heldAt > a.lastMeeting) a.lastMeeting = e.heldAt;
    byThesis.set(b.thesisId, a);
  }
  for (const b of confirmed) {
    const a = byThesis.get(b.booking.thesisInstanceId);
    if (!a) continue;
    if (b.slot.startsAt > now && (!a.nextMeeting || b.slot.startsAt < a.nextMeeting)) a.nextMeeting = b.slot.startsAt;
    if (!logged.has(b.booking.id)) a.toLog.push({ bookingId: b.booking.id, startsAt: b.slot.startsAt, endsAt: b.slot.endsAt, mode: b.slot.mode, started: b.slot.startsAt <= now });
  }
  const advisees = [...byThesis.values()].sort((x, y) => x.student.localeCompare(y.student));

  return (
    <ConsultationsView
      advisees={advisees}
      selected={typeof student === "string" && byThesis.has(student) ? student : null}
      onDraft={draftLogAction}
      onConfirm={confirmLogAction}
      renderUpload={(milestoneId, requiredItemId) => <ScanUploader milestoneId={milestoneId} requiredItemId={requiredItemId} label="the signed TDW 03" />}
    />
  );
}
