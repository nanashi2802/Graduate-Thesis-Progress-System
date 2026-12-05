// The markup of the Adviser dashboard (A1, design/screens/A1.md, FR-TRK-02, FR-TRK-06, FR-REV-09, FR-WFL-11,
// Task R7b.1). `page.tsx` loads the data and passes it here, with the approve action and the TDW 03 uploaders.
// /lab renders this view with mock props. This file composes patterns and the route's own parts. It imports nothing
// from src/server except types (IMPLEMENTATION_PLAN.md §2).
// Flags are information only and never block (BR-17). The stepper uses the approved colors (UX-D-08: maroon for done).
import Link from "next/link";
import type { ReactNode } from "react";
import { ActionForm } from "@/app/_components/action-form";
import { processPosition } from "@/app/student/process/steps";
import { EmptyState } from "@/components/patterns/empty-state";
import { Flag } from "@/components/patterns/flag";
import { MilestoneStatusPill } from "@/components/patterns/status";
import { Stepper } from "@/components/patterns/stepper";
import { formatPht } from "@/lib/date";
import type { MilestoneCode, MilestoneStatus } from "@/server/domain/milestone";
import { ActionQueue, type QueueRowView } from "./action-queue";

type Action = (form: FormData) => Promise<{ ok?: true; error?: string }>;
type QueueKind = "gate_1a" | "gate_1b" | "data_gathering" | "tdw03" | "consultation_request";

export const A1_TEXT = {
  noQueue: { title: "No requests are waiting.", body: "Requests appear here when an advisee marks a version Ready." },
  noAdvisees: { title: "No advisees yet.", body: "The Coordinator assigns advisees when they make a Student account." },
  limit: "You advise more active Students than the advisee limit. You can still take every action.",
} as const;

const MILESTONE: Record<MilestoneCode, string> = { proposal: "Proposal", pre_final: "Pre-Final", final: "Final" };

/** The request of each queue item, in plain words, with its gate tag (DESIGN.md §8.3). */
const REQUEST: Record<QueueKind, { request: string; gate: string | null }> = {
  gate_1a: { request: "Review the Ready version", gate: "Gate 1a" },
  gate_1b: { request: "Endorse the manuscript for the defense", gate: "Gate 1b" },
  data_gathering: { request: "Data gathering waits for your approval", gate: null },
  tdw03: { request: "Upload the signed TDW 03", gate: null },
  consultation_request: { request: "Answer a consultation request", gate: null },
};

export type A1QueueItem = {
  id: string;
  kind: QueueKind;
  student: string;
  milestone: MilestoneCode | null;
  daysWaiting: number;
  prId: string | null;
  milestoneId: string | null;
  /** The TDW 03 uploader of this row (`tdw03` only). */
  upload?: ReactNode;
};

export type A1Advisee = {
  thesisId: string;
  student: string;
  milestone: MilestoneCode;
  status: MilestoneStatus;
  prId: string | null;
  attemptId: string | null;
  pacingFlag: boolean;
  /** D-7: the open threads of the current manuscript. */
  openComments: number;
  /** D-7: the defense start, after the date is set. It replaces the open-comments fact. */
  defenseDate: Date | null;
  /** D-7: the next confirmed consultation with this advisee, from the Adviser's bookings. */
  nextConsultation: Date | null;
};

export type AdviserDashboardViewProps = {
  /** Oldest first (the data sorts it). */
  queue: A1QueueItem[];
  advisees: A1Advisee[];
  /** FR-TRK-06, D-27: only when the C8 parameter is on. */
  adviseeLimitFlag: boolean;
  /** `approveDataGatheringAction` (FR-WFL-11). The form sends `milestoneId`. */
  onApprove: Action;
};

