// Issue #83, decision (a): the Coordinator corrects a thesis title on C2 (FR-ACC-09, BR-07, BR-18).
// The sheet renders only in a browser, so these read the row button, the field and the source.
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
const { StudentsView, TitleField } = await import("@/app/coordinator/students/view");
type Student = Parameters<typeof StudentsView>[0]["students"][number];

const LOCKED = "The title is locked while the manuscript is locked. It opens when the defense closes.";
const student: Student = {
  thesisId: "t1",
  student: "Fake Student",
  email: "s@example.test",
  isActive: true,
  degreeLevel: "masters",
  adviser: "Fake Adviser",
  milestone: null,
  residency: null,
  title: "A fake title",
  titleLocked: false,
};
const view = (onTitle?: () => Promise<{ ok?: string }>) =>
  renderToStaticMarkup(createElement(StudentsView, { students: [student], advisers: [], filter: "all", base: "/coordinator/students", onCreate: async () => ({}), onTitle }));

describe("C2 title correction", () => {
  it("puts an Edit title button on each Student row, named for the Student", () => {
    expect(view(async () => ({}))).toMatch(/<button[^>]*aria-label="Edit the thesis title of Fake Student"[^>]*>Edit title<\/button>/);
    expect(view()).not.toContain("Edit title");
  });

  it("makes the field read-only with the reason while the manuscript is locked (BR-18)", () => {
    const field = (locked: boolean) => renderToStaticMarkup(createElement(TitleField, { id: "f", defaultValue: "A fake title", locked }));
    expect(field(true)).toMatch(/readonly=""/i);
    expect(field(true)).toContain(LOCKED);
    expect(field(false)).not.toMatch(/readonly/i);
    expect(field(false)).toContain('maxLength="300"');
  });

  it("the live page passes the title, the lock state and the action", () => {
    const page = readFileSync("src/app/coordinator/students/page.tsx", "utf8");
    expect(page).toContain("onTitle={correctTitleAction}");
    expect(page).toContain("titleLocked: s.titleLocked");
  });
});
