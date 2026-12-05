// The Minutes draft of C6 (FR-DEF-09; Unified Thesis Process C6: "a draft compiled from the encoded entries. Edit,
// then issue."; owner, 5 Dec 2026). Plain text for the Minutes box. It holds the verdict and each member's Action Taken
// and comments. It holds no score or total (BR-15). The Coordinator can change every word before the issue.
import { ACTION_TAKEN, TDW10_BOXES, type ActionTaken } from "@/app/_components/defense-sheet/tdw10-form";

export type DraftSheet = {
  name: string;
  /** Null until the member saves the sheet. */
  entryId: string | null;
  actionTaken: ActionTaken | null;
  comments: { section: string; body: string }[];
};

/** The order and names of the comment boxes: TDW 10, then the one box of TDW 08 and TDW 13. */
const BOXES: readonly (readonly [string, string])[] = [...TDW10_BOXES.filter(([k]) => k !== "general_observations"), ["general_observations", "General observations"]];

export function minutesDraft(verdict: ActionTaken | null, sheets: readonly DraftSheet[]): string {
  const blocks: string[] = verdict ? [`Verdict: ${ACTION_TAKEN[verdict]}`] : [];
  for (const s of sheets) {
    if (!s.entryId) continue;
    const lines = BOXES.flatMap(([key, label]) => {
      const body = s.comments.find((c) => c.section === key)?.body.trim();
      return body ? [`- ${label}: ${body}`] : [];
    });
    const head = s.actionTaken ? `${s.name} (Action Taken: ${ACTION_TAKEN[s.actionTaken]})` : s.name;
    blocks.push([head, ...(lines.length ? lines : ["- No comments."])].join("\n"));
  }
  return blocks.join("\n\n");
}

export function draftNote(sheets: readonly Pick<DraftSheet, "entryId">[]): string {
  const saved = sheets.filter((s) => s.entryId).length;
  return `Draft from ${saved} of ${sheets.length} sheets. Check it and edit it before you issue it.`;
}
