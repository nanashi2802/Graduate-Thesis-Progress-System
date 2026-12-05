"use client";
// The markup of the Student accounts screen (C2, design/screens/C2.md, FR-ACC-04, FR-ACC-07, FR-ACC-09, BR-17, BR-18,
// UX-016, D-15 A, Task R7d.8). `page.tsx` loads `listStudents` and the active Advisers and passes plain data and the
// create action here. /lab renders this view with mock props. This file composes patterns only. It imports nothing
// from src/server except types (IMPLEMENTATION_PLAN.md §2).
// Regions: the Student list (queue table, filter chips), the Create account form in the 480 px side sheet (R7b-c A).
// "Add a Student" is the one maroon action (G1). Residency is a flag glyph with its reason (BR-17).
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { TITLE_LOCKED } from "@/app/student/dashboard/title-editor";
import { BlockedAction } from "@/components/patterns/blocked-action";
import { EmptyState } from "@/components/patterns/empty-state";
import { FilterChips } from "@/components/patterns/filter-chips";
import { Flag } from "@/components/patterns/flag";
import { FormFeedback, PendingButton, type FormFeedbackState } from "@/components/patterns/form-feedback";
import { FormField, control } from "@/components/patterns/form-field";
import { QueueTable, type QueueColumn } from "@/components/patterns/queue-table";
import { SheetClose, SideSheet } from "@/components/patterns/side-sheet";
import { MilestoneStatusPill, StatusPill } from "@/components/patterns/status";
import { useToast } from "@/components/patterns/toast";
import { Button } from "@/components/patterns/button";
import type { MilestoneCode, MilestoneStatus } from "@/server/domain/milestone";
import type { Residency } from "@/server/domain/residency";
import { STUDENT_FILTERS, STUDENT_FILTER_LABEL, withQuery, type StudentFilter } from "../_lib/student-filters";

export const C2_TEXT = {
  none: { title: "No Students yet.", body: "Create a Student account after the Student is eligible." },
  noMatch: "No Students match this filter.",
  noAdviser: "Add an Adviser account first. Each Student needs one Adviser.",
  created: "Account made. The Student gets the sign-in email.",
  residency: (end: string, daysLeft: number) =>
    daysLeft < 0 ? `Residency ended on ${end}. Information only.` : `Residency ends on ${end}, in ${daysLeft} ${daysLeft === 1 ? "day" : "days"}. Information only.`,
} as const;

export type C2Student = {
  thesisId: string;
  student: string;
  email: string;
  isActive: boolean;
  degreeLevel: "masters" | "doctoral";
  adviser: string;
  /** The working thesis title, empty on an old record. */
  title: string | null;
  titleLocked: boolean;
  /** The current milestone, or null before Milestone 1 exists. */
  milestone: { id: string; code: MilestoneCode; status: MilestoneStatus } | null;
  residency: Residency | null;
};

type FormResult = { ok?: string; error?: string };

export type StudentsViewProps = {
  students: C2Student[];
  advisers: { id: string; fullName: string }[];
  filter: StudentFilter;
  /** The path the chips link to: the live route, or the lab page with its own query. */
  base: string;
  /** `createStudentAction`: the data layer checks the role and the input (NFR-01). */
  onCreate: (prev: FormResult, form: FormData) => Promise<FormResult>;
  /** `correctTitleAction` (issue #83, decision (a)). Without it, a row has no "Edit title". */
  onTitle?: (prev: FormResult, form: FormData) => Promise<FormResult>;
  /** Issue #91: why this Coordinator cannot create accounts (`accountRights`, BR-18). */
  blockedReason?: string;
  /** Lab only: show the side sheet open, for a still shot. */
  sheetOpen?: boolean;
};

const LEVEL = { masters: "Master's", doctoral: "Doctoral" } as const;
const MILESTONE: Record<MilestoneCode, string> = { proposal: "Proposal", pre_final: "Pre-Final", final: "Final" };

const flagged = (s: C2Student) => s.residency?.warning ?? false;
const keep = (s: C2Student, f: StudentFilter) => (f === "all" ? true : f === "flagged" ? flagged(s) : s.milestone?.code === f);

type CreateStudentProps = Pick<StudentsViewProps, "advisers" | "onCreate" | "blockedReason"> & { defaultOpen: boolean };

