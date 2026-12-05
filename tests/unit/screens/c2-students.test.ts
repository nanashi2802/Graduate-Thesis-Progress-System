// Task R7d.8 (design/screens/C2.md, FR-ACC-04, FR-ACC-07, BR-17, BR-18, UX-016, D-15 A): the Student accounts screen.
// First day: the approved text, and "Add a Student" is the one maroon action. Rule: the status shows its label, never
// the raw value "DRAFT".
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
const { C2_TEXT, StudentsView } = await import("@/app/coordinator/students/view");
type Props = Parameters<typeof StudentsView>[0];
type Row = Props["students"][number];

const ADVISERS = [{ id: "a1", fullName: "Dr. Rosa Villanueva (fake)" }];
const html = (p: Partial<Props>) =>
  renderToStaticMarkup(createElement(StudentsView, { students: [], advisers: ADVISERS, filter: "all", base: "/coordinator/students", onCreate: async () => ({}), ...p }));
const row = (over: Partial<Row> = {}): Row => ({
  thesisId: "t1",
  student: "Ana Reyes (fake)",
  email: "ana@example.test",
  isActive: true,
  degreeLevel: "masters",
  adviser: "Dr. Rosa Villanueva (fake)",
  milestone: { id: "m1", code: "proposal", status: "DRAFT" },
  residency: null,
  title: "A fake title",
  titleLocked: false,
  ...over,
});
const maroon = (out: string) => out.match(/<(a|button)[^>]*class="[^"]*\bbg-primary\b[^"]*"[^>]*>[\s\S]*?<\/(a|button)>/g) ?? [];

describe("C2 view (R7d.8)", () => {
  it("first day: the approved empty text, and Add a Student is the one maroon action", () => {
    const out = html({});
    expect(`${C2_TEXT.none.title} ${C2_TEXT.none.body}`).toBe("No Students yet. Create a Student account after the Student is eligible.");
    expect(out).toContain(C2_TEXT.none.title);
    const m = maroon(out);
    expect(m).toHaveLength(1);
    expect(m[0]).toContain("Add a Student");
  });

  it("shows the status label, never the raw value DRAFT (UX-016)", () => {
    const out = html({ students: [row()] });
    expect(out).not.toMatch(/>DRAFT</);
    expect(out).toContain('data-slot="status-pill"');
  });

  it("has the C2 columns, and Open goes to the submission view of the current milestone", () => {
    const out = html({ students: [row()] });
    for (const h of ["Student", "Degree level", "Adviser", "Milestone", "Status"]) expect(out).toMatch(new RegExp(`<th scope="col"[^>]*>[\\s\\S]*?${h}`));
    expect(out).toMatch(/href="\/coordinator\/submission\/m1"[^>]*>Open</);
    expect(out).toContain("Master&#x27;s");
  });

  // Owner, 4 Dec 2026: "Endorsed, manuscript locked" (240 px pill, the widest label) was cut. 240 + 2 × 16 px padding.
  it("gives the Status column room for the widest status pill (272 px)", () => {
    const cols = html({ students: [row()] }).match(/<col(?=[\s/>])[^>]*>/g) ?? [];
    expect(cols[4]).toContain("width:272px");
  });

  it("shows the residency flag with its reason, and the flag never blocks Open (BR-17, D-15)", () => {
    const out = html({ students: [row({ residency: { endDate: "2026-12-31", daysLeft: 28, warning: true } })] });
    expect(out).toContain('data-slot="flag"');
    expect(out).toContain(C2_TEXT.residency("2026-12-31", 28));
    expect(out).toMatch(/href="\/coordinator\/submission\/m1"[^>]*>Open</);
  });

  it("with no active Adviser, Add a Student is blocked with its reason (BR-18, FR-ACC-07)", () => {
    const out = html({ advisers: [] });
    expect(out).toContain('aria-disabled="true"');
    expect(out).toContain(C2_TEXT.noAdviser);
    expect(maroon(out).join("")).not.toContain("Add a Student");
  });

  it("marks a deactivated account, and the Flagged chip shows only flagged rows", () => {
    const students = [row({ isActive: false }), row({ thesisId: "t2", student: "Bea Santos (fake)", residency: { endDate: "2026-12-31", daysLeft: 28, warning: true } })];
    // The name shortens, never the pill (owner check, 4 Dec 2026: "Dea…").
    expect(html({ students })).toMatch(/data-slot="status-pill"[^>]*class="[^"]*\bshrink-0\b[^"]*"[^>]*>[\s\S]*?Deactivated/);
    const flagged = html({ students, filter: "flagged" });
    expect(flagged).toContain("Bea Santos (fake)");
    expect(flagged).not.toContain("Ana Reyes (fake)");
  });
});
