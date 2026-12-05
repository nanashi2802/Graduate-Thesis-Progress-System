// Task R7d.18 (design/screens/C8.md, FR-TPL-01, FR-TPL-03 to FR-TPL-05, FR-TRK-06, R7d-c, BR-17, BR-18, UX-017):
// templates, rubrics and parameters. Rule: a rubric whose weights do not total 100% is refused with the reason.
// Owner, 5 Dec 2026: the rubrics have their own tab (names, weights, lines), and each part says what it is for.
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("@/components/patterns/side-sheet", () => ({
  SideSheet: (p: { title: string; open?: boolean; children: ReactNode; footer?: ReactNode }) => (p.open ? createElement("aside", null, createElement("h2", null, p.title), p.children, p.footer) : null),
  SheetClose: () => null,
}));
const { TemplatesView } = await import("@/app/coordinator/templates/view");
const { rubricLinesProblem, rubricFromForm } = await import("@/app/coordinator/templates/rows");
const { rubricProblem } = await import("@/server/data/templates");
type Props = Parameters<typeof TemplatesView>[0];
type Row = Props["templates"][number];

const ok = async () => ({});
const row = (over: Partial<Row> = {}): Row => ({
  code: "proposal",
  name: "Proposal",
  versionNo: 2,
  open: 3,
  values: { minNoticeDays: 7, printedCopiesDueDays: 7, panelSizeMasters: 2, panelSizeDoctoral: 3, printedCopiesMasters: 4, printedCopiesDoctoral: 5, reviewerWaitDays: null, adviseeLimit: null },
  items: [{ id: "i1", form: "TDW 03", label: "Consultation Log", signers: null, uploader: "Student", forDate: true }],
  rubric: [
    { code: "A", label: "Problem", weightPct: 40 },
    { code: "B", label: "Method", weightPct: 55 },
  ],
  targets: [{ milestoneId: "m1", student: "Bea Santos (fake)", date: "2027-03-01" }],
  ...over,
});
const html = (p: Partial<Props> = {}) => renderToStaticMarkup(createElement(TemplatesView, { templates: [row()], onSave: ok, onTarget: ok, ...p }));
const text = (out: string) => out.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const button = (out: string, name: string) => (out.match(/<button[^>]*>[\s\S]*?<\/button>/g) ?? [])// A pending button holds its 2 labels, and a row button also names its record: match the start.
  .find((b) => text(b).trim().startsWith(name));

