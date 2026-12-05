// `/student/defense/[defenseId]` (S5) (R7a.10): the defense results after every sheet is verified, the Minutes, the
// next steps and the attempt history (FR-DEF-11, FR-DEF-12, BR-11, BR-15).
// Reads: `defensePage` (with D-1: the member rows for the Student after the verification), `listAttempts`, and the existing
// `listRevisionItems` and `studentTracker`, each with its own access check. defenseId is the defense attempt id.
import { signOut } from "@/app/(auth)/login/actions";
import { loadStudentTracker } from "@/app/_lib/dashboards";
import { AccessDeniedPage, RECORD_REASON } from "@/components/patterns/access-denied";
import { EmptyState } from "@/components/patterns/empty-state";
import { formatPht } from "@/lib/date";
import { getRoleState, PORTAL } from "@/server/auth/session";
import { AccessDeniedError } from "@/server/data/access";
import { InputProblem } from "@/server/data/coordinator";
import { getDb } from "@/server/data/db";
import { defensePage, listAttempts } from "@/server/data/defense";
import { listRevisionItems } from "@/server/data/revisions";
import { ResultsView, verdictLabel } from "./view";

const MILESTONE_LABEL = { proposal: "Proposal", pre_final: "Pre-Final", final: "Final" } as const;

export default async function Page({ params }: { params: Promise<{ defenseId: string }> }) {
  const { defenseId } = await params;
  const state = await getRoleState("student");
  if (state.status !== "ok") return null; // The portal layout already blocks this case.
  const ctx = { db: getDb(), actor: state.actor };
  let page: Awaited<ReturnType<typeof defensePage>>;
  try {
    page = await defensePage(ctx, defenseId);
  } catch (e) {
    if (e instanceof AccessDeniedError) return <AccessDeniedPage homeHref={PORTAL.student} signOutAction={signOut} reason={RECORD_REASON.defense} />;
    if (e instanceof InputProblem) return <EmptyState title="This defense was not found." body="Open it from your dashboard." />;
    throw e;
  }
  // Issue #97: these reads run together after `defensePage` passed. Each one keeps its own access check, and
  // `listRevisionItems` gives a Student no item before the results are visible (FR-DEF-11, NFR-01).
  const [attempts, items, t] = await Promise.all([
    listAttempts(ctx, page.milestone.id),
    listRevisionItems(ctx, defenseId),
    loadStudentTracker(ctx.db, ctx.actor),
  ]);
  const current = attempts.find((a) => a.attempt.id === defenseId);
  const visible = current?.resultsVisible ?? false;
  const when = current?.attempt.scheduledStartAt ?? null;

  return (
    <ResultsView
      identity={t ? { title: t.identity.title ?? "Your thesis", degreeLevel: t.identity.degreeLevel, milestone: MILESTONE_LABEL[page.milestone.code], defenseDate: when ? formatPht(when) : null } : null}
      attemptNo={current?.attempt.attemptNo ?? 1}
      results={
        visible && current
          ? {
              verdict: current.attempt.verdict,
              members: page.members.map((m) => ({ name: m.name, designation: m.designation, total: m.total, actionTaken: m.actionTaken })),
              minutes: current.minutes?.body ?? null,
              nextSteps: items.map((i) => ({ id: i.id, body: i.body, done: i.allAccepted })),
            }
          : null
      }
      history={attempts.map((a) => ({
        id: a.attempt.id,
        attemptNo: a.attempt.attemptNo,
        label: a.resultsVisible && a.attempt.verdict ? verdictLabel(a.attempt.verdict) : "Results not ready",
      }))}
    />
  );
}
