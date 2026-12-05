// Task R7d.19 (design/screens/SV.md, FR-SUB-01 to FR-SUB-05, FR-DOC-10, BR-18, UX-030): the shared submission view.
// Closed: the reason from the data. Rule: no gate or edit action; "Export dossier" for the Coordinator only.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
const { SubmissionRecord, SubmissionClosed } = await import("@/app/_components/submission/view");
type Props = Parameters<typeof SubmissionRecord>[0];

const base: Props = {
  role: "student",
  milestone: "Proposal",
  status: { label: "Closed", tone: "done" },
  identity: { title: "A fake thesis title", student: "Bea Santos (fake)", degreeLevel: "masters", committee: ["Ana Cruz (fake) (Lead Panel Member)"] },
  thesisId: "t1",
  lockedOrdinal: 2,
  manuscript: createElement("div", null, "PDF HERE"),
  workspaceHref: "/student/pr/p1?commit=2",
  gates: [{ gate: "gate_1b", result: "endorsed", actor: "Rey Lim (fake)", at: new Date("2027-01-05T01:00:00Z") }],
  documents: [{ id: "i1:0", form: "TDW_07", label: "Proposal Defense Endorsement", state: "verified" }],
  defense: { when: new Date("2027-01-20T01:00:00Z"), room: "Room 101" },
  threads: { open: 0, resolved: 4 },
  documentComments: 2,
  minutes: { body: "The panel approved.", issuedAt: new Date("2027-01-21T01:00:00Z") },
};
const html = (p: Partial<Props> = {}) => renderToStaticMarkup(createElement(SubmissionRecord, { ...base, ...p }));
const text = (out: string) => out.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("SV (R7d.19)", () => {
  it("shows the identity line, the manuscript, each gate with who and when, documents, defense and Minutes", () => {
    const t = text(html());
    for (const part of ["A fake thesis title", "Bea Santos (fake)", "Committee: Ana Cruz (fake)", "PDF HERE", "Gate 1b", "Rey Lim (fake)", "TDW 07", "Room 101", "0 open and 4 resolved threads", "2 document comments", "The panel approved."]) expect(t).toContain(part);
  });

  it("puts a rule under each subheader, so a subheader differs from its rows", () => {
    const headings = html().match(/<h2[^>]*>/g) ?? [];
    expect(headings).toHaveLength(4);
    for (const h of headings) expect(h).toMatch(/class="[^"]*border-b-2 border-divider-strong/);
  });

  it("lines up the document labels in one column, whatever the width of each stamp", () => {
    const out = html({ documents: [...base.documents, { id: "i2:0", form: "CERTIFICATION", label: "Certification of Proposal Approval", state: "not_started" }] });
    const list = out.match(/<ul[^>]*sm:grid-cols-\[max-content_minmax\(0,1fr\)\][^>]*>[\s\S]*?<\/ul>/)?.[0] ?? "";
    const rows = list.match(/<li[^>]*>/g) ?? [];
    expect(rows).toHaveLength(2);
    for (const row of rows) expect(row).toContain("sm:grid-cols-subgrid");
    // A row's own gap overrides the list's column gap (subgrid): both say 12 px.
    expect(list).toContain("sm:gap-x-3");
    for (const row of rows) expect(row).toContain("flex-col gap-3 ");
  });

  it("divides the rows of the gate record and the defense", () => {
    const lists = (html().match(/<ul[^>]*>/g) ?? []).filter((u) => u.includes("divide-y"));
    expect(lists).toHaveLength(3);
  });

  it("holds no gate or edit action (FR-SUB-04)", () => {
    for (const role of ["student", "adviser", "panel_member", "coordinator"] as const) {
      const out = html({ role });
      expect(out).not.toContain("<form");
      expect(out).not.toMatch(/<(input|select|textarea)\b/);
      // "Gate 1b: Endorsed" is the record. No control carries an action word.
      for (const b of out.match(/<button[^>]*>[\s\S]*?<\/button>/g) ?? []) expect(text(b)).not.toMatch(/Endorse|Return|Verify|Upload/);
    }
  });

  it("gives Export dossier to the Coordinator only (FR-DOC-10)", () => {
    for (const role of ["student", "adviser", "panel_member"] as const) {
      const out = html({ role });
      expect(text(out)).not.toContain("Export dossier");
      expect(out).not.toContain("/coordinator/dossier/");
      expect(out).toContain('href="/student/pr/p1?commit=2"');
    }
    const out = html({ role: "coordinator", workspaceHref: null });
    expect(text(out)).toContain("Export dossier");
    expect(out).toContain('href="/coordinator/dossier/t1"');
  });

  it("says when there is no date, no commit and no Minutes", () => {
    const t = text(html({ defense: null, lockedOrdinal: null, manuscript: undefined, minutes: null, gates: [] }));
    expect(t).toContain("No defense date is confirmed yet.");
    expect(t).toContain("No locked commit is on record.");
    expect(t).toContain("The Minutes show after the stage closes.");
  });

  it("closed: shows the reason from the data (BR-18)", () => {
    const out = renderToStaticMarkup(createElement(SubmissionClosed, { milestone: "Final", reason: "The view opens when Gate 1b is passed." }));
    expect(text(out)).toContain("The Final record is not open yet.");
    expect(text(out)).toContain("The view opens when Gate 1b is passed.");
  });
});
