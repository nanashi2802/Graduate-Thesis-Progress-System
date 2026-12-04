"use client";
// TDW 10 (Pre-Final evaluation: comments only, no scores) on the form-field pattern with the form-feedback contract
// (decision R7b-d B, UX-P-07b; FR-DEF-05, BR-01, UX-011, UX-D-16, Task R7b.5). The field names are the old form's
// (`comment_<section>`, `actionTaken`), so `saveSheetAction` takes the form data as it is. The paper line shows once,
// after a save (BR-01, G4). No autosave (AGENTS.md §9). A verified or closed sheet shows its text (R6-b A).
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { BlockedAction } from "@/components/patterns/blocked-action";
import { SAVED_LINE } from "@/components/patterns/defense-form";
import { ConfirmDialog } from "@/components/patterns/dialog";
import { SAVE_SHEET_COPY } from "@/components/patterns/dialog/copy";
import { FormFeedback, PendingButton, type FormFeedbackState } from "@/components/patterns/form-feedback";
import { FormField, control } from "@/components/patterns/form-field";
import { Glyph } from "@/components/patterns/glyphs";

export const TDW10_BOXES: readonly [string, string][] = [
  ["title_prelims", "Title and preliminary pages"],
  ["chapter_1", "Chapter 1"],
  ["chapter_2", "Chapter 2"],
  ["chapter_3", "Chapter 3"],
  ["chapter_4", "Chapter 4"],
  ["chapter_5", "Chapter 5"],
  ["references_appendices", "References and appendices"],
  ["remarks", "Remarks"],
];

export const ACTION_TAKEN = { approved: "Approved", approved_with_revisions: "Approved with Revisions", disapproved: "Disapproved" } as const;
export type ActionTaken = keyof typeof ACTION_TAKEN;
/** UX-P-07b feedback (owner): no save without an Action Taken. The Coordinator cannot verify a sheet without one. */
export const CHOOSE_ACTION = "Choose the Action Taken first.";
/** UX-P-07b feedback (owner): no save of a rubric sheet while an indicator has no score (TDW 08, TDW 13). */
export const MISSING_SCORE = "Enter a score for each indicator.";

const STAMP = { verified: "Verified by the Coordinator", closed: "The defense is closed" } as const;

export function Tdw10Form({
  comments,
  actionTaken,
  mode,
  blockedReason,
  onSave,
}: {
  comments: Record<string, string>;
  actionTaken: ActionTaken | null;
  mode: "edit" | "verified" | "closed";
  blockedReason?: string;
  onSave: (form: FormData) => Promise<{ ok?: true; error?: string }>;
}) {
  const id = useId();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [state, setState] = useState<FormFeedbackState>({ status: "idle" });
  const [chosen, setChosen] = useState<string>(actionTaken ?? "");
  // UX-P-07b option A: Save asks once more (SAVE_SHEET_COPY); the save runs after the confirm.
  const [held, setHeld] = useState<FormData | null>(null);

  if (mode !== "edit") {
    return (
      <section data-slot="tdw10" data-mode={mode} aria-label="TDW 10 Pre-Final evaluation" className="flex flex-col gap-4">
        <p data-slot="sheet-stamp" className="inline-flex w-fit items-center gap-2 rounded-stamp border border-tone-done-line bg-tone-done-bg px-2 py-1 text-sm font-medium text-tone-done-fg">
          <Glyph name="done" size={16} />
          {STAMP[mode]}
        </p>
        <dl className="flex max-w-[65ch] flex-col gap-3 text-sm">
          {TDW10_BOXES.map(([key, label]) => (
            <div key={key}>
              <dt className="font-medium text-foreground">{label}</dt>
              <dd className="m-0 text-foreground">{comments[key] || "None."}</dd>
            </div>
          ))}
          <div>
            <dt className="font-medium text-foreground">Action Taken</dt>
            <dd className="m-0 text-foreground">{actionTaken ? ACTION_TAKEN[actionTaken] : "Not chosen"}</dd>
          </div>
        </dl>
      </section>
    );
  }

  const blocked = blockedReason !== undefined;
  // The data layer's reason wins; the fields stay open while only the Action Taken is missing.
  const saveBlock = blockedReason ?? (chosen === "" ? CHOOSE_ACTION : undefined);
  return (
    <form
      data-slot="tdw10"
      aria-label="TDW 10 Pre-Final evaluation"
      className="flex max-w-[720px] flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (saveBlock !== undefined || pending) return;
        setHeld(new FormData(e.currentTarget));
      }}
    >
      <p className="text-sm text-muted-foreground">TDW 10 has comments only. It has no scores.</p>
      {TDW10_BOXES.map(([key, label]) => (
        <FormField key={key} label={label} id={`${id}-${key}`} reserve={false}>
          <textarea name={`comment_${key}`} rows={3} defaultValue={comments[key] ?? ""} readOnly={blocked} aria-disabled={blocked || undefined} className={control.textarea} />
        </FormField>
      ))}
      <FormField label="Action Taken" id={`${id}-action`} reserve={false} className="w-72">
        <select name="actionTaken" value={chosen} onChange={(e) => !blocked && setChosen(e.target.value)} aria-disabled={blocked || undefined} className={control.input}>
          <option value="">Choose</option>
          {Object.entries(ACTION_TAKEN).map(([v, label]) => (
            <option key={v} value={v}>
              {label}
            </option>
          ))}
        </select>
      </FormField>
      <div className="flex items-start">
        {saveBlock !== undefined ? (
          <BlockedAction type="submit" size="defense" reason={saveBlock}>
            Save my evaluation
          </BlockedAction>
        ) : (
          <PendingButton pending={pending} label="Save my evaluation" pendingLabel="Saving…" size="defense" />
        )}
      </div>
      <FormFeedback state={state} id={id} lines={2} />
      <ConfirmDialog
        {...SAVE_SHEET_COPY}
        open={held !== null}
        onOpenChange={(o) => !o && setHeld(null)}
        onConfirm={async () => {
          if (!held) return;
          const res = await onSave(held);
          if (!res.ok) return { error: res.error ?? "The sheet was not saved. Try again." };
          setHeld(null);
          start(() => {
            setState({ status: "done", message: SAVED_LINE });
            router.refresh();
          });
        }}
      />
    </form>
  );
}
