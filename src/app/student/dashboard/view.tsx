// The markup of the Student dashboard (S1, design/screens/S1.md, FR-TRK-01, FR-TRK-05, FR-WFL-12, Task R7a.1).
// `page.tsx` loads the data and passes it here, with the title action. /lab renders this view with mock props.
// This file composes patterns only and imports nothing from src/server except types (IMPLEMENTATION_PLAN.md §2).
// One maroon button on the page: the Docket action (G1). An outside status shows only as the Docket blocker (S1 rules).
import Link from "next/link";
import { Docket } from "@/components/patterns/docket";
import { EmptyState } from "@/components/patterns/empty-state";
import { Flag } from "@/components/patterns/flag";
import { IdentityLine } from "@/components/patterns/identity-line";
import { Stepper } from "@/components/patterns/stepper";
import { TaskList } from "@/components/patterns/task-list";
import { buttonVariants } from "@/components/patterns/button";
import { cn } from "@/lib/utils";
import type { MilestoneStatus } from "@/server/domain/milestone";
import { TitleEditor, type TitleEditorProps } from "./title-editor";

export const S1_TEXT = {
  noRecord: { title: "Your thesis record is not open yet.", body: "The Coordinator opens it when your account is ready." },
  noDates: "No dates yet. Your defense date appears here after the Coordinator confirms it.",
  noComments: "No comments yet.",
  noConsultation: "No consultation booked.",
  noTitle: "Your thesis",
} as const;

export type DashboardViewProps =
  | { record: false }
  | {
      record: true;
      identity: { title: string | null; degreeLevel: "masters" | "doctoral"; titleEditable: boolean };
      onRename: TitleEditorProps["action"];
      /** The Docket (DESIGN.md §5.3). `current` 1 to 4, `completed` from the same rule as PROCESS. */
      docket: {
        current: 1 | 2 | 3 | 4;
        completed: number[];
        milestone: string;
        status: MilestoneStatus;
        /** The wait, in one line, when the Student does not act now (BR-18). */
        blocker: string | null;
        /** The one primary action and the sentence that names it. */
        action: { label: string; href: string; text: string } | null;
        formLink?: { href: string; label: string };
        /** "See the whole process" on the first day. */
        processLink: boolean;
      };
      /** The residency flag text (FR-WFL-12). Information only, never a block (BR-17). */
      residency: string | null;
      /** The key dates as label and value. Empty: the first-day text. */
      keyDates: { label: string; value: string }[];
      checklist: { label: string; items: { id: string; label: string; done: boolean }[] };
      adviser: { name: string; openComments: number; anyComments: boolean; nextConsultation: string | null };
      /** The defense results page (S5), while an attempt exists (UX-028). */
      defenseHref: string | null;
    };

function Region({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-4 border-t border-border pt-8">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      {children}
    </section>
  );
}

const LINK = "text-sm font-medium text-link underline-offset-4 hover:underline";

export function DashboardView(props: DashboardViewProps) {
  if (!props.record) {
    return (
      <div className="flex flex-col gap-8">
        <h1 className="font-serif text-2xl font-semibold text-foreground">Dashboard</h1>
        <EmptyState title={S1_TEXT.noRecord.title} body={S1_TEXT.noRecord.body} />
      </div>
    );
  }
  const { identity, docket, adviser } = props;
  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-3">
        <h1 className="sr-only">Dashboard</h1>
        <IdentityLine title={identity.title ?? S1_TEXT.noTitle} degreeLevel={identity.degreeLevel} ownView />
        <TitleEditor title={identity.title ?? ""} editable={identity.titleEditable} action={props.onRename} />
      </header>

      <div className="flex flex-col gap-4">
        <Stepper current={docket.current} completed={docket.completed} />
        <Docket
          step={docket.current}
          milestone={docket.milestone}
          status={docket.status}
          blocker={docket.blocker}
          formLink={docket.formLink}
          processLink={docket.processLink}
          action={
            docket.action ? (
              <>
                <span className="basis-full text-base text-foreground">{docket.action.text}</span>
                <Link href={docket.action.href} className={cn(buttonVariants())}>
                  {docket.action.label}
                </Link>
              </>
            ) : null
          }
        />
        {props.residency ? <Flag>{props.residency}</Flag> : null}
      </div>

      <Region title="Key dates">
        {props.keyDates.length === 0 ? (
          <p className="text-base text-muted-foreground">{S1_TEXT.noDates}</p>
        ) : (
          <dl className="grid max-w-[640px] grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-card border border-border bg-card p-6 text-sm">
            {props.keyDates.map((d) => (
              <div key={d.label} className="contents">
                <dt className="text-muted-foreground">{d.label}</dt>
                <dd className="font-mono text-[0.85rem] text-foreground">{d.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {props.defenseHref ? (
          <Link className={LINK} href={props.defenseHref}>
            Open the defense results
          </Link>
        ) : null}
      </Region>

      <div className="border-t border-border pt-8">
        <TaskList
          groups={[
            {
              label: props.checklist.label,
              items: props.checklist.items.map((i) => ({
                id: i.id,
                stamp: { kind: "status", tone: i.done ? "done" : "neutral", label: i.done ? "Done" : "Not done" },
                label: i.label,
              })),
              empty: <EmptyState title="No checklist for this step." body="The list appears when a defense date is near." />,
            },
          ]}
        />
      </div>

      <Region title="Adviser and comments">
        <dl className="grid max-w-[640px] grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          <dt className="text-muted-foreground">Adviser</dt>
          <dd className="text-foreground">{adviser.name}</dd>
          <dt className="text-muted-foreground">Open comments</dt>
          <dd className="text-foreground">
            {adviser.anyComments ? <span className="font-mono tabular-nums">{adviser.openComments}</span> : S1_TEXT.noComments}
          </dd>
          <dt className="text-muted-foreground">Next consultation</dt>
          <dd className="text-foreground">{adviser.nextConsultation ?? S1_TEXT.noConsultation}</dd>
        </dl>
      </Region>
    </div>
  );
}
