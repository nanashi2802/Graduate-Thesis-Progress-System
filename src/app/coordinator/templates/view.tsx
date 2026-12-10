"use client";
// The markup of the templates screen (C8, design/screens/C8.md, FR-TPL-01, FR-TPL-03 to FR-TPL-05, FR-TRK-06, BR-17,
// BR-18, R7d-c, Task R7d.18). `page.tsx` loads the data and passes it here with the 2 server actions. /lab renders this
// view with mock props. This file composes patterns. From src/server it imports only the file type list (FORM_TYPES).
// Tabs: Templates (queue table and the template side sheet), Rubrics (the lines of TDW 08 and TDW 13; owner, 5 Dec 2026)
// Parameters (the advisee limit) and Blank forms (issue #139: the Coordinator uploads new TDW files). Emails has no data
// yet (R7d-c A). The side sheet edits sizes, copies
// and day counts; the deliverables and signers show read only. Each part says in one line what it is for (G2-3 A).
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { BlockedAction } from "@/components/patterns/blocked-action";
import { EmptyState } from "@/components/patterns/empty-state";
import { FormFeedback, PendingButton } from "@/components/patterns/form-feedback";
import { control, FormField } from "@/components/patterns/form-field";
import { QueueTable, type QueueColumn } from "@/components/patterns/queue-table";
import { SheetClose, SideSheet } from "@/components/patterns/side-sheet";
import { RULED_HEADING } from "@/components/patterns/task-list";
import { Tabs } from "@/components/patterns/tabs";
import { useToast } from "@/components/patterns/toast";
import { Button } from "@/components/patterns/button";
import { FORM_TYPES } from "@/server/files/rules";
import { SheetUpload, type ConfirmScan, type RequestScan } from "../defense/[defenseId]/sheet-upload";
import { useSubmit, type Action } from "../_lib/use-submit";
import { rubricLinesProblem, type RubricLine, type TemplateRow, type TemplateValues } from "./rows";

export const C8_TEXT = {
  none: { title: "No template.", body: "Run the database migrations to add the 3 default templates." },
  noTargets: "No open milestone of this type.",
  limitHint: "An Adviser with more active Students gets a flag. A flag never blocks an action.",
  versionNote: "A save makes a new version. Open milestones keep the version they started with.",
  templates: "Each template holds the rules of one milestone: its papers, day counts, sizes and target dates.",
  items: "The system builds each Student's checklist from this list. You cannot change it here.",
  values: "The system uses these numbers to count seats and copies, and to check the defense date.",
  targets: "Reminders and flags use these dates. A date blocks nothing.",
  rubrics: "The rubric builds the on-screen grading sheet. The system adds the total and shows no grade equivalent.",
  parameters: "A parameter applies to all milestones.",
  noRubric: "TDW 10 has comment boxes only. It has no rubric.",
  forms: "Students download these blank forms. A new upload replaces the download at once and tells each Student. Earlier files stay in the record.",
} as const;

/** One row of the Blank forms tab (issue #139). */
export type BlankFormViewRow = { code: string; name: string; file: string; updated: string; uploaded: boolean };
export type BlankFormsProps = { rows: BlankFormViewRow[]; onRequest: RequestScan; onConfirm: ConfirmScan };

const WORD_TYPES = [".doc", ".docx", ...FORM_TYPES].join(",");

function BlankForms({ rows, onRequest, onConfirm }: BlankFormsProps) {
  const router = useRouter();
  const columns: QueueColumn<BlankFormViewRow>[] = [
    { key: "form", label: "Form", width: "120px", text: (r) => r.name, render: (r) => <span className="font-medium">{r.name}</span> },
    { key: "file", label: "Current file", width: "200px", text: (r) => r.file },
    { key: "updated", label: "Updated", wrap: true, text: (r) => r.updated },
    {
      key: "upload",
      label: "New version",
      width: "220px",
      render: (r) => (
        <SheetUpload
          entryId={r.code}
          name={r.name}
          replace={r.uploaded}
          onRequest={onRequest}
          onConfirm={onConfirm}
          onUploaded={() => router.refresh()}
          accept={WORD_TYPES}
          labels={["Upload new version", "Upload new version", "Form saved. Students can download it now."]}
          overlay
        />
      ),
    },
  ];
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{C8_TEXT.forms}</p>
      <QueueTable caption="Blank TDW forms" columns={columns} rows={rows} rowKey={(r) => r.code} density="compact" empty={null} />
    </div>
  );
}

