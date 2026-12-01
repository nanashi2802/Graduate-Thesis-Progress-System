"use client";
// The editable rubric sheet of A5 and P4 (TDW 08, TDW 13, R7c-c A: shared by both routes) on `defense-form` through `DefenseSheet` (FR-DEF-05, BR-18, Task R7b.5).
// UX-P-07b feedback (owner): Save stays blocked until an Action Taken is chosen and every indicator has a score. The Coordinator cannot verify a sheet
// with no Action Taken (`verifySheet`: "The sheet has no Action Taken."), so the screen asks for it before the save.
// The field names are the old form's (`comment_general_observations`, `actionTaken`), so `saveSheetAction` is the same.
import { useState } from "react";
import { DefenseSheet } from "@/app/_components/defense-panels";
import { SAVE_SHEET_COPY } from "@/components/patterns/dialog/copy";
import { FormField, control } from "@/components/patterns/form-field";
import { ACTION_TAKEN, CHOOSE_ACTION, MISSING_SCORE, type ActionTaken } from "./tdw10-form";

export function RubricSheet({
  rows,
  legend,
  observations,
  actionTaken,
  editBlock,
  onSave,
}: {
  rows: { id: string; code: string; name: string; weight: number; score: number | null }[];
  legend: string;
  observations: string;
  actionTaken: ActionTaken | null;
  /** The data layer's reason (SITEMAP §9 words), or undefined. It wins over the Action Taken reason. */
  editBlock: string | undefined;
  onSave: (form: FormData) => Promise<{ ok?: true; error?: string }>;
}) {
  const [chosen, setChosen] = useState<string>(actionTaken ?? "");
  return (
    <DefenseSheet rows={rows} mode="edit" legend={legend} save={onSave} blockedReason={editBlock ?? (chosen === "" ? CHOOSE_ACTION : undefined)} missingScoreReason={MISSING_SCORE} confirm={SAVE_SHEET_COPY}>
      <FormField label="General observations" id="sheet-observations" reserve={false}>
        <textarea name="comment_general_observations" rows={3} defaultValue={observations} className={control.textarea} />
      </FormField>
      <FormField label="Action Taken" id="sheet-action" reserve={false} className="w-72">
        <select name="actionTaken" value={chosen} onChange={(e) => setChosen(e.target.value)} className={control.input}>
          <option value="">Choose</option>
          {Object.entries(ACTION_TAKEN).map(([v, label]) => (
            <option key={v} value={v}>
              {label}
            </option>
          ))}
        </select>
      </FormField>
    </DefenseSheet>
  );
}
