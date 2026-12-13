"use server";
// Server actions for slots, bookings, the consultation log and the defense date (S4, A3, A4, P3).
// FR-SCH-01 to 08, FR-DEF-01. The data layer checks the role and the thesis (NFR-01).
import type { DayChanges } from "@/app/_components/availability/draft";
import { field, pstDateTime, run, type Result } from "@/app/_lib/run";
import {
  confirmLogEntry,
  decideBooking,
  draftLogEntry,
  requestBooking,
  saveSlots,
  setLogTopic,
  updateAgenda,
} from "@/server/data/consultations";
import { proposeDefenseDate } from "@/server/data/defense";

type Time = { from: string; to: string; mode: string; link: string };

/** "Edit times" (A4, P3): the changes of one PHT day. The times are "hh:mm" in Philippine Standard Time (NFR-11). */
export async function saveTimesAction(kind: "consultation" | "defense", c: DayChanges): Promise<Result> {
  const time = (t: Time) => {
    const mode = t.mode === "online" ? ("online" as const) : ("in_person" as const);
    return { mode, meetingLink: mode === "online" ? String(t.link) : null, startsAt: pstDateTime(`${c.day}T${t.from}`), endsAt: pstDateTime(`${c.day}T${t.to}`) };
  };
  return run(async (ctx) => {
    await saveSlots(ctx, {
      slotType: kind === "consultation" ? "consultation" : "defense",
      changed: c.changed.map((t) => ({ id: String(t.id), ...time(t) })),
      added: c.added.map(time),
      removed: c.removed.map(String),
      repeatWeeks: Number(c.repeatWeeks),
    });
  });
}

export async function requestBookingAction(slotId: string, form: FormData): Promise<Result> {
  return run(async (ctx) => {
    await requestBooking(ctx, { slotId, agenda: field(form, "agenda"), threadIds: form.getAll("threadIds").map(String) });
  });
}

export async function updateAgendaAction(bookingId: string, form: FormData): Promise<Result> {
  return run(async (ctx) => updateAgenda(ctx, bookingId, { agenda: field(form, "agenda"), threadIds: form.getAll("threadIds").map(String) }));
}

export async function decideBookingAction(bookingId: string, decision: "confirm" | "decline"): Promise<Result> {
  return run(async (ctx) => decideBooking(ctx, bookingId, decision));
}

export async function draftLogAction(bookingId: string, form: FormData): Promise<Result> {
  return run(async (ctx) => {
    await draftLogEntry(ctx, bookingId, { placeOrPlatform: field(form, "place") });
  });
}

export async function topicAction(entryId: string, form: FormData): Promise<Result> {
  return run(async (ctx) => setLogTopic(ctx, entryId, field(form, "topic")));
}

export async function confirmLogAction(entryId: string, form: FormData): Promise<Result> {
  return run(async (ctx) => confirmLogEntry(ctx, entryId, field(form, "recommendations") || null));
}

export async function proposeDateAction(milestoneId: string, form: FormData): Promise<Result> {
  if (!field(form, "date")) return { error: "Choose a day first." };
  return run(async (ctx) => {
    await proposeDefenseDate(ctx, milestoneId, field(form, "date"));
  });
}
