// The markup of the Student schedule screen (S4, design/screens/S4.md, FR-SCH-02 to 05, FR-SCH-08, FR-DEF-01, BR-09,
// Task R7a.5). `page.tsx` loads the data and passes it here, with the 3 server actions (bound in the page).
// /lab renders this view with mock props and mock actions.
// This file composes patterns and the route's own form parts. It imports nothing from src/server except types.
// Decisions (UX-P-07a, built as recommended): R7a-b A tabs, R7a-e A the log in the Consultations tab, R7a-f A declined.
import { ActionForm } from "@/app/_components/action-form";
import { ConsultationLog } from "@/components/patterns/consultation-log";
import { EmptyState } from "@/components/patterns/empty-state";
import { FormField, control } from "@/components/patterns/form-field";
import { SlotList } from "@/components/patterns/slot-list";
import { StatusPill } from "@/components/patterns/status";
import { Tabs } from "@/components/patterns/tabs";
import { formatPht, formatPhtRange, phtDay } from "@/lib/date";
import { DefenseDateField, type FreeDay } from "./defense-date-field";
import { RequestSlot } from "./request-slot";

type Action = (form: FormData) => Promise<{ ok?: true; error?: string }>;
type Mode = "in_person" | "online";

export type ProposalState = "proposed" | "confirmed" | "returned";
/** A Return of the date keeps the date on the attempt. It waits for the Coordinator only in DATE_PROPOSED. */
export const proposalState = (status: string, scheduledStartAt: Date | null): ProposalState =>
  scheduledStartAt ? "confirmed" : status === "DATE_PROPOSED" ? "proposed" : "returned";
const PROPOSAL = {
  proposed: { tone: "pending", label: "Proposed" },
  confirmed: { tone: "done", label: "Confirmed" },
  returned: { tone: "returned", label: "Returned" },
} as const;

export const S4_TEXT = {
  noBooking: { title: "No consultation booked.", body: "Pick one of your Adviser's open slots." },
  noSlots: { title: "Your Adviser has no open slots yet.", body: "New slots appear here when your Adviser publishes them." },
  noOpenSlots: { title: "No open slots now.", body: "Your Adviser's new slots appear here." },
  noRequests: { title: "No requests yet.", body: "A request appears here after you request a slot." },
  noLog: { title: "The log is empty.", body: "After a consultation, your Adviser adds it. Then you add the topic." },
  noEarliest: "The earliest date is not known yet. Ask the Coordinator.",
  noFreeDay: "No day is free for every member yet. Ask your Adviser and Panel Members to publish more defense availability.",
  hint: {
    nextBooking: "Your next confirmed consultation with your Adviser.",
    openSlots: "Request a slot. Your Adviser confirms or declines it.",
    requests: "Each slot you requested, with its status.",
    log: "Each consultation your Adviser records (TDW 03). Your Adviser signs the printed form.",
    defense: "Choose a highlighted day. Your committee is free on it. The Coordinator confirms the date.",
    defenseClosed: "After Gate 1b you propose a date. The Coordinator confirms it.",
  },
} as const;

export type ScheduleViewProps = {
  /** The Adviser's open consultation slots. */
  slots: { id: string; startsAt: Date; endsAt: Date; mode: Mode; place: string | null }[];
  /** False when the Adviser has published no slot at all (the first-day text). */
  adviserHasSlots: boolean;
  /** The next confirmed consultation (S4 region 2). */
  nextBooking: { startsAt: Date; endsAt: Date; mode: Mode; place: string | null; meetingLink: string | null; agenda: string | null } | null;
  /** The Student's own requests. The meeting link only on the Student's own booking (FR-SCH-03). */
  requests: { id: string; startsAt: Date; endsAt: Date; mode: Mode; place: string | null; meetingLink: string | null; status: "pending" | "confirmed" | "declined"; agenda: string | null }[];
  /** The open threads that a request can link (FR-SCH-04). */
  threads: { id: string; label: string }[];
  /** The TDW 03 entries. The Student adds the topic before the Adviser confirms (FR-SCH-05). */
  log: { id: string; heldAt: Date; place: string; topic: string | null; confirmed: boolean }[];
  defense: {
    /** Why the date cannot be proposed now (SITEMAP §9 words), or null when it can. */
    block: string | null;
    /** The next step before the lock opens, from the tracker. */
    nextStep: string | null;
    /** The earliest date (Gate 1b plus the notice period, BR-09). */
    earliest: Date | null;
    /** The last date that the Student proposed. `confirmed` is the line of a confirmed date. */
    proposed: { date: string; state: ProposalState; confirmed: string | null } | null;
    /** The days when every required member is free, with the common times (FR-SCH-08). */
    freeDays: FreeDay[];
    /** The blank TDW 07 (R4-b A). */
    formHref: string | null;
  };
  /** `requestBookingAction` bound to the slot id in the page. */
  onRequest: (slotId: string, form: FormData) => Promise<{ ok?: true; error?: string }>;
  onTopic: (entryId: string, form: FormData) => Promise<{ ok?: true; error?: string }>;
  onPropose: Action;
};

const MODE = { in_person: "In person", online: "Online" } as const;
const LINK = "text-link underline-offset-4 hover:underline";

// A divider between regions (not above the first one), and one hint line under the title.
function Region({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-4 border-t border-border pt-6 first:border-t-0 first:pt-0">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        {hint ? <p className="max-w-[72ch] text-sm text-muted-foreground">{hint}</p> : null}
      </div>
      {children}
    </section>
  );
}

