// Task R7d.7 (design/screens/C1.md, FR-TRK-04, FR-TRK-05, FR-TRK-06, BR-17, BR-18, UX-033, decision R3-a A):
// the Coordinator overview. First day: every count 0 and muted, and the empty queue names "Add faculty" as the one
// maroon action. Rule: a flag never blocks (BR-17).
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { C1_TEXT, CoordinatorDashboardView, kpiItems, type C1QueueItem, type C1Student } from "@/app/coordinator/dashboard/view";

type Props = Parameters<typeof CoordinatorDashboardView>[0];
const base = "/coordinator/dashboard";
const html = (p: Partial<Props>) =>
  renderToStaticMarkup(createElement(CoordinatorDashboardView, { queue: [], students: [], selected: "all", studentFilter: "all", base, ...p }));

const item = (over: Partial<C1QueueItem>): C1QueueItem => ({
  kind: "review_documents",
  thesisId: "t1",
  milestoneId: "m1",
  student: "Ana Reyes (fake)",
  milestone: "proposal",
  count: 1,
  form: null,
  attemptId: null,
  daysWaiting: 1,
  ...over,
});
const student = (over: Partial<C1Student>): C1Student => ({
  thesisId: "t1",
  student: "Ana Reyes (fake)",
  adviser: "Dr. Rosa Villanueva (fake)",
  milestone: "proposal",
  title: null,
  status: "DRAFT",
  targetDate: "2027-03-01",
  pacingFlag: false,
  residency: null,
  ...over,
});
const maroon = (out: string) => out.match(/<(a|button)[^>]*class="[^"]*\bbg-primary\b[^"]*"[^>]*>[\s\S]*?<\/(a|button)>/g) ?? [];