const RUBRIC_FORM: Record<TemplateRow["code"], string> = { proposal: "TDW 08", pre_final: "TDW 10", final: "TDW 13" };

export type TemplatesViewProps = {
  templates: TemplateRow[];
  onSave: Action;
  onTarget: Action;
  /** Lab only: open a sheet or a tab for a still shot. */
  sheet?: TemplateRow["code"];
  tab?: "templates" | "rubrics" | "parameters" | "forms";
  /** Issue #139: the Blank forms tab. Without it, the tab does not show. */
  forms?: BlankFormsProps;
};

const FIELDS: { name: keyof TemplateValues; label: (t: TemplateRow) => string; min: number; required: boolean; hint?: string }[] = [
  { name: "panelSizeMasters", label: (t) => `${sizeLabel(t)} (Master’s)`, min: 1, required: true },
  { name: "panelSizeDoctoral", label: (t) => `${sizeLabel(t)} (Doctoral)`, min: 1, required: true },
  { name: "printedCopiesMasters", label: () => "Printed copies (Master’s)", min: 1, required: true },
  { name: "printedCopiesDoctoral", label: () => "Printed copies (Doctoral)", min: 1, required: true },
  { name: "minNoticeDays", label: () => "Minimum notice after Gate 1b (days)", min: 0, required: true, hint: "At least 7 days." },
  { name: "printedCopiesDueDays", label: () => "Printed copies due before the defense (days)", min: 0, required: true },
  { name: "reviewerWaitDays", label: () => "Reviewer wait threshold (days)", min: 0, required: false, hint: "No flag uses this value yet. Empty means no threshold." },
];
const sizeLabel = (t: TemplateRow) => (t.code === "final" ? "Members besides the Panel Chair" : "Members besides the Adviser");
const text = (v: number | null) => (v === null ? "" : String(v));

/** The saved rubric lines, for a form that does not edit them. */
function CarryRubric({ lines }: { lines: readonly RubricLine[] }) {
  return (
    <>
      <input type="hidden" name="rubricLines" value="1" />
      {lines.map((r) => (
        <span key={r.code} hidden>
          <input type="hidden" name="rubricCode" value={r.code} />
          <input type="hidden" name="rubricLabel" value={r.label} />
          <input type="hidden" name="rubricWeight" value={r.weightPct} />
        </span>
      ))}
    </>
  );
}

/** The values the action reads and this form does not edit. */
function Carry({ t, skip }: { t: TemplateRow; skip: readonly string[] }) {
  const fields: [string, string][] = [["code", t.code], ...Object.entries(t.values).map(([k, v]): [string, string] => [k, text(v)])];
  return (
    <>
      {fields
        .filter(([name]) => !skip.includes(name))
        .map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
    </>
  );
}

function Target({ target, onTarget }: { target: TemplateRow["targets"][number]; onTarget: Action }) {
  const id = useId();
  const toast = useToast();
  const { pending, state, submit } = useSubmit((m) => toast.show({ label: m, tone: "done" }));
  const [date, setDate] = useState(target.date ?? "");
  return (
    <form
      className="flex flex-col gap-1"
      onSubmit={(e) => {
        e.preventDefault();
        submit(onTarget, new FormData(e.currentTarget));
      }}
    >
      <input type="hidden" name="milestoneId" value={target.milestoneId} />
      <label className="text-sm font-medium text-foreground" htmlFor={id}>
        {target.student}
      </label>
      <div className="flex flex-wrap gap-2">
        <input id={id} type="date" name="targetDate" value={date} onChange={(e) => setDate(e.target.value)} className={`${control.input} w-auto`} />
        {date === (target.date ?? "") ? null : <PendingButton pending={pending} label="Save date" pendingLabel="Saving…" variant="outline" />}
      </div>
      <div className={state.status === "idle" ? "sr-only" : undefined}>
        <FormFeedback state={state} id={`${id}-feedback`} lines={2} />
      </div>
    </form>
  );
}

function TemplateForm({ t, formId, onSubmit, children }: { t: TemplateRow; formId: string; onSubmit: (data: FormData) => void; children: React.ReactNode }) {
  return (
    <form
      id={formId}
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(new FormData(e.currentTarget));
      }}
    >
      <p className="text-sm text-muted-foreground">{C8_TEXT.values}</p>
      <p className="text-sm text-muted-foreground">{C8_TEXT.versionNote}</p>
      <input type="hidden" name="code" value={t.code} />
      <input type="hidden" name="adviseeLimit" value={text(t.values.adviseeLimit)} />
      <CarryRubric lines={t.rubric} />
      {FIELDS.map((f) => (
        <FormField key={f.name} label={f.label(t)} id={`${formId}-${f.name}`} hint={f.hint} reserve={false}>
          <input name={f.name} type="number" min={f.min} required={f.required} defaultValue={text(t.values[f.name])} className={control.input} />
        </FormField>
      ))}
      <FormField label="Change note" id={`${formId}-note`} hint="Saved with the new version." reserve={false}>
        <input name="changeNote" required className={control.input} />
      </FormField>
      {children}
    </form>
  );
}