function queueRow(q: A1QueueItem, onApprove: Action): QueueRowView {
  const words = REQUEST[q.kind];
  let link: QueueRowView["link"] = null;
  let control: ReactNode = null;
  if ((q.kind === "gate_1a" || q.kind === "gate_1b") && q.prId) link = { label: "Open the review", href: `/adviser/pr/${q.prId}`};
  if (q.kind === "consultation_request") link = { label: "Answer the request", href: "/adviser/availability"};
  if (q.kind === "data_gathering" && q.milestoneId) {
    control = (
      <ActionForm action={onApprove} submitLabel="Approve data gathering" variant="outline" resetOnSuccess={false} className="flex flex-col gap-1">
        <input type="hidden" name="milestoneId" value={q.milestoneId} />
      </ActionForm>
    );
  }
  if (q.kind === "tdw03") control = q.upload ?? null;
  return { id: q.id, student: q.student, milestone: q.milestone ? MILESTONE[q.milestone] : null, request: words.request, gate: words.gate, daysWaiting: q.daysWaiting, link, control };
}

const comments = (n: number) => (n === 0 ? "No open comments" : n === 1 ? "1 open comment" : `${n} open comments`);

/** The two facts of an advisee row (A1 region 2, G6): open comments, or the defense date once set; the next consultation. */
export function adviseeFacts(a: A1Advisee): [string, string] {
  const first = a.defenseDate ? `Defense ${formatPht(a.defenseDate)}` : comments(a.openComments);
  const second = a.nextConsultation ? `Next consultation ${formatPht(a.nextConsultation)}` : "No consultation booked";
  return [first, second];
}

const LINK = "text-sm font-medium text-link underline-offset-4 hover:underline";

function AdviseeRow({ a }: { a: A1Advisee }) {
  const position = processPosition(a.milestone, a.status);
  const [fact1, fact2] = adviseeFacts(a);
  return (
    <li className="flex flex-col gap-3 py-4 xl:flex-row xl:items-center xl:justify-between xl:gap-6">
      <div className="flex min-w-0 flex-col gap-4">
        <p className="flex flex-wrap items-center gap-3">
          <span className="text-base font-semibold text-foreground">{a.student}</span>
          <MilestoneStatusPill status={a.status} milestone={a.milestone} />
        </p>
        {/* UX-P-07b feedback (owner): more space above and below the stepper. */}
        <Stepper current={position.current ?? 4} completed={position.completed} className="py-2" />
        <p className="text-sm text-muted-foreground">
          {fact1} · {fact2}
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1">
        {a.prId ? (
          <Link href={`/adviser/pr/${a.prId}`} className={LINK}>
            Open the manuscript<span className="sr-only"> of {a.student}</span>
          </Link>
        ) : (
          <span className="text-sm text-muted-foreground">No manuscript yet</span>
        )}
        {a.attemptId ? (
          <span aria-hidden="true" className="text-sm text-muted-foreground">
            ·
          </span>
        ) : null}
        {a.attemptId ? (
          <Link href={`/adviser/defense/${a.attemptId}`} className={LINK}>
            Defense Day<span className="sr-only"> of {a.student}</span>
          </Link>
        ) : null}
      </div>
    </li>
  );
}

function Region({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-label={title} className="flex scroll-mt-20 flex-col gap-3">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      {children}
    </section>
  );
}

export function AdviserDashboardView({ queue, advisees, adviseeLimitFlag, onApprove }: AdviserDashboardViewProps) {
  const late = advisees.filter((a) => a.pacingFlag);
  return (
    <div className="flex flex-col gap-10">
      <h1 className="text-2xl font-semibold text-foreground">Advisees</h1>
      <Region id="queue" title={`Action queue · ${queue.length}`}>
        <ActionQueue rows={queue.map((q) => queueRow(q, onApprove))} empty={A1_TEXT.noQueue} />
      </Region>
      <Region title="Your advisees">
        {adviseeLimitFlag ? <Flag>{A1_TEXT.limit}</Flag> : null}
        {late.length > 0 ? (
          <Flag>
            {late.length === 1 ? "1 advisee is" : `${late.length} advisees are`} past the target date: {late.map((a) => a.student).join(", ")}.
          </Flag>
        ) : null}
        {advisees.length === 0 ? (
          <EmptyState title={A1_TEXT.noAdvisees.title} body={A1_TEXT.noAdvisees.body} />
        ) : (
          <ul className="flex flex-col divide-y divide-border border-y border-border">
            {advisees.map((a) => (
              <AdviseeRow key={a.thesisId} a={a} />
            ))}
          </ul>
        )}
      </Region>
    </div>
  );
}
