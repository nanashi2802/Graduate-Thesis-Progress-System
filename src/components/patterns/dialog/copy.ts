// Source: DESIGN.md §8.9 (gate and Verify dialogs), UX-010, BR-19, Task R3.5. Plain data: server pages can call it.
// The dialog text for each permanent action. The title names the action and the record; the body names the effect
// in one sentence; the confirm button repeats the verb. The UI says Endorse and Return, never approve or reject.
import { formLabel } from "@/components/patterns/status/labels";

/**
 * The permanent actions of UX-010. `student` is optional where the screen data has no Student name today (the PR
 * workspace and Defense Day, R3.10): the title then names the record only.
 */
export type ConfirmKind =
  | { kind: "verify"; form: string; student: string }
  | { kind: "endorse1a"; student?: string }
  | { kind: "endorse1b"; student?: string; /** This endorsement is the last one and locks the manuscript (BR-07). */ locks?: boolean }
  | { kind: "gate2"; student?: string }
  | { kind: "verdict"; student?: string }
  | { kind: "scanMatches"; form: string; student: string }
  | { kind: "closeStage"; student: string }
  | { kind: "issueMinutes"; student: string }
  | { kind: "certify"; student: string }
  | { kind: "clearanceItem"; item: string; student: string }
  | { kind: "recordCleared"; student: string };

export type ConfirmCopy = { title: string; body: string; confirmLabel: string };

/**
 * UX-P-07b option A (owner, 30 Nov 2026): the A5 sheet asks once more before the save. The save does not lock the
 * sheet: the member edits it until the Coordinator verifies it (FR-DEF-06, INV-14), so the text says so.
 */
export const SAVE_SHEET_COPY: ConfirmCopy = {
  title: "Save your evaluation?",
  body: "You can change it until the Coordinator verifies it. Then sign the paper sheet.",
  confirmLabel: "Save",
};

/** The Gate 1b label for every endorser, on the gate button and on the confirm button (UX-P-05, option A). */
export const GATE1B_LABEL = "Endorse and lock manuscript";

export function confirmCopy(k: ConfirmKind): ConfirmCopy {
  switch (k.kind) {
    case "verify":
      return { title: `Verify ${formLabel(k.form)} for ${k.student}?`, body: "This locks the document.", confirmLabel: "Verify" };
    case "endorse1a":
      return {
        // R5.9: Gate 1a is at Proposal and at Pre-Final, so the title says "the manuscript", not "the proposal".
        title: k.student ? `Endorse the manuscript of ${k.student} (Gate 1a)?` : "Endorse this commit (Gate 1a)?",
        body: "This records your endorsement, and you cannot undo it.",
        confirmLabel: "Endorse (Gate 1a)",
      };
    case "endorse1b":
      // Gate 1b can need more than one endorsement. Only the last one locks the manuscript (BR-07). UX-P-05 (owner,
      // "Lets do A"): every endorser sees the one label; the body says which case applies (`gate1bLocksOnEndorse`).
      return {
        title: k.student ? `Endorse ${k.student} for defense (Gate 1b)?` : "Endorse this commit for defense (Gate 1b)?",
        body: k.locks
          ? "Yours is the last endorsement, so this locks the manuscript until the defense closes."
          : "This records your endorsement, and the manuscript locks after the last endorsement.",
        confirmLabel: GATE1B_LABEL,
      };
    case "gate2":
      return {
        title: k.student ? `Endorse the final manuscript of ${k.student} (Gate 2)?` : "Endorse the final manuscript (Gate 2)?",
        body: "This records the final manuscript, and you cannot undo it.",
        confirmLabel: "Endorse (Gate 2)",
      };
    case "verdict":
      // R3.10: the verdict seat can record the verdict again until the defense is held (FR-DEF-07).
      return {
        title: k.student ? `Record the verdict for ${k.student}?` : "Record this verdict?",
        body: "The Coordinator sees the verdict, and you can change it only until the defense is held.",
        confirmLabel: "Record verdict",
      };
    case "scanMatches":
      return { title: `Mark the ${formLabel(k.form)} scan of ${k.student} as a match?`, body: "This verifies the sheet against the saved scores.", confirmLabel: "Scan matches" };
    case "closeStage":
      return { title: `Close the stage for ${k.student}?`, body: "This records the result and opens the next step.", confirmLabel: "Close the stage" };
    // R7d: the permanent actions that R3.10 left to this round (BR-19).
    case "issueMinutes":
      return { title: `Issue the Minutes for ${k.student}?`, body: "The Minutes cannot change after this.", confirmLabel: "Issue the Minutes" };
    case "certify":
      return { title: `Record the Certification for ${k.student}?`, body: "This certifies the Proposal, and you cannot undo it.", confirmLabel: "Record the Certification" };
    case "clearanceItem":
      return { title: `Verify "${k.item}" for ${k.student}?`, body: "A verified item cannot change.", confirmLabel: "Verify" };
    case "recordCleared":
      return { title: `Record ${k.student} as Cleared?`, body: "This closes the thesis, and you cannot undo it.", confirmLabel: "Record cleared" };
  }
}