function NextBooking({ b }: { b: ScheduleViewProps["nextBooking"] }) {
  if (!b) return <EmptyState framed glyph="schedule" title={S4_TEXT.noBooking.title} body={S4_TEXT.noBooking.body} />;
  return (
    <div className="flex max-w-[640px] flex-col gap-1 rounded-card border border-border bg-card p-6 text-sm">
      <p className="font-mono text-[0.85rem] font-medium text-foreground">{formatPhtRange(b.startsAt, b.endsAt)}</p>
      <p className="text-muted-foreground">
        {MODE[b.mode]}
        {b.place ? ` · ${b.place}` : ""}
        {b.meetingLink ? (
          <>
            {" · "}
            <a className={LINK} href={b.meetingLink}>
              Meeting link
            </a>
          </>
        ) : null}
      </p>
      {b.agenda ? <p className="max-w-[65ch] text-foreground">Agenda: {b.agenda}</p> : null}
    </div>
  );
}

export function ScheduleView(props: ScheduleViewProps) {
  const { defense } = props;
  const { earliest } = defense;
  const canChoose = earliest !== null && defense.freeDays.some((d) => d.day >= phtDay(earliest));
  const toConfirm = props.log.filter((e) => !e.confirmed);

  const consultations = (
    <>
      <Region title="Next booking" hint={S4_TEXT.hint.nextBooking}>
        <NextBooking b={props.nextBooking} />
      </Region>
      <Region title="Open slots" hint={S4_TEXT.hint.openSlots}>
        <SlotList
          label="Open slots"
          slots={props.slots.map((s) => ({ ...s, status: "available" as const }))}
          empty={<EmptyState framed glyph="availability" {...(props.adviserHasSlots ? S4_TEXT.noOpenSlots : S4_TEXT.noSlots)} />}
          action={(s) => <RequestSlot action={props.onRequest.bind(null, s.id)} threads={props.threads} when={formatPhtRange(s.startsAt, s.endsAt)} />}
        />
      </Region>
      <Region title="My requests" hint={S4_TEXT.hint.requests}>
        <SlotList label="My requests" slots={props.requests} empty={<EmptyState framed glyph="todo" title={S4_TEXT.noRequests.title} body={S4_TEXT.noRequests.body} />} />
      </Region>
      <Region title="Consultation log" hint={S4_TEXT.hint.log}>
        <ConsultationLog
          caption="Consultation log (TDW 03)"
          rows={props.log.map((e) => ({ id: e.id, heldAt: e.heldAt, place: e.place, topics: e.topic, confirmed: e.confirmed }))}
          empty={<EmptyState glyph="process" title={S4_TEXT.noLog.title} body={S4_TEXT.noLog.body} />}
        />
        {toConfirm.length > 0 ? (
          <div className="flex flex-col gap-4">
            <h3 className="text-base font-semibold text-foreground">Add the topic</h3>
            {toConfirm.map((e) => (
              <ActionForm key={e.id} action={props.onTopic.bind(null, e.id)} submitLabel="Save topic" variant="outline" resetOnSuccess={false} successToast="Topic saved." className="flex max-w-[640px] flex-col gap-2">
                <FormField label={`Topic of ${formatPht(e.heldAt)}`} id={`topic-${e.id}`} reserve={false}>
                  <input name="topic" defaultValue={e.topic ?? ""} className={control.input} />
                </FormField>
              </ActionForm>
            ))}
          </div>
        ) : null}
      </Region>
    </>
  );

  const defenseTab = (
    <>
      {defense.proposed ? (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="text-foreground">
            {defense.proposed.state === "returned" ? "Returned date" : "Proposed date"}: <span className="font-mono font-medium">{defense.proposed.date}</span>
          </span>
          <StatusPill {...PROPOSAL[defense.proposed.state]} />
          {defense.proposed.confirmed ? <span className="basis-full text-foreground">{defense.proposed.confirmed}</span> : null}
        </div>
      ) : null}
      <Region title="Propose your defense date" hint={defense.block === null && canChoose ? S4_TEXT.hint.defense : S4_TEXT.hint.defenseClosed}>
        {defense.block !== null && defense.nextStep ? (
          <p className="max-w-[72ch] text-base text-foreground">Next step: {defense.nextStep}</p>
        ) : null}
        <ActionForm action={props.onPropose} submitLabel="Propose date" blockedReason={defense.block ?? (canChoose ? undefined : earliest ? S4_TEXT.noFreeDay : S4_TEXT.noEarliest)} resetOnSuccess={false}>
          {/* Blocked: the button shows its reason (BR-18), so no calendar shows. */}
          {defense.block === null && canChoose ? <DefenseDateField earliest={earliest!} freeDays={defense.freeDays} /> : null}
        </ActionForm>
        {defense.formHref ? (
          <a className={`${LINK} self-start text-sm`} href={defense.formHref} download>
            Download form TDW 07<span className="sr-only">, Word file</span>
          </a>
        ) : null}
      </Region>
    </>
  );

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="font-serif text-2xl font-semibold text-foreground">Schedule</h1>
        <p className="text-sm text-muted-foreground">All times are Philippine Standard Time (PHT).</p>
      </header>
      <Tabs
        label="Schedule"
        tabs={[
          { id: "consultations", label: "Consultations", panel: consultations },
          { id: "defense", label: "Defense date", panel: defenseTab },
        ]}
      />
    </div>
  );
}
