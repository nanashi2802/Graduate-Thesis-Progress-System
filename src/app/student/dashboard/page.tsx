// `/student/dashboard` (S1): the thesis tracker (FR-TRK-01, FR-TRK-05, NFR-04, BR-17, BR-18).
// R7a.1: this page keeps the role check, the data calls and the action, and passes them to `view.tsx` (IMPLEMENTATION_PLAN.md §2).
// New reads (existing functions with their own access checks): `listThreads` for the open comment count and
// `listBookings` for the next consultation (S1 region 5). The portal layout checks the role too.
// D-5 (UX-P-07a): the Docket form link comes from `process/steps.ts`, with no new data.
import { loadStudentTracker, loadSubmission } from "@/app/_lib/dashboards";
import { formatPht, formatPhtDate } from "@/lib/date";
import { getRoleState } from "@/server/auth/session";
import { AccessDeniedError } from "@/server/data/access";
import { listBookings } from "@/server/data/consultations";
import { getDb } from "@/server/data/db";
import { listThreads } from "@/server/data/manuscript";
import type { MilestoneCode } from "@/server/domain/milestone";
import { docketFormLink, processPosition } from "../process/steps";
import { updateTitleAction } from "./actions";
import { DashboardView } from "./view";

const MILESTONE_LABEL: Record<MilestoneCode, string> = { proposal: "Proposal", pre_final: "Pre-Final", final: "Final" };
const WHO: Record<string, string> = {
  student: "You act.",
  adviser: "Your Adviser acts.",
  coordinator: "The Coordinator acts.",
  panel_member: "A Panel Member acts.",
  committee: "Your Adviser and Panel Members act.",
  none: "No one acts now.",
};
const day = (d: string) => formatPhtDate(new Date(`${d}T00:00:00+08:00`));

// R7a.1, integrated in R7a.10.
export default async function Page() {
  const state = await getRoleState("student");
  if (state.status !== "ok") return null; // The portal layout already blocks this case.
  const ctx = { db: getDb(), actor: state.actor };
  const t = await loadStudentTracker(ctx.db, ctx.actor);
  if (!t) return <DashboardView record={false} />;

  const { current, next } = t;
  const position = processPosition(current.code, current.status);
  // Issue #97: the submission, the comments and the bookings do not depend on each other. Each read keeps its own
  // access check. The manuscript space is made on first use (FR-REV-01), and a second maker changes nothing.
  const [submission, threads, bookings] = await Promise.all([
    next.action === "Open the manuscript" ? loadSubmission(ctx.db, ctx.actor, current.milestoneId) : null,
    listThreads(ctx, current.milestoneId).catch((e) => {
      if (e instanceof AccessDeniedError) return [];
      throw e;
    }),
    listBookings(ctx),
  ]);
  // The primary action goes to the page that holds it.
  let href: string | null = null;
  if (submission) href = `/student/pr/${submission.pr.id}`;
  else if (next.action === "Choose a date") href = "/student/schedule";
  else if (next.action === "Open documents") href = "/student/documents";
  else if (next.action === "Open clearance") href = "/student/clearance";

  const now = new Date();
  const nextBooking = bookings
    .filter((b) => b.booking.status === "confirmed" && b.slot.startsAt > now)
    .sort((a, b) => a.slot.startsAt.getTime() - b.slot.startsAt.getTime())[0];

  const keyDates = [
    t.defense ? { label: "Defense date", value: day(t.defense.date) } : null,
    t.defense ? { label: "Room or link", value: t.defense.roomOrLink ?? "Not set" } : null,
    t.keyDates.printedCopiesDue ? { label: "Printed copies due", value: day(t.keyDates.printedCopiesDue) } : null,
    t.keyDates.earliestDefenseDate ? { label: "Earliest defense date", value: day(t.keyDates.earliestDefenseDate) } : null,
    t.keyDates.targetDate ? { label: "Target date", value: day(t.keyDates.targetDate) } : null,
  ].filter((d): d is { label: string; value: string } => d !== null);

  const residency = t.residency?.warning
    ? t.residency.daysLeft < 0
      ? `Your residency period ended on ${day(t.residency.endDate)}. Speak to the Coordinator.`
      : `Your residency period ends on ${day(t.residency.endDate)}, in ${t.residency.daysLeft} days.`
    : null;

  return (
    <DashboardView
      record
      identity={{ title: t.identity.title, degreeLevel: t.identity.degreeLevel, titleEditable: t.identity.titleEditable }}
      onRename={updateTitleAction}
      docket={{
        current: position.current ?? 4,
        completed: position.completed,
        milestone: position.current === 4 || position.current === null ? "Clearance" : MILESTONE_LABEL[current.code],
        status: current.status,
        // A waiting step names the wait. An acting step blocks nothing (BR-18).
        blocker: next.action === null ? `${next.text} ${WHO[next.actor]}` : null,
        action: next.action !== null && href ? { label: next.action, href, text: next.text } : null,
        formLink: docketFormLink(current.code, next.action) ?? undefined,
        processLink: current.code === "proposal" && current.status === "DRAFT",
      }}
      residency={residency}
      keyDates={keyDates}
      checklist={{ label: `This milestone · ${MILESTONE_LABEL[current.code]}`, items: t.checklist }}
      adviser={{
        name: t.identity.adviserName,
        openComments: threads.filter((x) => x.thread.state === "OPEN").length,
        anyComments: threads.length > 0,
        nextConsultation: nextBooking ? formatPht(nextBooking.slot.startsAt) : null,
      }}
      defenseHref={t.defense ? `/student/defense/${t.defense.attemptId}` : null}
    />
  );
}
