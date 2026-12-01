// `/panel/defense/[defenseId]` (P4) (R7c.4): the Panel Member's Defense Day sheet and, for the verdict seat, the
// verdict (FR-DEF-05 to FR-DEF-07, BR-01, BR-10, BR-15, BR-17, BR-18, INV-14, INV-15). Not a route yet: R7c.6 renames
// this file to `page.tsx` after gate UX-P-07c. defenseId is the defense attempt id.
// The data call is the old page's (`defensePage`), with the D-11 fields (identity, isSubstitute), so the page does not
// read the manuscript. The same 3 server actions: `saveSheetAction`, `recordVerdictAction`, `markHeldAction` (the
// last two for the verdict seat only, as `DefenseDay`).
import { AccessDenied } from "@/app/_components/access-denied";
import { markHeldAction, recordVerdictAction, saveSheetAction } from "@/app/_lib/defense-actions";
import { EmptyState } from "@/components/patterns/empty-state";
import { formatPht } from "@/lib/date";
import { getRoleState } from "@/server/auth/session";
import { AccessDeniedError } from "@/server/data/access";
import { InputProblem } from "@/server/data/coordinator";
import { getDb } from "@/server/data/db";
import { defensePage } from "@/server/data/defense";
import { PanelDefenseView, type PanelDefenseViewProps } from "./view";

const MILESTONE_NAME = { proposal: "Proposal", pre_final: "Pre-Final", final: "Final" } as const;
// The data layer's words (src/server/data/defense.ts, src/server/domain/evaluation.ts).
const BEFORE_START = "The sheet opens at the scheduled start of the defense.";
const CLOSED = "The defense is not open for sheets.";

export default async function Page({ params }: { params: Promise<{ defenseId: string }> }) {
  const { defenseId } = await params;
  const state = await getRoleState("panel_member");
  if (state.status !== "ok") return null; // The portal layout already blocks this case.
  const ctx = { db: getDb(), actor: state.actor };
  let page: Awaited<ReturnType<typeof defensePage>>;
  try {
    page = await defensePage(ctx, defenseId);
  } catch (e) {
    if (e instanceof AccessDeniedError) return <AccessDenied reason="You cannot open this defense. It belongs to another thesis." />;
    if (e instanceof InputProblem) return <EmptyState title="This defense was not found." body="Open it from your dashboard." />;
    throw e;
  }
  const { attempt, milestone, form, rubric, own } = page;

  let phase: PanelDefenseViewProps["phase"] = "open";
  if (!page.isEvaluator) phase = "none";
  else if (own?.entry.verifiedAt) phase = "verified";
  else if (page.editBlock === CLOSED) phase = "closed";
  else if (page.editBlock === BEFORE_START) phase = "before";

  return (
    <PanelDefenseView
      identity={{
        title: page.identity.title ?? "Thesis title not set",
        student: page.identity.student,
        degreeLevel: page.identity.degreeLevel,
        milestone: MILESTONE_NAME[milestone.code],
        when: attempt.scheduledStartAt ? formatPht(attempt.scheduledStartAt) : null,
        place: attempt.roomOrLink,
      }}
      status={milestone.status}
      isSubstitute={page.isSubstitute}
      phase={phase}
      form={form}
      rows={rubric.map((r) => ({ id: r.id, code: r.code, name: r.label, weight: r.weightPct, score: own?.scores[r.id] ?? null }))}
      comments={own?.comments ?? {}}
      actionTaken={own?.entry.actionTaken ?? null}
      blockedReason={phase === "open" ? (page.editBlock ?? undefined) : undefined}
      sheets={{ saved: page.sheetsSaved, expected: page.sheetsExpected }}
      manuscriptHref={milestone.code === "final" && page.prId ? `/panel/pr/${page.prId}` : null}
      verdict={
        page.verdictSeat
          ? {
              members: page.members,
              canRecord: page.verdictBlock === null,
              reason: page.verdictBlock ?? undefined,
              recorded: attempt.verdict,
              closed: milestone.status !== "DEFENSE_SCHEDULED",
              heldReason: page.heldBlock ?? undefined,
            }
          : null
      }
      onSave={saveSheetAction.bind(null, attempt.id)}
      onRecord={recordVerdictAction.bind(null, milestone.id)}
      onMarkHeld={markHeldAction.bind(null, milestone.id)}
    />
  );
}
