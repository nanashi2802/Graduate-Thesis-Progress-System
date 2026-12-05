// R7d.20 follow-up (owner, 5 Dec 2026; Unified Thesis Process C6 "a draft compiled from the encoded entries",
// FR-DEF-09, BR-11, BR-15): the Minutes box starts with the verdict and each member's comments.
import { describe, expect, it } from "vitest";
import { draftNote, minutesDraft } from "@/app/coordinator/defense/[defenseId]/draft";

const sheet = (name: string, over: Partial<Parameters<typeof minutesDraft>[1][number]> = {}) => ({
  name,
  entryId: "e1",
  actionTaken: "approved" as const,
  total: 88,
  comments: [{ section: "general_observations", body: "Add the sampling method." }],
  ...over,
});

describe("Minutes draft", () => {
  it("holds the verdict, then each member with their Action Taken and comments", () => {
    const out = minutesDraft("approved_with_revisions", [
      sheet("Ana Cruz (fake)"),
      sheet("Rey Lim (fake)", { actionTaken: "approved", comments: [{ section: "chapter_3", body: "State the limits." }, { section: "chapter_1", body: "  Narrow the aim.  " }] }),
    ]);
    expect(out).toBe(
      [
        "Verdict: Approved with Revisions",
        "",
        "Ana Cruz (fake) (Action Taken: Approved)",
        "- General observations: Add the sampling method.",
        "",
        "Rey Lim (fake) (Action Taken: Approved)",
        "- Chapter 1: Narrow the aim.",
        "- Chapter 3: State the limits.",
      ].join("\n"),
    );
  });

  it("leaves out a member with no saved sheet, and the scores (BR-15)", () => {
    const out = minutesDraft("approved", [sheet("Ana Cruz (fake)"), sheet("Lea Ramos (fake)", { entryId: null, actionTaken: null, comments: [] })]);
    expect(out).not.toContain("Lea Ramos");
    expect(out).not.toContain("88");
  });

  it("says when a saved sheet has no comment, and is empty with no verdict and no sheet", () => {
    expect(minutesDraft(null, [sheet("Ana Cruz (fake)", { comments: [] })])).toBe("Ana Cruz (fake) (Action Taken: Approved)\n- No comments.");
    expect(minutesDraft(null, [sheet("Lea Ramos (fake)", { entryId: null, comments: [] })])).toBe("");
  });

  it("tells how many sheets the draft uses", () => {
    expect(draftNote([sheet("A"), sheet("B", { entryId: null })])).toBe("Draft from 1 of 2 sheets. Check it and edit it before you issue it.");
  });
});
