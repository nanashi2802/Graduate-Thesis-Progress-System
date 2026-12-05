// Task R7d.18 (design/screens/C8.md, FR-TPL-01, FR-TPL-03 to FR-TPL-05, FR-TRK-06, R7d-c, BR-17, BR-18, UX-017):
// templates and parameters. Rule: a rubric whose weights do not total 100% is refused with the reason.
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("@/components/patterns/side-sheet", () => ({
  SideSheet: (p: { title: string; open?: boolean; children: ReactNode; footer?: ReactNode }) => (p.open ? createElement("aside", null, createElement("h2", null, p.title), p.children, p.footer) : null),
  SheetClose: () => null,
}));
const { TemplatesView } = await import("@/app/coordinator/templates/view");
const { weightsProblem } = await import("@/app/coordinator/templates/rows");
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
  it("has the Templates and Parameters tabs only (R7d-c)", () => {
    const out = html();
    const tabs = (out.match(/<button[^>]*role="tab"[\s\S]*?<\/button>/g) ?? []).map((b) => text(b).trim());
    expect(tabs).toEqual(["Templates", "Parameters"]);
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
    expect(weightsProblem([40, 55])).toBe(reason);
    expect(rubricProblem("proposal", row().rubric)).toBe(reason);
    expect(weightsProblem([45, 55])).toBeNull();
    expect(weightsProblem([])).toBeNull();
    const out = html({ sheet: "proposal" });
    expect(text(out)).toContain(reason);
    expect(button(out, "Save new version")).toContain('aria-disabled="true"');
  });

  it("opens Save when the weights total 100%, and shows the deliverables and target dates", () => {
    const out = html({ sheet: "proposal", templates: [row({ rubric: [{ code: "A", label: "Problem", weightPct: 100 }] })] });
    expect(button(out, "Save new version")).not.toContain('aria-disabled="true"');
    expect(text(out)).toContain("TDW 03 · Consultation Log");
    expect(out).toContain('value="2027-03-01"');
    // Each field the action reads is in the form.
    for (const name of ["code", "minNoticeDays", "printedCopiesDueDays", "panelSizeMasters", "panelSizeDoctoral", "printedCopiesMasters", "printedCopiesDoctoral", "reviewerWaitDays", "adviseeLimit", "weight-A", "changeNote"]) expect(out).toContain(`name="${name}"`);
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
    expect(out).toContain('name="weight-B"');
    expect(text(out)).not.toMatch(/\b(BR|FR|NFR|INV)-/);
  });
});
