// The markup of the Adviser consultations screen (A3, design/screens/A3.md, FR-SCH-05, FR-SCH-06, BR-16, Task R7b.3).
// `page.tsx` loads the data (one log read for each milestone, D-8) and passes it here, with the 2 server actions and
// `renderUpload` (the TDW 03 uploader). /lab renders this view with mock props. This file composes patterns and the
// route's own parts. It imports nothing from src/server except types (IMPLEMENTATION_PLAN.md §2).
// R7b-e A: name chips, and a select above 8 advisees. No page subtitle (G4). Times say PHT (UX-021).
import Link from "next/link";
import type { ReactNode } from "react";
import { ActionForm } from "@/app/_components/action-form";
import { ConsultationLog } from "@/components/patterns/consultation-log";
import { EmptyState } from "@/components/patterns/empty-state";
import { FormField, control } from "@/components/patterns/form-field";
import { DocumentStamp, type DocumentState } from "@/components/patterns/status";
import { Tabs } from "@/components/patterns/tabs";
import { formatPht, formatPhtRange } from "@/lib/date";
import { blankFormHref } from "@/lib/forms";
import type { MilestoneCode, MilestoneStatus } from "@/server/domain/milestone";
import { AdviseeOverview } from "./overview";

export const A3_TEXT = {
  noLog: { title: "No consultations yet.", body: "Entries appear here after each booked consultation." },
  noAdvisees: { title: "No advisees yet.", body: "The Coordinator assigns advisees when they make a Student account." },
  needTopic: "The Student adds the topic first.",
  notStarted: "The consultation has not started.",
  beforeDate: "The Coordinator confirms the defense date only after the signed TDW 03 is uploaded.",
  readOnly: "This phase is closed. Its log is read only.",
  later: (phase: string) => `Opens when the ${phase} milestone starts.`,
} as const;

/** More advisees than this: a select in place of the chips (R7b-e fallback). */
export const CHIP_LIMIT = 8;

const PHASE: Record<MilestoneCode, string> = { proposal: "Proposal", pre_final: "Pre-Final", final: "Final" };
const ORDER: MilestoneCode[] = ["proposal", "pre_final", "final"];
/** The TDW 03 is needed before the Coordinator confirms the date (FR-SCH-06). After that, the note goes. */
const BEFORE_DATE: MilestoneStatus[] = ["DRAFT", "READY", "RETURNED", "ADVISER_ENDORSED", "COMMITTEE_APPOINTED", "COMMITTEE_ENDORSED", "DATE_PROPOSED"];
/** The Adviser uploads the scan while no locked scan exists (FR-DOC-03). */
const UPLOAD_OPEN: DocumentState[] = ["not_started", "prepared", "returned"];

export type A3Entry = { id: string; heldAt: Date; place: string; topic: string | null; recommendations: string | null; confirmed: boolean };
export type A3Phase = {
  milestoneId: string;
  code: MilestoneCode;
  status: MilestoneStatus;
  entries: A3Entry[];
  /** D-8: the TDW 03 record state and its template item, or null when the template has none. */
  tdw03: { state: DocumentState; requiredItemId: string } | null;
};
export type A3Advisee = {
  thesisId: string;
  student: string;
  /** The current phase (the newest milestone). */
  current: MilestoneCode;
  /** The milestones that exist, oldest first. */
  phases: A3Phase[];
  /** Confirmed consultations with no log entry yet (FR-SCH-05: the Adviser drafts the entry as held). */
  toLog: { bookingId: string; startsAt: Date; endsAt: Date; mode: "in_person" | "online"; started: boolean }[];
  lastMeeting: Date | null;
  nextMeeting: Date | null;
};

export type ConsultationsViewProps = {
  advisees: A3Advisee[];
  /** The advisee of `?student=`, or null for "All advisees". With one advisee, the page passes that one. */
  selected: string | null;
  /** `draftLogAction` bound in the page: the form sends `place`. */
  onDraft: (bookingId: string, form: FormData) => Promise<{ ok?: true; error?: string }>;
  /** `confirmLogAction` bound in the page: the form sends `recommendations`. */
  onConfirm: (entryId: string, form: FormData) => Promise<{ ok?: true; error?: string }>;
  /** The TDW 03 uploader (`ScanUploader`) for one milestone. */
  renderUpload: (milestoneId: string, requiredItemId: string) => ReactNode;
};

