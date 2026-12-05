"use client";
// The markup of the templates screen (C8, design/screens/C8.md, FR-TPL-01, FR-TPL-03 to FR-TPL-05, FR-TRK-06, BR-17,
// BR-18, R7d-c, Task R7d.18). `page.tsx` loads the data and passes it here with the 2 server actions. /lab renders this
// view with mock props. This file composes patterns only and imports nothing from src/server.
// Tabs: Templates (queue table and the template side sheet) and Parameters (the advisee limit). Forms and Emails have no
// data yet (R7d-c A). The side sheet edits what the action takes: sizes, copies, day counts and rubric weights; the
// deliverables and signers show read only.
import { useId, useState } from "react";
import { BlockedAction } from "@/components/patterns/blocked-action";
import { EmptyState } from "@/components/patterns/empty-state";
import { FormFeedback, PendingButton } from "@/components/patterns/form-feedback";
import { control, FormField } from "@/components/patterns/form-field";
import { QueueTable, type QueueColumn } from "@/components/patterns/queue-table";
import { SheetClose, SideSheet } from "@/components/patterns/side-sheet";
import { Tabs } from "@/components/patterns/tabs";
import { useToast } from "@/components/patterns/toast";
import { Button } from "@/components/ui/button";
import { useSubmit, type Action } from "../_lib/use-submit";
import { weightsProblem, type TemplateRow, type TemplateValues } from "./rows";

export const C8_TEXT = {
  none: { title: "No template.", body: "Run the database migrations to add the 3 default templates." },
  noTargets: "No open milestone of this type.",
  limitHint: "An Adviser with more active Students gets a flag. A flag never blocks an action.",
  versionNote: "A save makes a new version. Open milestones keep the version they started with.",
} as const;

export type TemplatesViewProps = {
  templates: TemplateRow[];
  onSave: Action;
  onTarget: Action;
  /** Lab only: open a sheet or a tab for a still shot. */
  sheet?: TemplateRow["code"];
  tab?: "templates" | "parameters";
};

const FIELDS: { name: keyof TemplateValues; label: (t: TemplateRow) => string; min: number; required: boolean; hint?: string }[] = [
  { name: "panelSizeMasters", label: (t) => `${sizeLabel(t)} (Master’s)`, min: 1, required: true },
  { name: "panelSizeDoctoral", label: (t) => `${sizeLabel(t)} (Doctoral)`, min: 1, required: true },
  { name: "printedCopiesMasters", label: () => "Printed copies (Master’s)", min: 1, required: true },
  { name: "printedCopiesDoctoral", label: () => "Printed copies (Doctoral)", min: 1, required: true },
  { name: "minNoticeDays", label: () => "Minimum notice after Gate 1b (days)", min: 0, required: true, hint: "At least 7 days." },
  { name: "printedCopiesDueDays", label: () => "Printed copies due before the defense (days)", min: 0, required: true },
  { name: "reviewerWaitDays", label: () => "Reviewer wait threshold (days)", min: 0, required: false, hint: "Empty means no threshold." },
];
const sizeLabel = (t: TemplateRow) => (t.code === "final" ? "Members besides the Panel Chair" : "Members besides the Adviser");
const text = (v: number | null) => (v === null ? "" : String(v));

