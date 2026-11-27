// `/student/schedule` (S4) for R7a.10: book consultations, add log topics, and propose the defense date
// (FR-SCH-02 to 05, FR-SCH-08, FR-DEF-01, BR-09, BR-16, INV-28). It is not a route file (Next.js reads only page.tsx).
// The data calls and the 3 server actions are the ones of the live page. New: `listSlots` without the status filter,
// so the first-day text can tell "no slot ever" from "no open slot now" (an existing function, the same access check).
import { pst, pstRange } from "@/app/_lib/format";
import { proposeDateAction, requestBookingAction, topicAction } from "@/app/_lib/schedule-actions";
import { EmptyState } from "@/components/patterns/empty-state";
import { blankFormHref } from "@/lib/forms";
import { formatPhtDate } from "@/lib/date";
import { getRoleState } from "@/server/auth/session";
import { AccessDeniedError } from "@/server/data/access";
import { commonDefenseWindows, listBookings, listLogEntries, listSlots } from "@/server/data/consultations";
import { getDb } from "@/server/data/db";
import { listAttempts } from "@/server/data/defense";
import { readableMilestones } from "@/server/data/documents";
import { listThreads } from "@/server/data/manuscript";
import { studentTracker } from "@/server/data/tracker";
import { ScheduleView } from "./view";

export default async function Page() {
  const state = await getRoleState("student");
  if (state.status !== "ok") return null; // The portal layout already blocks this case.
  const ctx = { db: getDb(), actor: state.actor };
  const milestone = (await readableMilestones(ctx)).at(-1);
  if (!milestone) {
    return <EmptyState title="No milestone yet." body="Your Coordinator makes your account with its first milestone." />;
  }
  const allSlots = await listSlots(ctx, { slotType: "consultation" });
  const bookings = await listBookings(ctx);
  const entries = await listLogEntries(ctx, milestone.id);
  const threads = (
    await listThreads(ctx, milestone.id).catch((e) => {
      if (e instanceof AccessDeniedError) return [];
      throw e;
    })
  ).filter((t) => t.thread.state === "OPEN");
  const windows = await commonDefenseWindows(ctx, milestone.thesisId);
  const proposed = (await listAttempts(ctx, milestone.id)).at(-1)?.attempt;
  const tracker = await studentTracker(ctx);
  // BR-09: the earliest defense date, from Gate 1b plus the notice period, in PHT.
  const earliestDay = tracker?.keyDates.earliestDefenseDate ?? null;
  const canPropose = milestone.status === "COMMITTEE_ENDORSED";
  const block = canPropose ? null : milestone.status === "DATE_PROPOSED" || milestone.status === "DEFENSE_SCHEDULED" ? "A date is proposed already." : "Locked until Gate 1b.";
  const now = new Date();
  const next = bookings
    .filter((b) => b.booking.status === "confirmed" && b.slot.startsAt > now)
    .sort((a, b) => a.slot.startsAt.getTime() - b.slot.startsAt.getTime())[0];

  return (
    <ScheduleView
      slots={allSlots.filter((s) => s.status === "available").map((s) => ({ id: s.id, startsAt: s.startsAt, endsAt: s.endsAt, mode: s.mode, place: null }))}
      adviserHasSlots={allSlots.length > 0}
      nextBooking={next ? { startsAt: next.slot.startsAt, endsAt: next.slot.endsAt, mode: next.slot.mode, place: null, meetingLink: next.slot.meetingLink, agenda: next.booking.agenda } : null}
      requests={bookings.map((b) => ({
        id: b.booking.id,
        startsAt: b.slot.startsAt,
        endsAt: b.slot.endsAt,
        mode: b.slot.mode,
        place: null,
        meetingLink: b.slot.meetingLink,
        status: b.booking.status === "pending" ? "pending" : b.booking.status === "confirmed" ? "confirmed" : "declined",
        agenda: b.booking.agenda,
      }))}
      threads={threads.map((t) => ({ id: t.thread.id, label: `v${t.commitOrdinal}: ${t.thread.body.slice(0, 80)}` }))}
      log={entries.map((e) => ({ id: e.id, heldAt: e.heldAt, place: e.placeOrPlatform ?? "Not set", topic: e.topic, confirmed: e.confirmedAt !== null }))}
      defense={{
        block,
        nextStep: block === "Locked until Gate 1b." && tracker ? tracker.next.text : null,
        earliest: earliestDay ? new Date(`${earliestDay}T00:00:00+08:00`) : null,
        proposed: proposed?.proposedDate
          ? {
              date: formatPhtDate(new Date(`${proposed.proposedDate}T00:00:00+08:00`)),
              confirmed: proposed.scheduledStartAt ? `Confirmed for ${pst(proposed.scheduledStartAt)}${proposed.roomOrLink ? ` at ${proposed.roomOrLink}` : ""}.` : null,
            }
          : null,
        windows: windows.slice(0, 12).map((w) => pstRange(w.start, w.end)),
        formHref: blankFormHref("TDW_07"),
      }}
      onRequest={requestBookingAction}
      onTopic={topicAction}
      onPropose={proposeDateAction.bind(null, milestone.id)}
    />
  );
}