/** "Add a Student" and the Create account side sheet. Blocked with its reason: no account rights, or no Adviser (BR-18). */
function CreateStudent({ advisers, onCreate, blockedReason, defaultOpen }: CreateStudentProps) {
  const id = useId();
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(defaultOpen);
  const [pending, start] = useTransition();
  const [state, setState] = useState<FormFeedbackState>({ status: "idle" });
  const formId = `${id}-form`;
  const reason = blockedReason ?? (advisers.length === 0 ? C2_TEXT.noAdviser : undefined);
  if (reason) return <BlockedAction reason={reason} wrapperClassName="sm:items-end">Add a Student</BlockedAction>;
  return (
    <SideSheet
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setState({ status: "idle" });
      }}
      width="480"
      title="Create a Student account"
      trigger={<Button type="button">Add a Student</Button>}
      footer={
        <>
          <PendingButton pending={pending} label="Create account" pendingLabel="Creating…" form={formId} />
          <SheetClose render={<Button type="button" variant="ghost" />}>Cancel</SheetClose>
        </>
      }
    >
      <form
        id={formId}
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          start(async () => {
            setState({ status: "pending" });
            const res = await onCreate({}, data);
            if (res.error) {
              setState({ status: "error", message: res.error });
              return;
            }
            setState({ status: "idle" });
            setOpen(false);
            toast.show({ label: res.ok ?? C2_TEXT.created, tone: "done" });
            router.refresh();
          });
        }}
      >
        <p className="text-sm text-muted-foreground">Create the account only after the Student is eligible. The system opens the Thesis Instance and Milestone 1.</p>
        <FormField label="Full name" id={`${id}-name`} reserve={false}>
          <input name="fullName" required autoComplete="off" className={control.input} />
        </FormField>
        <FormField label="Email address" id={`${id}-email`} hint="The sign-in email goes to this address.">
          <input name="email" type="email" required autoComplete="off" className={control.input} />
        </FormField>
        <FormField label="Working thesis title" id={`${id}-title`} hint="The Student can edit it, and you can correct it, until Gate 1b (FR-ACC-09).">
          <input name="title" required maxLength={300} className={control.input} />
        </FormField>
        <FormField label="Adviser" id={`${id}-adviser`} hint="One Adviser for each Student (FR-ACC-07).">
          <select name="adviserUserId" required defaultValue="" className={control.select}>
            <option value="" disabled>
              Choose an Adviser
            </option>
            {advisers.map((a) => (
              <option key={a.id} value={a.id}>
                {a.fullName}
              </option>
            ))}
          </select>
        </FormField>
        <fieldset className="flex flex-col gap-4 border-t border-border pt-4">
          <legend className="pt-4 text-sm font-semibold text-foreground">Eligibility data</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Degree level" id={`${id}-level`} reserve={false}>
              <select name="degreeLevel" defaultValue="masters" className={control.select}>
                <option value="masters">Master&apos;s</option>
                <option value="doctoral">Doctoral</option>
              </select>
            </FormField>
            <FormField label="Writing 1 enrollment" id={`${id}-w1`} reserve={false}>
              <select name="writing1Course" defaultValue="RSH_641" className={control.select}>
                <option value="RSH_641">RSH 641</option>
                <option value="RSH_741">RSH 741</option>
              </select>
            </FormField>
            <FormField label="Program start term" id={`${id}-term`} hint="For example 2025-1.">
              <input name="programStartTerm" required className={control.input} />
            </FormField>
            <FormField label="Comprehensive exam date" id={`${id}-exam`} hint="Leave it empty if not taken.">
              <input name="comprehensiveExamDate" type="date" className={control.input} />
            </FormField>
          </div>
        </fieldset>
        <FormFeedback state={state} id={id} lines={3} />
      </form>
    </SideSheet>
  );
}

/** The title input of the sheet. Read-only with the reason while the manuscript is locked (BR-07, BR-18). */
export function TitleField({ id, defaultValue, locked }: { id: string; defaultValue: string; locked: boolean }) {
  return (
    <FormField label="Working thesis title" id={id} hint={locked ? TITLE_LOCKED : "The audit log keeps the old title."} lines={2}>
      <input name="title" required maxLength={300} defaultValue={defaultValue} readOnly={locked} className={control.input} />
    </FormField>
  );
}