function TemplateSheet({ t, open, onClose, onSave, onTarget }: { t: TemplateRow | null; open: boolean; onClose: () => void; onSave: Action; onTarget: Action }) {
  const id = useId();
  const toast = useToast();
  const { pending, state, setState, submit } = useSubmit((m) => {
    onClose();
    toast.show({ label: m, tone: "done" });
  });
  const key = t ? `${t.code}-${t.versionNo}` : "";
  return (
    <SideSheet
      open={open && !!t}
      onOpenChange={(o) => {
        if (o) return;
        setState({ status: "idle" });
        onClose();
      }}
      title={t ? `${t.name} · version ${t.versionNo}` : "Template"}
      footer={
        <div className="flex w-full flex-wrap items-start gap-3">
          <PendingButton pending={pending} label="Save new version" pendingLabel="Saving…" form={`${id}-form`} />
          <SheetClose render={<Button type="button" variant="ghost" />}>Cancel</SheetClose>
        </div>
      }
    >
      {t ? (
        <div key={key} className="flex flex-col gap-6">
          <section aria-label="Deliverables" className="flex flex-col gap-1">
            <h3 className="text-sm font-semibold text-foreground">Required forms and deliverables</h3>
            <p className="text-sm text-muted-foreground">{C8_TEXT.items}</p>
            <ul className="divide-y divide-border text-sm">
              {t.items.map((i) => (
                <li key={i.id} className="py-2">
                  {/* Only a TDW number adds to the name: "Official Receipt" needs no second copy of itself. */}
                  <p className="text-foreground">{i.form.startsWith("TDW ") ? `${i.form} · ${i.label}` : i.label}</p>
                  {/* The stored signer value is a phrase ("Adviser signs each row"), so it takes a label, not "Signed by". */}
                  <p className="text-muted-foreground">{`Signers: ${i.signers ?? "none"}`}</p>
                  <p className="text-muted-foreground">{`Uploaded by ${i.uploader}${i.forDate ? " · needed for the defense date" : ""}`}</p>
                </li>
              ))}
            </ul>
          </section>
          <section aria-label="Values" className="border-t border-border pt-4">
            <TemplateForm t={t} formId={`${id}-form`} onSubmit={(data) => submit(onSave, data)}>
              <FormFeedback state={state} id={id} lines={2} />
            </TemplateForm>
          </section>
          <section aria-label="Target dates" className="flex flex-col gap-3 border-t border-border pt-4">
            <h3 className="text-sm font-semibold text-foreground">Target dates</h3>
            <p className="text-sm text-muted-foreground">{C8_TEXT.targets}</p>
            {t.targets.length === 0 ? <p className="text-sm text-muted-foreground">{C8_TEXT.noTargets}</p> : t.targets.map((target) => <Target key={target.milestoneId} target={target} onTarget={onTarget} />)}
          </section>
        </div>
      ) : null}
    </SideSheet>
  );
}

// One grid for the header and each line. Below 640 px the weight and "Remove" take a second row, in the same order.
const LINE = "grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-2 sm:grid-cols-[4.5rem_minmax(0,1fr)_6rem_6rem]";
type Draft = { key: number; code: string; label: string; weight: string };

