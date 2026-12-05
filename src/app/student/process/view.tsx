// The markup of the Thesis process screen (PROCESS, design/screens/PROCESS.md, FR-TRK-01, FR-DOC-01, Task R4.3).
// `page.tsx` (R4.6, after gate UX-P-04) loads the data and passes it here. /lab renders this view with mock props.
// This file composes patterns only and imports nothing from src/server except types (IMPLEMENTATION_PLAN.md §2).
// No action on this page except form downloads. Stage 0 is not a step. Only the Student's degree level (G2).
import { EmptyState } from "@/components/patterns/empty-state";
import { Glyph } from "@/components/patterns/glyphs";
import { formLabel } from "@/components/patterns/status";
import { StepByStep } from "@/components/patterns/step-by-step";
import { Stepper } from "@/components/patterns/stepper";
import { buttonVariants } from "@/components/patterns/button";
import { cn } from "@/lib/utils";
import type { MilestoneCode, MilestoneStatus } from "@/server/domain/milestone";
import { activityTicks, processSteps, type DegreeLevel, type ProcessRecords, type ProcessActivity, type ProcessForm, type ProcessPosition, type StepCounts } from "./steps";

export type ProcessViewProps = {
  degreeLevel: DegreeLevel;
  position: ProcessPosition;
  /** The link of a blank form (decision R4-b). Leave it out to show the forms with no download (R4-b C). */
  formHref?: (code: string) => string;
  /** R4-d, passed to the step-by-step pattern. */
  phone?: "accordion" | "current";
  /** The milestone status (UX-P-07a feedback): the checklist ticks itself from it. Leave it out for no ticks. */
  status?: MilestoneStatus;
  /** The Coordinator's existing records for the items the status cannot show (no manual tick, UX-P-07a). */
  records?: ProcessRecords;
  /** D-6: the counts of the thesis template (`processCounts`). Leave it out for the v1 defaults (/lab). */
  counts?: StepCounts;
};

const DEGREE: Record<DegreeLevel, string> = { masters: "Master's", doctoral: "Doctoral" };
const KIND_GLYPH = { gate: "gate", defense: "defense" } as const;

// UX-P-07a feedback (owner, 28 Nov 2026): a numbered checklist. Each activity ticks itself from the milestone status;
// the Student does not tick it (a mark the Student sets needs a decision and a data change). The mark is a glyph,
// not a checkbox, because nothing here is a control. Screen readers hear "Done:" or "Not done yet:" first.
function Activities({ items, ticks }: { items: ProcessActivity[]; ticks?: boolean[] }) {
  return (
    <ol className="flex flex-col divide-y divide-border border-y border-border">
      {items.map((a, i) => {
        const done = ticks?.[i] ?? false;
        return (
          <li key={i} data-done={ticks ? String(done) : undefined} className="grid grid-cols-[1.75rem_1.5rem_minmax(0,1fr)] gap-x-3 gap-y-0.5 py-2.5 sm:grid-cols-[1.75rem_1.5rem_8.5rem_minmax(0,1fr)]">
            <span data-slot="activity-no" aria-hidden="true" className="pt-0.5 text-right font-mono text-sm text-muted-foreground tabular-nums">{i + 1}</span>
            <span aria-hidden="true" className={cn("pt-0.5", done ? "text-tone-done-fg" : "text-muted-foreground")}>
              <Glyph name={done ? "done" : "todo"} size={20} />
            </span>
            <span className="text-sm font-medium text-muted-foreground max-sm:col-start-3">{a.who}</span>
            <span className={cn("flex items-start gap-2 text-base text-foreground max-sm:col-start-3", (a.kind === "gate" || a.kind === "defense") && "font-medium", done && "text-muted-foreground")}>
              {a.kind === "gate" || a.kind === "defense" ? <Glyph name={KIND_GLYPH[a.kind]} size={20} className="mt-0.5 shrink-0 text-primary" /> : null}
              <span className="min-w-0">
                {ticks ? <span className="sr-only">{done ? "Done: " : "Not done yet: "}</span> : null}
                {a.text}
                {a.kind === "outside" ? (
                  <span className="ml-2 inline-flex items-center rounded-full border border-dashed border-divider-strong px-2 py-px align-middle text-[0.8rem] leading-4 font-medium text-muted-foreground">
                    Outside office
                  </span>
                ) : null}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Forms({ forms, formHref }: { forms: ProcessForm[]; formHref?: (code: string) => string }) {
  if (forms.length === 0) {
    return <p className="text-sm text-muted-foreground">This step has no TDW forms. You upload the clearance evidence on the Clearance page.</p>;
  }
  return (
    <ul className="flex flex-col divide-y divide-border border-y border-border">
      {forms.map((f) => (
        <li key={f.code} className="flex min-h-(--row-h-comfortable) flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <span className="flex min-w-0 items-baseline gap-3">
            <span className="shrink-0 font-mono text-sm text-foreground">{formLabel(f.code)}</span>
            <span className="text-base text-foreground">{f.name}</span>
          </span>
          {formHref ? (
            <a href={formHref(f.code)} download className={cn(buttonVariants({ variant: "outline", size: "sm" }), "shrink-0 self-start sm:self-auto")}>
              Download form<span className="sr-only">, {formLabel(f.code)} {f.name}, Word file</span>
            </a>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

const CODE_OF_STEP: Record<number, MilestoneCode> = { 1: "proposal", 2: "pre_final", 3: "final", 4: "final" };

export function ProcessView({ degreeLevel, position, formHref, phone, status, records, counts }: ProcessViewProps) {
  const steps = processSteps(degreeLevel, counts);
  const ticks = status ? activityTicks(steps, position.current ? CODE_OF_STEP[position.current]! : "final", status, records) : undefined;
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="font-serif text-2xl font-semibold text-foreground">Thesis process</h1>
        <p className="text-base text-muted-foreground">{DEGREE[degreeLevel]}</p>
      </header>
      {/* Below 640 px the four labels do not fit; the step list under it shows the same path (G3). */}
      <Stepper current={position.current ?? 4} completed={position.completed} className="max-sm:hidden" />
      <StepByStep
        phone={phone}
        steps={steps.map((s, i) => ({
          id: s.id,
          title: s.title,
          meta: s.meta,
          current: position.current === i + 1,
          done: position.completed.includes(i + 1),
          body: (
            <div className="flex flex-col gap-5">
              <section className="flex flex-col gap-2">
                <h3 className="text-sm font-semibold text-text-secondary">What happens, in order</h3>
                <Activities items={s.activities} ticks={ticks?.[i]} />
              </section>
              <section className="flex flex-col gap-2">
                <h3 className="text-sm font-semibold text-text-secondary">Forms</h3>
                <Forms forms={s.forms} formHref={formHref} />
              </section>
            </div>
          ),
        }))}
      />
    </div>
  );
}

// R7a.2: the first-day state, before the Coordinator opens the record. It was in page.tsx until R7a (UX-P-07a).
export const PROCESS_NO_RECORD = {
  title: "Your thesis record is not open yet.",
  body: "The steps of your degree level appear here when the Coordinator opens your record.",
} as const;

/** PROCESS before the record is open (R7a.2). */
export function ProcessEmptyView() {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-serif text-2xl font-semibold text-foreground">Thesis process</h1>
      <EmptyState title={PROCESS_NO_RECORD.title} body={PROCESS_NO_RECORD.body} />
    </div>
  );
}