describe("C8 (R7d.18)", () => {
  it("has the Templates, Rubrics and Parameters tabs (R7d-c, owner 5 Dec 2026)", () => {
    const out = html();
    const tabs = (out.match(/<button[^>]*role="tab"[\s\S]*?<\/button>/g) ?? []).map((b) => text(b).trim());
    expect(tabs).toEqual(["Templates", "Rubrics", "Parameters"]);
  });

  it("lists each template with its version and the open milestones", () => {
    const t = text(html());
    expect(t).toContain("Proposal");
    expect(t).toContain("Version 2");
    expect(t).toContain("3 open");
    expect(button(html(), "Edit")).toBeDefined();
  });

  it("refuses a rubric that does not total 100%, with the data layer's words (FR-TPL-03)", () => {
    const reason = "The rubric weights total 95%. They must total 100%.";
    expect(rubricLinesProblem(row().rubric)).toBe(reason);
    const out = html({ tab: "rubrics" });
    expect(text(out)).toContain(reason);
    expect(button(out, "Save new version")).toContain('aria-disabled="true"');
  });

  it("says the same as the data layer for each bad rubric", () => {
    const line = { code: "A1", label: "Method", weightPct: 100 };
    const cases = [[line], [], [{ ...line, weightPct: 90 }], [line, { ...line, weightPct: 0 }], [{ ...line, label: " " }], [{ ...line, code: "" }], [{ ...line, weightPct: 0 }], [{ ...line, weightPct: 100.5 }]];
    for (const c of cases) expect(rubricLinesProblem(c)).toBe(rubricProblem("proposal", c));
  });

  it("edits the code, name and weight of each line, and adds or removes lines (Rubrics tab)", () => {
    const out = html({ tab: "rubrics", templates: [row({ rubric: [{ code: "A1", label: "Problem", weightPct: 100 }] }), row({ code: "pre_final", name: "Pre-Final", rubric: [] })] });
    for (const name of ["rubricLines", "rubricCode", "rubricLabel", "rubricWeight", "changeNote", "code", "minNoticeDays", "adviseeLimit"]) expect(out).toContain(`name="${name}"`);
    expect(out).toContain('value="Problem"');
    expect(button(out, "Add a line")).toBeDefined();
    expect(button(out, "Remove")).toBeDefined();
    expect(button(out, "Save new version")).not.toContain('aria-disabled="true"');
    expect(text(out)).toContain("Proposal · TDW 08 · version 2");
    expect(text(out)).toContain("Pre-Final · TDW 10 has comment boxes only. It has no rubric.");
    expect(text(out)).toContain("shows no grade equivalent");
  });

  it("keeps the rubric as it is when the template sheet saves, and shows the deliverables and target dates", () => {
    // The side sheet only: the other tab panels stay mounted behind it.
    const out = html({ sheet: "proposal" }).match(/<aside>[\s\S]*<\/aside>/)![0];
    // The sheet edits no weight. It sends the saved lines back.
    expect(out).not.toMatch(/<input[^>]*type="number"[^>]*name="rubricWeight"/);
    expect(out).toMatch(/<input type="hidden" name="rubricCode" value="A"/);
    expect(button(out, "Save new version")).not.toContain('aria-disabled="true"');
    expect(text(out)).toContain("TDW 03 · Consultation Log");
    expect(out).toContain('value="2027-03-01"');
    // Each field the action reads is in the form.
    for (const name of ["code", "minNoticeDays", "printedCopiesDueDays", "panelSizeMasters", "panelSizeDoctoral", "printedCopiesMasters", "printedCopiesDoctoral", "reviewerWaitDays", "adviseeLimit", "rubricLines", "changeNote"]) expect(out).toContain(`name="${name}"`);
  });

  it("reads the lines of a form, and no other field (R7d.21: the old page is gone)", () => {
    const lines = new FormData();
    lines.set("rubricLines", "1");
    for (const [code, label, weight] of [[" B1 ", " New name ", "60"], ["B2", "Second", "40"]]) {
      lines.append("rubricCode", code!);
      lines.append("rubricLabel", label!);
      lines.append("rubricWeight", weight!);
    }
    expect(rubricFromForm(lines)).toEqual([{ code: "B1", label: "New name", weightPct: 60 }, { code: "B2", label: "Second", weightPct: 40 }]);
    const none = new FormData();
    none.set("rubricLines", "1");
    expect(rubricFromForm(none)).toEqual([]);
    const old = new FormData();
    old.set("weight-A1", "100");
    expect(rubricFromForm(old)).toEqual([]);
  });

  it("says what each part is for, and that the wait threshold has no effect yet (G2-2 B, G2-3 A)", () => {
    const list = text(html());
    expect(list).toContain("Each template holds the rules of one milestone");
    expect(text(html({ tab: "parameters" }))).toContain("A parameter applies to all milestones.");
    const sheet = text(html({ sheet: "proposal" }));
    for (const line of [
      "The system builds each Student&#x27;s checklist from this list. You cannot change it here.",
      "The system uses these numbers to count seats and copies, and to check the defense date.",
      "Reminders and flags use these dates. A date blocks nothing.",
      "No flag uses this value yet.",
    ]) expect(sheet).toContain(line);
  });

  it("names a deliverable once when it has no TDW number", () => {
    const items = [{ id: "i2", form: "Official receipt", label: "Official Receipt", signers: null, uploader: "the Student", forDate: true }];
    const t = text(html({ sheet: "proposal", templates: [row({ items })] }));
    expect(t).toContain("Official Receipt");
    expect(t).not.toContain("Official receipt · Official Receipt");
  });

  it("shows the signer phrase as it is stored, and who uploads on its own line", () => {
    const items = [
      { id: "i1", form: "TDW 03", label: "Consultation Form", signers: "Adviser signs each row", uploader: "the Adviser", forDate: true },
      { id: "i2", form: "Official receipt", label: "Official Receipt", signers: null, uploader: "the Student", forDate: false },
    ];
    const t = text(html({ sheet: "proposal", templates: [row({ items })] }));
    expect(t).toContain("Signers: Adviser signs each row");
    expect(t).toContain("Uploaded by the Adviser · needed for the defense date");
    expect(t).toContain("Signers: none");
    expect(t).not.toContain("Signed by");
  });

  it("has the advisee limit Off by default, and keeps the other values (FR-TRK-06)", () => {
    const out = html();
    expect(text(out)).toContain("Advisee limit");
    const radios = out.match(/<input[^>]*type="radio"[^>]*>/g) ?? [];
    expect(radios.find((r) => r.includes('value="off"'))).toContain("checked");
    expect(radios.find((r) => r.includes('value="on"'))).not.toContain("checked");
    expect(text(out)).not.toMatch(/\b(BR|FR|NFR|INV)-/);
  });
});