/** The grading lines of one form (FR-TPL-01). A save makes a new version of the template (FR-TPL-04). */
function RubricForm({ t, onSave }: { t: TemplateRow; onSave: Action }) {
  const id = useId();
  const toast = useToast();
  const { pending, state, submit } = useSubmit((m) => toast.show({ label: m, tone: "done" }));
  const [lines, setLines] = useState<Draft[]>(() => t.rubric.map((r, key) => ({ key, code: r.code, label: r.label, weight: String(r.weightPct) })));
  const next = useRef(t.rubric.length);
  const add = useRef<HTMLButtonElement>(null);
  const typed = lines.map((l) => ({ code: l.code, label: l.label, weightPct: Number(l.weight) }));
  const problem = rubricLinesProblem(typed);
  const total = typed.reduce((sum, l) => sum + (l.weightPct || 0), 0);
  const set = (key: number, patch: Partial<Draft>) => setLines((all) => all.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  return (
    <section aria-label={`${t.name} rubric`} className="flex flex-col gap-3">
      <h2 className={RULED_HEADING}>{`${t.name} · ${RUBRIC_FORM[t.code]} · version ${t.versionNo}`}</h2>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          // Enter in a field must not pass the blocked button.
          if (!problem) submit(onSave, new FormData(e.currentTarget));
        }}
      >
        <Carry t={t} skip={[]} />
        <input type="hidden" name="rubricLines" value="1" />
        <div aria-hidden="true" className={`${LINE} text-[0.8rem] font-medium text-muted-foreground`}>
          <span>Code</span>
          <span>Name</span>
          <span>Weight (%)</span>
        </div>
        <ul className="divide-y divide-border border-b border-border">
          {lines.map((l, i) => (
            <li key={l.key} className={`${LINE} py-2`}>
              <input name="rubricCode" aria-label={`Code of line ${i + 1}`} value={l.code} autoFocus={l.key >= t.rubric.length} onChange={(e) => set(l.key, { code: e.target.value })} className={control.input} />
              <input name="rubricLabel" aria-label={`Name of line ${i + 1}`} value={l.label} onChange={(e) => set(l.key, { label: e.target.value })} className={control.input} />
              <input name="rubricWeight" type="number" min={1} max={100} aria-label={`Weight of line ${i + 1} (%)`} value={l.weight} onChange={(e) => set(l.key, { weight: e.target.value })} className={control.input} />
              <Button
                type="button"
                variant="ghost"
                className="w-fit justify-self-start"
                onClick={() => {
                  setLines((all) => all.filter((x) => x.key !== l.key));
                  // The button goes away with its line: the focus must not go to the page.
                  add.current?.focus();
                }}
              >
                Remove<span className="sr-only">{` line ${i + 1}`}</span>
              </Button>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button ref={add} type="button" variant="outline" className="w-fit" onClick={() => setLines((all) => [...all, { key: next.current++, code: "", label: "", weight: "" }])}>
            Add a line
          </Button>
          <p className="text-sm font-medium text-foreground">{`Total ${total}%`}</p>
        </div>
        <FormField label="Change note" id={`${id}-note`} hint="Saved with the new version." reserve={false}>
          <input name="changeNote" required className={control.input} />
        </FormField>
        <FormFeedback state={state} id={id} lines={2} />
        {problem ? (
          <BlockedAction reason={problem} wrapperClassName="w-fit">
            Save new version
          </BlockedAction>
        ) : (
          <PendingButton pending={pending} label="Save new version" pendingLabel="Saving…" className="w-fit" />
        )}
      </form>
    </section>
  );
}

function Rubrics({ templates, onSave }: { templates: readonly TemplateRow[]; onSave: Action }) {
  if (templates.length === 0) return <EmptyState title={C8_TEXT.none.title} body={C8_TEXT.none.body} />;
  return (
    <div className="flex max-w-[720px] flex-col gap-8">
      <p className="text-sm text-muted-foreground">{`${C8_TEXT.rubrics} ${C8_TEXT.versionNote}`}</p>
      {templates.map((t) =>
        t.code === "pre_final" ? (
          <p key={t.code} className="text-sm text-muted-foreground">{`${t.name} · ${C8_TEXT.noRubric}`}</p>
        ) : (
          // A new version resets the lines to the saved ones.
          <RubricForm key={`${t.code}-${t.versionNo}`} t={t} onSave={onSave} />
        ),
      )}
    </div>
  );
}

/** The advisee limit is one value for all Advisers. It lives in the Proposal template (FR-TRK-06). */
function Parameters({ t, onSave }: { t: TemplateRow | undefined; onSave: Action }) {
  const id = useId();
  const toast = useToast();
  const { pending, state, submit } = useSubmit((m) => toast.show({ label: m, tone: "done" }));
  const [on, setOn] = useState(t?.values.adviseeLimit != null);
  const [limit, setLimit] = useState(text(t?.values.adviseeLimit ?? null));
  if (!t) return <EmptyState title={C8_TEXT.none.title} body={C8_TEXT.none.body} />;
  return (
    <form
      className="flex max-w-[480px] flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        submit(onSave, new FormData(e.currentTarget));
      }}
    >
      <p className="text-sm text-muted-foreground">{C8_TEXT.parameters}</p>
      <Carry t={t} skip={["adviseeLimit"]} />
      <CarryRubric lines={t.rubric} />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold text-foreground">Advisee limit</legend>
        <p className="text-sm text-muted-foreground">{C8_TEXT.limitHint}</p>
        <label className="flex min-h-11 items-center gap-2 text-sm lg:min-h-0">
          <input type="radio" name="limitMode" value="off" checked={!on} onChange={() => setOn(false)} className="size-4" />
          Off
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm lg:min-h-0">
          <input type="radio" name="limitMode" value="on" checked={on} onChange={() => setOn(true)} className="size-4" />
          Number
        </label>
        <input type="number" min={1} required={on} disabled={!on} aria-label="Advisee limit number" value={limit} onChange={(e) => setLimit(e.target.value)} className={`${control.input} max-w-32`} />
        {/* Empty is Off. */}
        <input type="hidden" name="adviseeLimit" value={on ? limit : ""} />
      </fieldset>
      <FormField label="Change note" id={`${id}-note`} hint="Saved with the new version." reserve={false}>
        <input name="changeNote" required className={control.input} />
      </FormField>
      <FormFeedback state={state} id={id} lines={2} />
      <PendingButton pending={pending} label="Save parameters" pendingLabel="Saving…" className="w-fit" />
    </form>
  );
}

