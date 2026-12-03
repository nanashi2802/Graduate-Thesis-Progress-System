// Task R7b.5 (design/screens/A5.md, P4.md, FR-DEF-05, FR-DEF-06, BR-01, BR-10, BR-15, F4, decisions R7b-a A,
// R7b-d B): the A5 view.
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
const { AdviserDefenseView, A5_TEXT } = await import("@/app/adviser/defense/[defenseId]/view");
type Props = Parameters<typeof AdviserDefenseView>[0];

const saved = async () => ({ ok: true as const });
const rows = [
  { id: "r1", code: "A1", name: "Problem statement", weight: 20, score: 18 },
  { id: "r2", code: "A2", name: "Method", weight: 30, score: 25 },
];
const open: Props = {
  identity: { title: "Edge scheduling", student: "Juan Dela Cruz", degreeLevel: "masters", milestone: "Proposal", when: "Mon 1 Feb 2027, 9:00 AM PHT", place: "Room 301" },
  status: "DEFENSE_SCHEDULED",
  phase: "open",
  form: "TDW_08",
  rows,
  comments: {},
  actionTaken: null,
  blockedReason: undefined,
  verdict: null,
  sheets: { saved: 1, expected: 4 },
  onSave: saved,
};
const html = (p: Props) => renderToStaticMarkup(createElement(AdviserDefenseView, p));

describe("A5 view (R7b.5)", () => {
  it("before the start: the date and 'Opens at the scheduled start.', and no form (BR-10)", () => {
    const out = html({ ...open, phase: "before" });
    expect(A5_TEXT.before).toBe("Opens at the scheduled start.");
    expect(out).toContain("Opens at the scheduled start.");
    expect(out).toContain("Mon 1 Feb 2027, 9:00 AM PHT");
    expect(out).not.toContain('data-slot="defense-form"');
    expect(out).not.toContain("Save my evaluation");
  });

  it("has no Verdict tab and no verdict control for the Adviser (A5)", () => {
    const out = html(open);
    expect(out).not.toMatch(/role="tab"[^>]*>[^<]*Verdict/);
    expect(out).not.toContain("Record the verdict");
    expect(out).toContain("My evaluation");
  });

  it("open: the sheet with ink scores, no grade word and no color on a score (F4, BR-15)", () => {
    const out = html(open);
    expect(out).toContain('data-slot="defense-form"');
    const total = out.match(/data-slot="sheet-total"[\s\S]*?<\/p>/)?.[0] ?? "";
    expect(total).toContain("43");
    expect(total).not.toMatch(/tone-|text-red|text-green/);
    expect(out).not.toMatch(/\b(Excellent|Very good|Passed|Failed|grade)\b/i);
  });

  it("verified: read only with a done stamp, no Save (R6-b A)", () => {
    const out = html({ ...open, phase: "verified" });
    expect(out).toContain('data-slot="sheet-stamp"');
    expect(out).not.toContain("Save my evaluation");
  });

  it("Final Defense: no sheet for the Adviser; the results read only (FR-DEF-06)", () => {
    const out = html({ ...open, phase: "final", form: "TDW_13", rows: [], verdict: "approved_with_revisions" });
    expect(out).toContain(A5_TEXT.final);
    expect(out).not.toContain('data-slot="defense-form"');
    expect(out).toContain("Approved with Revisions");
  });

  // UX-P-07b feedback (owner): a sheet with no Action Taken cannot be saved. The Coordinator cannot verify such a
  // sheet either ("The sheet has no Action Taken.", defense.ts). BR-18: the blocked Save names its reason.
  it.each(["TDW_08", "TDW_10"] as const)("%s: Save is blocked until an Action Taken is chosen", (form) => {
    const blocked = html({ ...open, form, rows: form === "TDW_10" ? [] : rows, actionTaken: null });
    expect(A5_TEXT.chooseAction).toBe("Choose the Action Taken first.");
    expect(blocked).toMatch(/aria-disabled="true"[^>]*>[^<]*Save my evaluation/);
    expect(blocked).toContain(A5_TEXT.chooseAction);
    const ready = html({ ...open, form, rows: form === "TDW_10" ? [] : rows, actionTaken: "approved" });
    expect(ready).not.toContain(A5_TEXT.chooseAction);
    expect(ready).not.toMatch(/aria-disabled="true"[^>]*>[^<]*Save my evaluation/);
  });

  it("a rubric sheet with an empty score cannot be saved, even with an Action Taken (owner feedback)", () => {
    const out = html({ ...open, actionTaken: "approved", rows: [rows[0]!, { ...rows[1]!, score: null }] });
    expect(A5_TEXT.missingScore).toBe("Enter a score for each indicator.");
    expect(out).toMatch(/aria-disabled="true"[^>]*>[^<]*Save my evaluation/);
    expect(out).toContain(A5_TEXT.missingScore);
  });

  it("TDW 10 (R7b-d B): comment text areas on form-field, the save button, and no score field", () => {
    const out = html({ ...open, form: "TDW_10", rows: [], comments: { chapter_1: "Clarify the scope." } });
    expect(out).toContain("Chapter 1");
    expect(out).toContain("Clarify the scope.");
    expect(out).toContain("Save my evaluation");
    expect(out).not.toContain('name="score_');
    expect(out).toContain("Action Taken");
  });

  // UX-P-07b option A (owner): Save asks once more. Save does not lock the sheet (FR-DEF-06, INV-14), so the text says
  // the sheet stays open until the Coordinator verifies it.
  it("the save confirm says the true effect: open until the Coordinator verifies it", async () => {
    const { SAVE_SHEET_COPY } = await import("@/components/patterns/dialog/copy");
    expect(SAVE_SHEET_COPY).toEqual({ title: "Save your evaluation?", body: "You can change it until the Coordinator verifies it. Then sign the paper sheet.", confirmLabel: "Save" });
    expect(SAVE_SHEET_COPY.body).not.toMatch(/cannot be changed|lock/i);
  });
});

// R7c.6 A5 finding: the A5 identity line comes from `defensePage().identity` (D-11), as on P4. It does not go through
// the Submission PR and `workspaceFor`, so a defense with no PR still shows its title, and the sheet does not depend
// on manuscript access (BR-21).
describe("A5 page identity (R7c.6)", () => {
  const page = readFileSync("src/app/adviser/defense/[defenseId]/page.tsx", "utf8");
  it("reads the title, Student and degree level from defensePage().identity", () => {
    expect(page).toMatch(/title: page\.identity\.title \?\? "Thesis title not set"/);
    expect(page).toMatch(/student: page\.identity\.student/);
    expect(page).toMatch(/degreeLevel: page\.identity\.degreeLevel/);
  });
  it("does not load the manuscript workspace", () => {
    expect(page).not.toMatch(/workspaceFor/);
  });
});