/** "Edit title" on one row, with its side sheet (FR-ACC-09, issue #83). */
function EditTitle({ s, onTitle }: { s: C2Student; onTitle: NonNullable<StudentsViewProps["onTitle"]> }) {
  const id = useId();
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [state, setState] = useState<FormFeedbackState>({ status: "idle" });
  const formId = `${id}-form`;
  return (
    <SideSheet
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setState({ status: "idle" });
      }}
      width="480"
      title={`Thesis title of ${s.student}`}
      trigger={
        <Button type="button" variant="link" size="xs" className="ml-auto shrink-0" aria-label={`Edit the thesis title of ${s.student}`}>
          Edit title
        </Button>
      }
      footer={
        <>
          {s.titleLocked ? null : <PendingButton pending={pending} label="Save title" pendingLabel="Saving…" form={formId} />}
          <SheetClose render={<Button type="button" variant="ghost" />}>{s.titleLocked ? "Close" : "Cancel"}</SheetClose>
        </>
      }
    >
      <form
        id={formId}
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (s.titleLocked) return;
          const data = new FormData(e.currentTarget);
          start(async () => {
            setState({ status: "pending" });
            const res = await onTitle({}, data);
            if (res.error) {
              setState({ status: "error", message: res.error });
              return;
            }
            setState({ status: "idle" });
            setOpen(false);
            toast.show({ label: res.ok ?? "Title saved.", tone: "done" });
            router.refresh();
          });
        }}
      >
        <input type="hidden" name="thesisId" value={s.thesisId} />
        <TitleField id={`${id}-title`} defaultValue={s.title ?? ""} locked={s.titleLocked} />
        <FormFeedback state={state} id={id} lines={2} />
      </form>
    </SideSheet>
  );
}

export function StudentsView({ students, advisers, filter, base, onCreate, onTitle, blockedReason, sheetOpen = false }: StudentsViewProps) {
  const rows = students.filter((s) => keep(s, filter));
  const columns: QueueColumn<C2Student>[] = [
    {
      key: "student",
      label: "Student",
      width: "260px",
      text: (s) => s.student,
      render: (s) => (
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate font-medium" title={s.student}>{s.student}</span>
          {s.isActive ? null : <StatusPill tone="locked" label="Deactivated" className="shrink-0" />}
          {s.residency?.warning ? <Flag compact>{C2_TEXT.residency(s.residency.endDate, s.residency.daysLeft)}</Flag> : null}
          {onTitle ? <EditTitle s={s} onTitle={onTitle} /> : null}
        </span>
      ),
    },
    { key: "level", label: "Degree level", width: "120px", hideBelowLaptop: true, text: (s) => LEVEL[s.degreeLevel] },
    { key: "adviser", label: "Adviser", long: true, text: (s) => s.adviser },
    { key: "milestone", label: "Milestone", width: "110px", text: (s) => (s.milestone ? MILESTONE[s.milestone.code] : "None") },
    {
      key: "status",
      label: "Status",
      /** The widest pill, "Endorsed, manuscript locked", is 240 px; plus 2 × 16 px cell padding. */
      width: "272px",
      render: (s) => (s.milestone ? <MilestoneStatusPill status={s.milestone.status} milestone={s.milestone.code} /> : <span className="text-muted-foreground">None</span>),
    },
  ];
  const create = <CreateStudent advisers={advisers} onCreate={onCreate} blockedReason={blockedReason} defaultOpen={sheetOpen} />;
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-foreground">Students</h1>
        {students.length > 0 ? create : null}
      </div>
      {students.length === 0 ? (
        <div className="rounded-card border border-border bg-card px-(--cell-pad-x)">
          <EmptyState title={C2_TEXT.none.title} body={C2_TEXT.none.body} action={create} />
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <FilterChips
            label="Filter the Students"
            chips={STUDENT_FILTERS.map((f) => ({ label: STUDENT_FILTER_LABEL[f], href: withQuery(base, "s", f), current: f === filter, count: students.filter((s) => keep(s, f)).length }))}
          />
          <QueueTable
            caption="Students"
            columns={columns}
            rows={rows}
            rowKey={(s) => s.thesisId}
            density="compact"
            action={(s) => (s.milestone ? { label: "Open", href: `/coordinator/submission/${s.milestone.id}` } : null)}
            actionLabel="Open"
            empty={<EmptyState title={C2_TEXT.noMatch} />}
          />
        </div>
      )}
    </div>
  );
}
