// The markup of the Adviser Defense Day screen (A5, design/screens/A5.md and P4.md, FR-DEF-05, FR-DEF-06, BR-01,
// BR-10, BR-15, Task R7b.5). `page.tsx` loads the data and passes it here, with `saveSheetAction` (bound in the page).
// /lab renders this view with mock props. This file composes patterns and the route's own parts. It imports nothing
// from src/server except types (IMPLEMENTATION_PLAN.md §2).
// A5 differences from P4: My evaluation only, no Verdict tab; no sheet at the Final Defense (FR-DEF-06), only the
// results. R7b-a A: P4 keeps the shared `DefenseDay` until UX-P-07c. R7b-d B: TDW 10 on form-field (`Tdw10Form`).
// Scores are ink numbers: no grade, no grade word, no color on a score (F4, BR-15).
import { DefenseSheet } from "@/app/_components/defense-panels";
import { IdentityLine } from "@/components/patterns/identity-line";
import { MilestoneStatusPill, StatusPill, type Tone } from "@/components/patterns/status";
import type { MilestoneStatus } from "@/server/domain/milestone";
import { RubricSheet } from "./rubric-sheet";
import { ACTION_TAKEN, CHOOSE_ACTION, MISSING_SCORE, Tdw10Form, type ActionTaken } from "./tdw10-form";

type Action = (form: FormData) => Promise<{ ok?: true; error?: string }>;

export const A5_TEXT = {
  before: "Opens at the scheduled start.",
  final: "The Adviser has no sheet at the Final Defense. The Final Panel evaluates.",
  noVerdict: "The verdict is not recorded yet.",
  notEvaluator: "You do not complete a sheet for this defense.",
  chooseAction: CHOOSE_ACTION,
  missingScore: MISSING_SCORE,
} as const;

const FORM_NAME = { TDW_08: "TDW 08 Proposal evaluation", TDW_10: "TDW 10 Pre-Final evaluation", TDW_13: "TDW 13 Final evaluation" } as const;
const VERDICT_TONE: Record<ActionTaken, Tone> = { approved: "done", approved_with_revisions: "active", disapproved: "returned" };

export type AdviserDefenseViewProps = {
  identity: { title: string; student: string; degreeLevel: "masters" | "doctoral"; milestone: string; when: string | null; place: string | null };
  status: MilestoneStatus;
  /**
   * before: the scheduled start has not come (BR-10). open: the form. verified: the Coordinator verified the sheet.
   * closed: the defense is closed. final: the Final Defense (no sheet for the Adviser). none: no sheet for this user.
   */
  phase: "before" | "open" | "verified" | "closed" | "final" | "none";
  form: keyof typeof FORM_NAME;
  rows: { id: string; code: string; name: string; weight: number; score: number | null }[];
  comments: Record<string, string>;
  actionTaken: ActionTaken | null;
  /** Why Save is blocked in the open phase (SITEMAP §9 words), or undefined. */
  blockedReason: string | undefined;
  /** The recorded verdict, for the Final results. */
  verdict: ActionTaken | null;
  sheets: { saved: number; expected: number };
  onSave: Action;
};

function Results({ verdict, sheets }: { verdict: ActionTaken | null; sheets: AdviserDefenseViewProps["sheets"] }) {
  return (
    <section aria-label="Results" className="flex max-w-[640px] flex-col gap-2 rounded-card border border-border bg-card p-6">
      <h2 className="text-sm font-semibold text-muted-foreground">Verdict</h2>
      {verdict ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-xl font-semibold text-foreground">{ACTION_TAKEN[verdict]}</p>
          <StatusPill tone={VERDICT_TONE[verdict]} label={ACTION_TAKEN[verdict]} />
        </div>
      ) : (
        <p className="text-base text-foreground">{A5_TEXT.noVerdict}</p>
      )}
      <p className="text-sm text-muted-foreground">
        {sheets.saved} of {sheets.expected} sheets are saved.
      </p>
    </section>
  );
}

function Sheet(p: AdviserDefenseViewProps) {
  const mode = p.phase === "verified" ? "verified" : p.phase === "closed" ? "closed" : "edit";
  if (p.form === "TDW_10") {
    return <Tdw10Form comments={p.comments} actionTaken={p.actionTaken} mode={mode} blockedReason={mode === "edit" ? p.blockedReason : undefined} onSave={p.onSave} />;
  }
  if (mode === "edit") {
    return <RubricSheet rows={p.rows} legend={FORM_NAME[p.form]} observations={p.comments.general_observations ?? ""} actionTaken={p.actionTaken} editBlock={p.blockedReason} onSave={p.onSave} />;
  }
  return (
    <DefenseSheet rows={p.rows} mode={mode} legend={FORM_NAME[p.form]} save={p.onSave}>
      <dl className="flex flex-col gap-3 text-sm">
        <div>
          <dt className="font-medium text-foreground">General observations</dt>
          <dd className="m-0 max-w-[65ch] text-foreground">{p.comments.general_observations || "None."}</dd>
        </div>
        <div>
          <dt className="font-medium text-foreground">Action Taken</dt>
          <dd className="m-0 text-foreground">{p.actionTaken ? ACTION_TAKEN[p.actionTaken] : "Not chosen"}</dd>
        </div>
      </dl>
    </DefenseSheet>
  );
}

export function AdviserDefenseView(p: AdviserDefenseViewProps) {
  const facts = [p.identity.milestone, p.identity.when, p.identity.place].filter(Boolean).join(" · ");
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <IdentityLine title={p.identity.title} degreeLevel={p.identity.degreeLevel} student={p.identity.student} />
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold text-foreground">Defense Day</h1>
          <MilestoneStatusPill status={p.status} />
        </div>
        <p className="font-mono text-sm text-muted-foreground">{facts}</p>
      </header>
      {p.phase === "final" ? (
        <>
          <p className="max-w-[72ch] text-base text-foreground">{A5_TEXT.final}</p>
          <Results verdict={p.verdict} sheets={p.sheets} />
        </>
      ) : (
        <section aria-label="My evaluation" className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold text-foreground">My evaluation</h2>
          {p.phase === "before" ? (
            <div className="flex max-w-[640px] flex-col gap-1 rounded-card border border-border bg-card p-6">
              <p className="text-base font-semibold text-foreground">{A5_TEXT.before}</p>
              {p.identity.when ? <p className="font-mono text-sm text-muted-foreground">{p.identity.when}</p> : null}
            </div>
          ) : p.phase === "none" ? (
            <p className="text-sm text-muted-foreground">{A5_TEXT.notEvaluator}</p>
          ) : (
            <Sheet {...p} />
          )}
        </section>
      )}
    </div>
  );
}
