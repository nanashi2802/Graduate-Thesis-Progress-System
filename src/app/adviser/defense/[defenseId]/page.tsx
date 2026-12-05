// `/adviser/defense/[defenseId]` (A5) (R7b.5): the Adviser's Defense Day sheet (FR-DEF-05, FR-DEF-06, BR-01, BR-10,
// BR-15, INV-14). R7c-c A: A5 and P4 share the sheet parts in `src/app/_components/defense-sheet/`. defenseId is the defense attempt id.
// The data call is `defensePage` (as the old page). The identity line (title, Student, degree level) comes from its D-11
// field, as on P4, so the sheet does not read the manuscript (BR-21) and a defense with no Submission PR still shows
// its title (R7c.6). The same server action.
import { signOut } from "@/app/(auth)/login/actions";
import { AccessDeniedPage, RECORD_REASON } from "@/components/patterns/access-denied";
import { saveSheetAction } from "@/app/_lib/defense-actions";
import { EmptyState } from "@/components/patterns/empty-state";
import { formatPht } from "@/lib/date";
import { getRoleState, PORTAL } from "@/server/auth/session";
import { AccessDeniedError } from "@/server/data/access";
import { InputProblem } from "@/server/data/coordinator";
import { getDb } from "@/server/data/db";
import { defensePage } from "@/server/data/defense";
import { AdviserDefenseView, type AdviserDefenseViewProps } from "./view";

const MILESTONE_NAME = { proposal: "Proposal", pre_final: "Pre-Final", final: "Final" } as const;
// The data layer's words (src/server/data/defense.ts, src/server/domain/evaluation.ts).
const BEFORE_START = "The sheet opens at the scheduled start of the defense.";
const CLOSED = "The defense is not open for sheets.";

export default async function Page({ params }: { params: Promise<{ defenseId: string }> }) {
  const { defenseId } = await params;
  const state = await getRoleState("adviser");
  if (state.status !== "ok") return null; // The portal layout already blocks this case.
  const ctx = { db: getDb(), actor: state.actor };
  let page: Awaited<ReturnType<typeof defensePage>>;
  try {
    page = await defensePage(ctx, defenseId);
  } catch (e) {
    if (e instanceof AccessDeniedError) return <AccessDeniedPage homeHref={PORTAL.adviser} signOutAction={signOut} reason={RECORD_REASON.defense} />;
    if (e instanceof InputProblem) return <EmptyState title="This defense was not found." body="Open it from your dashboard." />;
    throw e;
  }
  const { attempt, milestone, form, rubric, own } = page;

  let phase: AdviserDefenseViewProps["phase"] = "open";
  if (!page.isEvaluator) phase = milestone.code === "final" ? "final" : "none";
  else if (own?.entry.verifiedAt) phase = "verified";
  else if (page.editBlock === CLOSED) phase = "closed";
  else if (page.editBlock === BEFORE_START) phase = "before";

  return (
    <AdviserDefenseView
      identity={{
        title: page.identity.title ?? "Thesis title not set",
        student: page.identity.student,
        degreeLevel: page.identity.degreeLevel,
        milestone: MILESTONE_NAME[milestone.code],
        when: attempt.scheduledStartAt ? formatPht(attempt.scheduledStartAt) : null,
        place: attempt.roomOrLink,
      }}
      status={milestone.status}
      phase={phase}
      form={form}
      rows={rubric.map((r) => ({ id: r.id, code: r.code, name: r.label, weight: r.weightPct, score: own?.scores[r.id] ?? null }))}
      comments={own?.comments ?? {}}
      actionTaken={own?.entry.actionTaken ?? null}
      blockedReason={phase === "open" ? (page.editBlock ?? undefined) : undefined}
      verdict={attempt.verdict}
      sheets={{ saved: page.sheetsSaved, expected: page.sheetsExpected }}
      onSave={saveSheetAction.bind(null, attempt.id)}
    />
  );
}