export function TemplatesView({ templates, onSave, onTarget, sheet, tab, forms }: TemplatesViewProps) {
  // `editing` keeps the last template while the sheet slides out; `open` drives the sheet.
  const [editing, setEditing] = useState<string | null>(sheet ?? null);
  const [open, setOpen] = useState(sheet !== undefined);
  const columns: QueueColumn<TemplateRow>[] = [
    { key: "name", label: "Template", wrap: true, text: (t) => t.name, render: (t) => <span className="font-medium">{t.name}</span> },
    { key: "version", label: "Version", width: "140px", text: (t) => `Version ${t.versionNo}` },
    { key: "use", label: "In use by", width: "200px", text: (t) => `${t.open} open ${t.open === 1 ? "milestone" : "milestones"}` },
  ];
  const proposal = templates.find((t) => t.code === "proposal");
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold text-foreground">Templates</h1>
      <Tabs
        label="Templates, rubrics and parameters"
        defaultTab={tab}
        tabs={[
          {
            id: "templates",
            label: "Templates",
            panel: (
              <div className="flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">{C8_TEXT.templates}</p>
              <QueueTable
                caption="Milestone templates"
                columns={columns}
                rows={templates}
                rowKey={(t) => t.code}
                density="compact"
                action={(t) => ({
                  label: "Edit",
                  onClick: () => {
                    setEditing(t.code);
                    setOpen(true);
                  },
                })}
                actionLabel="Edit"
                empty={<EmptyState title={C8_TEXT.none.title} body={C8_TEXT.none.body} />}
              />
              </div>
            ),
          },
          { id: "rubrics", label: "Rubrics", panel: <Rubrics templates={templates} onSave={onSave} /> },
          // A new Proposal version resets the form to the saved value.
          { id: "parameters", label: "Parameters", panel: <Parameters key={proposal?.versionNo} t={proposal} onSave={onSave} /> },
          ...(forms ? [{ id: "forms", label: "Blank forms", panel: <BlankForms {...forms} /> }] : []),
        ]}
      />
      <TemplateSheet t={templates.find((t) => t.code === editing) ?? null} open={open} onClose={() => setOpen(false)} onSave={onSave} onTarget={onTarget} />
    </div>
  );
}
