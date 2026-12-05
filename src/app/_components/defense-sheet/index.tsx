// The member's own Defense Day sheet, shared by A5 and P4 (R7c-c A, UX-P-07c; FR-DEF-05, FR-DEF-06, BR-01, BR-15, F4,
// INV-14). Open: the rubric sheet (TDW 08, TDW 13) or the TDW 10 comments form. Verified or closed: the values as text
// with a stamp (R6-b A). Save stays blocked until an Action Taken and every score (UX-P-07b). Server-safe: the client
// parts are the two forms. It imports nothing from src/server.
import { DefenseSheet } from "@/app/_components/defense-panels";
import { RubricSheet } from "./rubric-sheet";
import { ACTION_TAKEN, Tdw10Form, type ActionTaken } from "./tdw10-form";

export { ACTION_TAKEN, CHOOSE_ACTION, MISSING_SCORE, type ActionTaken } from "./tdw10-form";

export const FORM_NAME = { TDW_08: "TDW 08 Proposal evaluation", TDW_10: "TDW 10 Pre-Final evaluation", TDW_13: "TDW 13 Final evaluation" } as const;
export type SheetForm = keyof typeof FORM_NAME;
export type SheetRow = { id: string; code: string; name: string; weight: number; score: number | null };

export type SheetProps = {
  /** "verified": the Coordinator verified the sheet. "closed": the defense is closed. Any other phase: the form. */
  phase: string;
  form: SheetForm;
  rows: SheetRow[];
  comments: Record<string, string>;
  actionTaken: ActionTaken | null;
  /** Why Save is blocked in the open phase (SITEMAP §9 words), or undefined. */
  blockedReason: string | undefined;
  onSave: (form: FormData) => Promise<{ ok?: true; error?: string }>;
};

export function MySheet(p: SheetProps) {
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
