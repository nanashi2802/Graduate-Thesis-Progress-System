// `/adviser/defense/[defenseId]` (A5) (R7b.5): the Adviser's Defense Day sheet (FR-DEF-05, FR-DEF-06, BR-01, BR-10,
// BR-15, INV-14). Not a route yet: R7b.7 renames this file to `page.tsx` after gate UX-P-07b. R7b-a A: P4 keeps the
// shared `DefenseDay` until UX-P-07c. defenseId is the defense attempt id.
// The data calls: `defensePage` (as the old page) and `workspaceFor` (existing, its own access check) for the
// identity line (title, Student, degree level), through the defense's Submission PR. The same server action.
import { AccessDenied } from "@/app/_components/access-denied";
import { saveSheetAction } from "@/app/_lib/defense-actions";
import { EmptyState } from "@/components/patterns/empty-state";
import { formatPht } from "@/lib/date";
import { getRoleState } from "@/server/auth/session";
import { AccessDeniedError } from "@/server/data/access";
import { InputProblem } from "@/server/data/coordinator";
import { getDb } from "@/server/data/db";
import { defensePage } from "@/server/data/defense";
import { workspaceFor } from "@/server/data/manuscript";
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
    if (e instanceof AccessDeniedError) return <AccessDenied reason="You cannot open this defense. It belongs to another thesis." />;
    if (e instanceof InputProblem) return <EmptyState title="This defense was not found." body="Open it from your dashboard." />;
    throw e;
  }
  const { attempt, milestone, form, rubric, own } = page;
  const identity = page.prId ? (await workspaceFor(ctx, page.prId)).identity : null;

  let phase: AdviserDefenseViewProps["phase"] = "open";
  if (!page.isEvaluator) phase = milestone.code === "final" ? "final" : "none";
  else if (own?.entry.verifiedAt) phase = "verified";
  else if (page.editBlock === CLOSED) phase = "closed";
  else if (page.editBlock === BEFORE_START) phase = "before";

  return (
    <AdviserDefenseView
      identity={{
        title: identity?.title ?? "Thesis title not set",
        student: identity?.studentName ?? "",
        degreeLevel: identity?.degreeLevel ?? "masters",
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