/** The values the action reads and this form does not edit. */
function Carry({ t, skip }: { t: TemplateRow; skip: readonly string[] }) {
  const fields: [string, string][] = [
    ["code", t.code],
    ...Object.entries(t.values).map(([k, v]): [string, string] => [k, text(v)]),
    ...t.rubric.map((r): [string, string] => [`weight-${r.code}`, String(r.weightPct)]),
  ];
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

function TemplateForm({ t, formId, weights, setWeight, onSubmit, children }: { t: TemplateRow; formId: string; weights: Record<string, string>; setWeight: (code: string, v: string) => void; onSubmit: (data: FormData) => void; children: React.ReactNode }) {
  const total = t.rubric.reduce((sum, r) => sum + Number(weights[r.code] || 0), 0);
  return (
    <form
      id={formId}
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        // Enter in a field must not pass the blocked button.
        if (!weightsProblem(t.rubric.map((r) => Number(weights[r.code] || 0)))) onSubmit(new FormData(e.currentTarget));
      }}
    >
      <p className="text-sm text-muted-foreground">{C8_TEXT.versionNote}</p>
      <input type="hidden" name="code" value={t.code} />
      <input type="hidden" name="adviseeLimit" value={text(t.values.adviseeLimit)} />
      {FIELDS.map((f) => (
        <FormField key={f.name} label={f.label(t)} id={`${formId}-${f.name}`} hint={f.hint} reserve={false}>
          <input name={f.name} type="number" min={f.min} required={f.required} defaultValue={text(t.values[f.name])} className={control.input} />
        </FormField>
      ))}
      {t.rubric.length > 0 ? (
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 text-sm font-semibold text-foreground">Rubric weights (%) · total {total}</legend>
          {t.rubric.map((r) => (
            <FormField key={r.code} label={`${r.code} ${r.label}`} id={`${formId}-w-${r.code}`} reserve={false}>
              <input name={`weight-${r.code}`} type="number" min={1} max={100} required value={weights[r.code] ?? ""} onChange={(e) => setWeight(r.code, e.target.value)} className={control.input} />
            </FormField>
          ))}
        </fieldset>
      ) : null}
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
  // The typed weights, for one version of one template.
  const key = t ? `${t.code}-${t.versionNo}` : "";
  const [typed, setTyped] = useState<{ key: string; values: Record<string, string> }>({ key: "", values: {} });
  const saved = Object.fromEntries((t?.rubric ?? []).map((r) => [r.code, String(r.weightPct)]));
  const weights = typed.key === key ? { ...saved, ...typed.values } : saved;
  const problem = t ? weightsProblem(t.rubric.map((r) => Number(weights[r.code] || 0))) : null;
  return (
    <SideSheet
      open={open && !!t}
      onOpenChange={(o) => {
        if (o) return;
        setState({ status: "idle" });
        setTyped({ key: "", values: {} });
        onClose();
      }}
      title={t ? `${t.name} · version ${t.versionNo}` : "Template"}
      footer={
        <div className="flex w-full flex-wrap items-start gap-3">
          {problem ? <BlockedAction reason={problem}>Save new version</BlockedAction> : <PendingButton pending={pending} label="Save new version" pendingLabel="Saving…" form={`${id}-form`} />}
          <SheetClose render={<Button type="button" variant="ghost" />}>Cancel</SheetClose>
        </div>
      }
    >
      {t ? (
        <div key={key} className="flex flex-col gap-6">
          <section aria-label="Deliverables" className="flex flex-col gap-1">
            <h3 className="text-sm font-semibold text-foreground">Required forms and deliverables</h3>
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
            <TemplateForm
              t={t}
              formId={`${id}-form`}
              weights={weights}
              setWeight={(code, v) => setTyped((prev) => ({ key, values: { ...(prev.key === key ? prev.values : {}), [code]: v } }))}
              onSubmit={(data) => submit(onSave, data)}
            >
              <FormFeedback state={state} id={id} lines={2} />
            </TemplateForm>
          </section>
          <section aria-label="Target dates" className="flex flex-col gap-3 border-t border-border pt-4">
            <h3 className="text-sm font-semibold text-foreground">Target dates</h3>
            {t.targets.length === 0 ? <p className="text-sm text-muted-foreground">{C8_TEXT.noTargets}</p> : t.targets.map((target) => <Target key={target.milestoneId} target={target} onTarget={onTarget} />)}
          </section>
        </div>
      ) : null}
    </SideSheet>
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
      <Carry t={t} skip={["adviseeLimit"]} />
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

export function TemplatesView({ templates, onSave, onTarget, sheet, tab }: TemplatesViewProps) {
  // `editing` keeps the last template while the sheet slides out; `open` drives the sheet.
  const [editing, setEditing] = useState<string | null>(sheet ?? null);
  const [open, setOpen] = useState(sheet !== undefined);
  const columns: QueueColumn<TemplateRow>[] = [
    { key: "name", label: "Template", text: (t) => t.name, render: (t) => <span className="font-medium">{t.name}</span> },
    { key: "version", label: "Version", width: "140px", text: (t) => `Version ${t.versionNo}` },
    { key: "use", label: "In use by", width: "200px", text: (t) => `${t.open} open ${t.open === 1 ? "milestone" : "milestones"}` },
  ];
  const proposal = templates.find((t) => t.code === "proposal");
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold text-foreground">Templates</h1>
      <Tabs
        label="Templates and parameters"
        defaultTab={tab}
        tabs={[
          {
            id: "templates",
            label: "Templates",
            panel: (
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
            ),
          },
          // A new Proposal version resets the form to the saved value.
          { id: "parameters", label: "Parameters", panel: <Parameters key={proposal?.versionNo} t={proposal} onSave={onSave} /> },
        ]}
      />
      <TemplateSheet t={templates.find((t) => t.code === editing) ?? null} open={open} onClose={() => setOpen(false)} onSave={onSave} onTarget={onTarget} />
    </div>
  );
}