const topics = (e: A3Entry) => (e.topic && e.confirmed ? `${e.topic}. Recommendations: ${e.recommendations ?? "None."}` : e.topic);

function Picker({ advisees, selected }: { advisees: A3Advisee[]; selected: string | null }) {
  if (advisees.length > CHIP_LIMIT) {
    return (
      <form method="get" className="flex flex-wrap items-end gap-3">
        <FormField label="Advisee" id="a3-student" reserve={false} className="w-72">
          <select name="student" defaultValue={selected ?? ""} className={control.input}>
            <option value="">All advisees</option>
            {advisees.map((a) => (
              <option key={a.thesisId} value={a.thesisId}>
                {a.student}
              </option>
            ))}
          </select>
        </FormField>
        <button type="submit" className="inline-flex h-10 items-center rounded-control border border-input bg-card px-4 text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          Open
        </button>
      </form>
    );
  }
  const chip = "inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring lg:min-h-9";
  // The selected chip is neutral: maroon is only for the one action to do now (G1).
  const on = "border-foreground bg-muted font-semibold text-foreground";
  const off = "border-border bg-card text-foreground hover:bg-muted";
  return (
    <nav aria-label="Advisees">
      <ul className="flex flex-wrap gap-2">
        <li>
          <Link href="?" aria-current={selected === null ? "page" : undefined} className={`${chip} ${selected === null ? on : off}`}>
            All advisees
          </Link>
        </li>
        {advisees.map((a) => (
          <li key={a.thesisId}>
            <Link href={`?student=${a.thesisId}`} aria-current={selected === a.thesisId ? "page" : undefined} className={`${chip} ${selected === a.thesisId ? on : off}`}>
              {a.student}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function FormCard({ phase, open, renderUpload }: { phase: A3Phase; open: boolean; renderUpload: ConsultationsViewProps["renderUpload"] }) {
  if (!phase.tdw03) return null;
  const href = blankFormHref("TDW_03");
  const canUpload = open && UPLOAD_OPEN.includes(phase.tdw03.state);
  return (
    <section aria-label="TDW 03 Consultation log form" className="flex max-w-[640px] flex-col gap-3 rounded-card border border-border bg-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base font-semibold text-foreground">TDW 03 Consultation log</h3>
        <DocumentStamp form="TDW_03" state={phase.tdw03.state} />
      </div>
      {open && BEFORE_DATE.includes(phase.status) ? <p className="text-sm text-muted-foreground">{A3_TEXT.beforeDate}</p> : null}
      <div className="flex flex-wrap items-start gap-4">
        {href ? (
          <a href={href} download className="inline-flex min-h-10 items-center text-sm font-medium text-link underline-offset-4 hover:underline">
            Download form
          </a>
        ) : null}
        {canUpload ? renderUpload(phase.milestoneId, phase.tdw03.requiredItemId) : null}
      </div>
    </section>
  );
}

function PhasePanel({ a, phase, props }: { a: A3Advisee; phase: A3Phase; props: ConsultationsViewProps }) {
  const open = phase.code === a.current;
  const toConfirm = open ? phase.entries.filter((e) => !e.confirmed) : [];
  return (
    <div className="flex flex-col gap-6">
      {!open ? <p className="text-sm text-muted-foreground">{A3_TEXT.readOnly}</p> : null}
      {open && a.toLog.length > 0 ? (
        <section aria-label="Consultations to add to the log" className="flex flex-col gap-3">
          <h3 className="text-base font-semibold text-foreground">Add to the log</h3>
          <ul className="flex flex-col divide-y divide-border border-y border-border">
            {a.toLog.map((b) => (
              <li key={b.bookingId} className="flex flex-col gap-2 py-3">
                <p className="text-sm font-medium text-foreground">
                  {formatPhtRange(b.startsAt, b.endsAt)} · {b.mode === "online" ? "Online" : "In person"}
                </p>
                <ActionForm action={props.onDraft.bind(null, b.bookingId)} submitLabel="Add to the log as held" variant="outline" blockedReason={b.started ? undefined : A3_TEXT.notStarted} className="flex flex-wrap items-end gap-3">
                  <FormField label="Place or platform (optional)" id={`place-${b.bookingId}`} reserve={false} className="w-64">
                    <input name="place" className={control.input} />
                  </FormField>
                </ActionForm>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <ConsultationLog
        caption="Consultation log (TDW 03)"
        rows={phase.entries.map((e) => ({ id: e.id, heldAt: e.heldAt, place: e.place, topics: topics(e), confirmed: e.confirmed }))}
        empty={<EmptyState title={A3_TEXT.noLog.title} body={A3_TEXT.noLog.body} />}
      />
      {toConfirm.length > 0 ? (
        <section aria-label="Entries to confirm" className="flex flex-col gap-4">
          <h3 className="text-base font-semibold text-foreground">Entries to confirm</h3>
          {toConfirm.map((e) => (
            <ActionForm
              key={e.id}
              action={props.onConfirm.bind(null, e.id)}
              submitLabel="Confirm entry"
              variant="outline"
              blockedReason={e.topic ? undefined : A3_TEXT.needTopic}
              resetOnSuccess={false}
              className="flex max-w-[640px] flex-col gap-2"
            >
              <p className="text-sm text-foreground">
                <span className="font-mono text-[0.8rem] text-muted-foreground">{formatPht(e.heldAt)}</span> · {e.place}. Topic: {e.topic ?? "not added yet"}
              </p>
              <FormField label="Recommendations (optional)" id={`rec-${e.id}`} reserve={false}>
                <textarea name="recommendations" rows={2} className={control.textarea} />
              </FormField>
            </ActionForm>
          ))}
        </section>
      ) : null}
      <FormCard phase={phase} open={open} renderUpload={props.renderUpload} />
    </div>
  );
}

function StudentLog({ a, props }: { a: A3Advisee; props: ConsultationsViewProps }) {
  const currentIndex = ORDER.indexOf(a.current);
  const tabs = ORDER.map((code, i) => {
    const phase = a.phases.find((x) => x.code === code);
    if (phase) {
      const count = phase.code === a.current ? phase.entries.filter((e) => !e.confirmed).length : undefined;
      return { id: code, label: PHASE[code], count: count || undefined, panel: <PhasePanel a={a} phase={phase} props={props} /> };
    }
    // A later phase is locked; a skipped earlier phase (no record) says so.
    return { id: code, label: PHASE[code], panel: <p className="text-sm text-muted-foreground">{i > currentIndex ? A3_TEXT.later(PHASE[code]) : "No record for this phase."}</p> };
  });
  return (
    <section aria-label={`Consultation log of ${a.student}`} className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold text-foreground">{a.student}</h2>
      <Tabs label="Phases" tabs={tabs} defaultTab={a.current} />
    </section>
  );
}

export function ConsultationsView(props: ConsultationsViewProps) {
  const { advisees } = props;
  if (advisees.length === 0) {
    return (
      <div className="flex flex-col gap-8">
        <h1 className="text-2xl font-semibold text-foreground">Consultations</h1>
        <EmptyState title={A3_TEXT.noAdvisees.title} body={A3_TEXT.noAdvisees.body} />
      </div>
    );
  }
  // One advisee: no picker and no overview (A3 states).
  const one = advisees.length === 1 ? advisees[0]! : null;
  const chosen = one ?? advisees.find((a) => a.thesisId === props.selected) ?? null;
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold text-foreground">Consultations</h1>
      {one ? null : <Picker advisees={advisees} selected={chosen?.thesisId ?? null} />}
      {chosen ? (
        <StudentLog a={chosen} props={props} />
      ) : (
        <AdviseeOverview
          empty={A3_TEXT.noAdvisees}
          rows={advisees.map((a) => {
            const cur = a.phases.find((x) => x.code === a.current);
            return {
              thesisId: a.thesisId,
              student: a.student,
              phase: PHASE[a.current],
              toConfirm: cur?.entries.filter((e) => !e.confirmed).length ?? 0,
              lastMeeting: a.lastMeeting,
              nextMeeting: a.nextMeeting,
              tdw03: cur?.tdw03?.state ?? null,
            };
          })}
        />
      )}
    </div>
  );
}