describe("C1 view (R7d.7)", () => {
  it("first day: six counts of 0, muted, and the empty queue names Add faculty as the one maroon action", () => {
    const out = html({});
    expect(out.match(/data-zero="true"/g)).toHaveLength(6);
    for (const label of ["All waiting", "Check scans", "Confirm dates", "Appoint committees", "Close defenses", "Check clearance"]) {
      expect(out).toContain(`${label}: 0 waiting`);
    }
    expect(out).toContain(C1_TEXT.emptyQueue.title);
    const m = maroon(out);
    expect(m).toHaveLength(1);
    expect(m[0]).toContain("Add faculty");
    expect(m[0]).toContain('href="/coordinator/users"');
    expect(out).toContain(C1_TEXT.noStudents.title);
  });

  // R7d.11 live check: faculty exist and nothing waits, so the queue names no step.
  it("with faculty, an empty queue says nothing waits and has no maroon action", () => {
    const out = html({ hasFaculty: true });
    expect(out).toContain(C1_TEXT.emptyQuiet.body);
    expect(out).not.toContain(C1_TEXT.emptyQueue.body);
    expect(maroon(out)).toHaveLength(0);
  });

  it("a flag never blocks (BR-17): a flagged Student's queue action stays a link, and the flag gives its reason", () => {
    const out = html({
      queue: [item({ kind: "appoint_committee", daysWaiting: 9 })],
      students: [student({ pacingFlag: true, residency: { endDate: "2027-01-31", warning: true, daysLeft: 20 } })],
    });
    expect(out).toMatch(/<a[^>]*href="\/coordinator\/committees\?thesis=t1"[^>]*>Appoint<\/a>/);
    expect(out).not.toMatch(/aria-disabled="true"[^>]*>[\s\S]{0,200}Appoint/);
    expect(out).toContain(C1_TEXT.pacing("2027-03-01"));
    expect(out).toContain(C1_TEXT.residency("2027-01-31", 20));
  });

  it("KPI cells: the count, the oldest age, late after 5 days (R3-a A), and All waiting counts every item", () => {
    const items = kpiItems([item({ daysWaiting: 6 }), item({ milestoneId: "m2", daysWaiting: 2 }), item({ kind: "confirm_date", milestoneId: "m3", daysWaiting: 5 })], "all", base);
    const by = Object.fromEntries(items.map((i) => [i.label, i]));
    expect(by["All waiting"]).toMatchObject({ count: 3, oldestDays: 6, late: true, selected: true, href: `${base}?q=all` });
    expect(by["Check scans"]).toMatchObject({ count: 2, oldestDays: 6, late: true, href: `${base}?q=scans` });
    expect(by["Confirm dates"]).toMatchObject({ count: 1, oldestDays: 5, late: false });
    expect(by["Check clearance"]).toMatchObject({ count: 0, oldestDays: null, late: false });
  });

  it("a click on a KPI cell filters the queue (?q=), and the cell is current", () => {
    const queue = [item({}), item({ kind: "confirm_date", milestoneId: "m3", student: "Bea Santos (fake)" })];
    const out = html({ queue, selected: "dates" });
    expect(out).toContain("Bea Santos (fake)");
    expect(out).not.toMatch(/Ana Reyes \(fake\)<\/span><\/td>/);
    expect(out).toMatch(/aria-current="true"[^>]*>[\s\S]*?Confirm dates/);
  });

  it("row actions name the step and open the right screen; the defense rows open C6", () => {
    const out = html({
      queue: [
        item({ count: 2 }),
        item({ kind: "confirm_date", milestoneId: "m2" }),
        item({ kind: "close_stage", milestoneId: "m3", attemptId: "d1" }),
        item({ kind: "clearance", milestoneId: "m4" }),
      ],
    });
    expect(out).toMatch(/href="\/coordinator\/documents\?thesis=t1"[^>]*>Check scan</);
    expect(out).toMatch(/href="\/coordinator\/schedule"[^>]*>Confirm date</);
    expect(out).toMatch(/href="\/coordinator\/defense\/d1"[^>]*>Open defense</);
    expect(out).toMatch(/href="\/coordinator\/clearance\?thesis=t1"[^>]*>Check item</);
    expect(out).toContain("2 scans");
  });

  it("a row with no screen shows its reason (BR-18)", () => {
    const out = html({ queue: [item({ kind: "final_approval", milestone: "final" })] });
    expect(out).toContain('aria-disabled="true"');
    expect(out).toContain(C1_TEXT.noFinalApprovalScreen);
  });

  it("the Students filter chips: Flagged shows only the flagged rows, and an empty filter says so", () => {
    const students = [student({}), student({ thesisId: "t2", student: "Carlo Mendoza (fake)", pacingFlag: true })];
    const flagged = html({ students, studentFilter: "flagged" });
    expect(flagged).toContain("Carlo Mendoza (fake)");
    expect(flagged).not.toContain("Ana Reyes (fake)");
    expect(flagged).toMatch(/aria-current="page"[^>]*>Flagged/);
    const none = html({ students: [student({})], studentFilter: "final" });
    expect(none).toContain(C1_TEXT.noMatch);
  });

  it("gives the Students Status column room for the widest status pill (272 px)", () => {
    const out = html({ students: [student({})] });
    const students = out.slice(out.lastIndexOf("<table"));
    expect((students.match(/<col(?=[\s/>])[^>]*>/g) ?? [])[3]).toContain("width:272px");
  });

  // D-16 A (owner, 4 Dec 2026).
  it("shows the form each queue item waits on, and the full thesis title in the name's tooltip (D-16, G5)", () => {
    const out = html({ queue: [item({ form: "TDW_07" }), item({ milestoneId: "m2", kind: "confirm_date" })], students: [student({ title: "A fake long thesis title (fake)" })] });
    expect(out).toMatch(/<th scope="col"[^>]*>[\s\S]*?Form/);
    expect(out).toContain(">TDW 07<");
    expect(out).toContain(">—<");
    expect(out).toContain("Thesis title: A fake long thesis title (fake)");
    expect(out).not.toMatch(/<td[^>]*>[^<]*A fake long thesis title/); // not a helper line (G4)
  });

  it("shows the status label, never the raw status value (UX-016)", () => {
    const out = html({ students: [student({ status: "DRAFT" })] });
    expect(out).not.toMatch(/>DRAFT</);
  });
});
