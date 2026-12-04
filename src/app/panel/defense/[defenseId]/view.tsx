// The markup of the Panel Member Defense Day screen (P4, design/screens/P4.md, FR-DEF-05 to FR-DEF-07, FR-REV-12,
// BR-01, BR-10, BR-15, BR-17, BR-18, Task R7c.4). `page.tsx` loads the data and passes it here, with the server actions
// (bound in the page). /lab renders this view with mock props. This file composes patterns and shared parts. It imports
// nothing from src/server except types (IMPLEMENTATION_PLAN.md §2).
// R7c-a A: tabs: My evaluation, Manuscript and comments (Final only), Verdict (the verdict seat only). One tab: no tab
// list (as A5). R7c-c A: the sheet is the shared A5 and P4 sheet. Scores are ink numbers (F4, BR-15). A missing sheet
// and a differing Action Taken are flags that never block (F2, BR-17). 48 px targets on Defense Day (UX-025).
import Link from "next/link";
import type { ReactNode } from "react";
import { ActionForm } from "@/app/_components/action-form";
import { VerdictPanel } from "@/app/_components/defense-panels";
import { MySheet, type ActionTaken, type SheetForm, type SheetRow } from "@/app/_components/defense-sheet";
import { Flag } from "@/components/patterns/flag";
import { IdentityLine } from "@/components/patterns/identity-line";
import { MilestoneStatusPill } from "@/components/patterns/status";
import { Tabs, type TabItem } from "@/components/patterns/tabs";
import type { VerdictMember } from "@/components/patterns/verdict";
import type { MilestoneStatus } from "@/server/domain/milestone";

type Result = Promise<{ ok?: true; error?: string }>;

export const P4_TEXT = {
  before: "Opens at the scheduled start.",
  notEvaluator: "You do not complete a sheet for this defense.",
  substitute: "You sit on this defense as a substitute member.",
} as const;

export type PanelDefenseViewProps = {
  identity: { title: string; student: string; degreeLevel: "masters" | "doctoral"; milestone: string; when: string | null; place: string | null };
  status: MilestoneStatus;
  /** D-11: a substitute for this attempt sees the banner (P4 region 1). */
  isSubstitute: boolean;
  /** before: the scheduled start has not come (BR-10). open: the form. verified, closed: read only. none: no sheet. */
  phase: "before" | "open" | "verified" | "closed" | "none";
  form: SheetForm;
  rows: SheetRow[];
  comments: Record<string, string>;
  actionTaken: ActionTaken | null;
  /** Why Save is blocked in the open phase (SITEMAP §9 words), or undefined. */
  blockedReason: string | undefined;
  sheets: { saved: number; expected: number };
  /** The Final: the P2 link for the "Manuscript and comments" tab. Null at Milestones 1 and 2. */
  manuscriptHref: string | null;
  /** The verdict seat only (Lead Panel Member, or Panel Chair at the Final); null for every other member. */
  verdict: {
    members: VerdictMember[];
    canRecord: boolean;
    /** The data layer's reason when the record control is blocked (BR-18). */
    reason: string | undefined;
    recorded: ActionTaken | null;
    closed: boolean;
    /** The data layer's reason when "Mark the defense held" is blocked, or undefined. */
    heldReason: string | undefined;
    /** The last sheet save or verdict (R7d.4, FR-DEF-07), or null before any. */
    updatedAt: Date | null;
  } | null;
  onSave: (form: FormData) => Result;
  /** `recordVerdictAction`, bound to the milestone in the page. The form sends `verdict`. */
  onRecord: (form: FormData) => Result;
  /** `markHeldAction`, bound to the milestone in the page. */
  onMarkHeld: (form: FormData) => Result;
};

function MyEvaluation(p: PanelDefenseViewProps) {
  if (p.phase === "before") {
    return (
      <div className="flex max-w-[640px] flex-col gap-1 rounded-card border border-border bg-card p-6">
        <p className="text-base font-semibold text-foreground">{P4_TEXT.before}</p>
        {p.identity.when ? <p className="font-mono text-sm text-muted-foreground">{p.identity.when}</p> : null}
      </div>
    );
  }
  if (p.phase === "none") return <p className="text-sm text-muted-foreground">{P4_TEXT.notEvaluator}</p>;
  return (
    <div className="flex flex-col gap-3">
      <MySheet phase={p.phase} form={p.form} rows={p.rows} comments={p.comments} actionTaken={p.actionTaken} blockedReason={p.blockedReason} onSave={p.onSave} />
      <p className="text-sm text-muted-foreground">
        {p.sheets.saved} of {p.sheets.expected} sheets are saved.
      </p>
    </div>
  );
}

function VerdictTab({ v, onRecord, onMarkHeld, student }: { v: NonNullable<PanelDefenseViewProps["verdict"]>; onRecord: PanelDefenseViewProps["onRecord"]; onMarkHeld: PanelDefenseViewProps["onMarkHeld"]; student: string }) {
  return (
    <div className="flex max-w-[720px] flex-col gap-6">
      <VerdictPanel members={v.members} canRecord={v.canRecord} recordReason={v.reason} recorded={v.recorded} closed={v.closed} updatedAt={v.updatedAt} record={onRecord} student={student} />
      {v.closed ? null : <ActionForm action={onMarkHeld} submitLabel="Mark the defense held" variant="outline" blockedReason={v.heldReason} resetOnSuccess={false} />}
    </div>
  );
}

export function PanelDefenseView(p: PanelDefenseViewProps) {
  const facts = [p.identity.milestone, p.identity.when, p.identity.place].filter(Boolean).join(" · ");
  const tabs: TabItem[] = [{ id: "mine", label: "My evaluation", panel: <MyEvaluation {...p} /> }];
  if (p.manuscriptHref) {
    tabs.push({
      id: "manuscript",
      label: "Manuscript and comments",
      panel: (
        <p className="text-sm text-foreground">
          <Link href={p.manuscriptHref as never} className="font-medium text-link underline-offset-4 hover:underline">
            Open the manuscript and comments
          </Link>
        </p>
      ),
    });
  }
  if (p.verdict) tabs.push({ id: "verdict", label: "Verdict", panel: <VerdictTab v={p.verdict} onRecord={p.onRecord} onMarkHeld={p.onMarkHeld} student={p.identity.student} /> });
  let body: ReactNode = tabs[0]!.panel;
  if (tabs.length > 1) body = <Tabs label="Defense Day" tabs={tabs} defaultTab="mine" />;
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <IdentityLine title={p.identity.title} degreeLevel={p.identity.degreeLevel} student={p.identity.student} />
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold text-foreground">Defense Day</h1>
          <MilestoneStatusPill status={p.status} />
        </div>
        <p className="font-mono text-sm text-muted-foreground">{facts}</p>
        {p.isSubstitute ? <Flag>{P4_TEXT.substitute}</Flag> : null}
      </header>
      <section aria-label="My evaluation and verdict" className="flex flex-col gap-4">
        {body}
      </section>
    </div>
  );
}
