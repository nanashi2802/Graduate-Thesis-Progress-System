// The markup of the Student defense results (S5, design/screens/S5.md, FR-DEF-11, FR-DEF-12, BR-11, BR-15, Task R7a.6).
// `page.tsx` loads the data and passes it here. /lab renders this view with mock props.
// This file composes patterns only and imports nothing from src/server except types (IMPLEMENTATION_PLAN.md §2).
// No grade and no grade equivalent (BR-15, F4): a total is a plain number in ink, never a color and never a word.
import { EmptyState } from "@/components/patterns/empty-state";
import { IdentityLine } from "@/components/patterns/identity-line";
import { StatusPill, type Tone } from "@/components/patterns/status";
import { TaskList } from "@/components/patterns/task-list";

export type Verdict = "approved" | "approved_with_revisions" | "disapproved";

const VERDICT: Record<Verdict, { label: string; tone: Tone; next: string }> = {
  approved: { label: "Approved", tone: "done", next: "No revisions are needed. Your Coordinator prepares the next step." },
  approved_with_revisions: { label: "Approved with Revisions", tone: "active", next: "Revise your manuscript with the Minutes. Your committee accepts the revisions." },
  disapproved: { label: "Disapproved", tone: "returned", next: "Your manuscript is open again. Revise it, then ask for a new defense date." },
};

export const S5_TEXT = {
  notReady: { title: "The results are not ready.", body: "They appear after the Coordinator verifies every signed sheet." },
  noMinutes: "The Coordinator has not issued the Minutes yet.",
  noSteps: { title: "No revision items.", body: "The revision items from the Minutes appear here." },
  noAction: "No Action Taken",
} as const;

export type ResultsViewProps = {
  identity: { title: string; degreeLevel: "masters" | "doctoral"; milestone: string; defenseDate: string | null } | null;
  attemptNo: number;
  /** Null until every expected sheet is verified (BR-11). */
  results: {
    verdict: Verdict | null;
    /** Data addition D-1 (approved 28 Nov 2026): each member's name and designation. */
    members: { name: string; designation: string; total: number | null; actionTaken: Verdict | null }[];
    minutes: string | null;
    /** The revision items of the attempt (FR-REV-13). */
    nextSteps: { id: string; body: string; done: boolean }[];
  } | null;
  history: { id: string; attemptNo: number; label: string }[];
};

export const verdictLabel = (v: Verdict) => VERDICT[v].label;

export function ResultsView({ identity, attemptNo, results, history }: ResultsViewProps) {
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <h1 className="font-serif text-2xl font-semibold text-foreground">Defense results</h1>
        {identity ? (
          <>
            <IdentityLine title={identity.title} degreeLevel={identity.degreeLevel} ownView />
            <p className="text-sm text-muted-foreground">
              {identity.milestone} Defense · Attempt {attemptNo}
              {identity.defenseDate ? <span className="font-mono text-[0.85rem]"> · {identity.defenseDate}</span> : null}
            </p>
          </>
        ) : null}
      </header>

      {results === null ? (
        <EmptyState title={S5_TEXT.notReady.title} body={S5_TEXT.notReady.body} />
      ) : (
        <>
          {results.verdict ? (
            <section aria-label="Verdict" className="flex max-w-[640px] flex-col gap-2 rounded-card border border-border bg-card p-6">
              <h2 className="text-sm font-semibold text-muted-foreground">Verdict</h2>
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-xl font-semibold text-foreground">{VERDICT[results.verdict].label}</p>
                <StatusPill tone={VERDICT[results.verdict].tone} label={VERDICT[results.verdict].label} />
              </div>
              <p className="text-base text-foreground">{VERDICT[results.verdict].next}</p>
            </section>
          ) : null}

          <section aria-label="Member results" className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold text-foreground">Member results</h2>
            <div className="overflow-x-auto rounded-card border border-border">
              <table className="w-full min-w-[480px] border-collapse text-sm">
                <caption className="sr-only">Each member&apos;s rubric total and Action Taken</caption>
                <thead>
                  <tr className="border-b border-border bg-muted text-left">
                    <th scope="col" className="px-4 py-3 font-semibold text-foreground">Member</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold text-foreground">Rubric total</th>
                    <th scope="col" className="px-4 py-3 font-semibold text-foreground">Action Taken</th>
                  </tr>
                </thead>
                <tbody>
                  {results.members.map((m) => (
                    <tr key={`${m.name}-${m.designation}`} className="h-(--row-h-comfortable) border-b border-border last:border-b-0">
                      <th scope="row" className="px-4 py-2 text-left font-normal text-foreground">
                        {m.name}
                        <span className="block text-[0.8rem] text-muted-foreground">{m.designation}</span>
                      </th>
                      <td data-cell="total" className="px-4 py-2 text-right font-mono text-foreground tabular-nums">{m.total === null ? "" : String(m.total)}</td>
                      <td className="px-4 py-2 text-foreground">{m.actionTaken ? VERDICT[m.actionTaken].label : S5_TEXT.noAction}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-label="Minutes" className="flex flex-col gap-2 border-t border-border pt-6">
            <h2 className="text-lg font-semibold text-foreground">Minutes</h2>
            {results.minutes ? (
              <p className="max-w-[65ch] text-base whitespace-pre-wrap text-foreground">{results.minutes}</p>
            ) : (
              <p className="text-base text-muted-foreground">{S5_TEXT.noMinutes}</p>
            )}
          </section>

          <div className="border-t border-border pt-6">
            <TaskList
              groups={[
                {
                  label: "Next steps",
                  items: results.nextSteps.map((s) => ({
                    id: s.id,
                    stamp: { kind: "status", tone: s.done ? "done" : "neutral", label: s.done ? "Accepted" : "Open" },
                    label: s.body,
                  })),
                  empty: <EmptyState title={S5_TEXT.noSteps.title} body={S5_TEXT.noSteps.body} />,
                },
              ]}
            />
          </div>
        </>
      )}

      {history.length > 1 || (history.length === 1 && results === null) ? (
        <TaskList
          groups={[
            {
              label: "Attempt history",
              collapsed: true,
              items: history.map((h) => ({ id: h.id, label: `Attempt ${h.attemptNo}`, reason: { text: h.label, kind: "note" } })),
            },
          ]}
        />
      ) : null}
    </div>
  );
}
