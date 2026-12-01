// Task R7c.1 (design/screens/P1.md, FR-TRK-03, FR-REV-09, BR-08, BR-17, BR-18, BR-21, UX-021, UX-028, D-9 B, D-10 A):
// the P1 view.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
const { PanelDashboardView, P1_TEXT, queueOrder } = await import("@/app/panel/dashboard/view");
type Props = Parameters<typeof PanelDashboardView>[0];
type Row = Props["assignments"][number];

const at = (day: number, h = 9) => new Date(Date.UTC(2027, 0, day, h - 8));
const row = (over: Partial<Row> = {}): Row => ({
  milestoneId: "m1",
  student: "Juan Dela Cruz",
  milestone: "proposal",
  status: "COMMITTEE_APPOINTED",
  designation: "lead_panel_member",
  isSubstitute: false,
  prId: "pr1",
  attemptId: null,
  access: { open: true },
  actionRequired: null,
  defense: null,
  ...over,
});
const html = (p: Props) => renderToStaticMarkup(createElement(PanelDashboardView, p));

describe("P1 view (R7c.1)", () => {
  it("first day: the approved empty-state text", () => {
    const out = html({ assignments: [] });
    expect(P1_TEXT.none.title + " " + P1_TEXT.none.body).toBe("No assignments yet. The Coordinator appoints Panel Members after Gate 1a.");
    expect(out).toContain("No assignments yet.");
    expect(out).toContain("The Coordinator appoints Panel Members after Gate 1a.");
  });

  it("access locked: the locked pill text, and the manuscript link blocked with the data layer's reason (BR-08, BR-18)", () => {
    const out = html({ assignments: [row({ access: { open: false, ended: false, reason: "Record the appointment form first." } })] });
    expect(P1_TEXT.locked).toBe("Locked until the appointment form and your NDA are recorded.");
    expect(out).toContain(P1_TEXT.locked);
    expect(out).toContain("Record the appointment form first.");
    expect(out).toMatch(/aria-disabled="true"[^>]*>[^<]*Open the manuscript/);
    expect(out).not.toContain('href="/panel/pr/pr1"');
  });

  it("access ended (BR-21): a locked pill that says so", () => {
    const out = html({ assignments: [row({ access: { open: false, ended: true, reason: "Access to the manuscript has ended." } })] });
    expect(out).toContain(P1_TEXT.ended);
    expect(out).not.toContain(P1_TEXT.locked);
    // The pill gives the reason once; no blocked manuscript button repeats it.
    expect(out.split(P1_TEXT.ended).length - 1).toBe(1);
  });

  it("the queue: one action for each row with the gate tag, ordered by the defense date, then the name (D-9 B)", () => {
    const rows = [
      row({ milestoneId: "a", student: "Zed", actionRequired: "Review the commit and endorse it (Gate 1b)." }),
      row({ milestoneId: "b", student: "Ana", actionRequired: "Save your evaluation sheet.", attemptId: "att1", status: "DEFENSE_SCHEDULED", defense: { startsAt: at(20), roomOrLink: "Room 2", status: "scheduled" } }),
      row({ milestoneId: "c", student: "Ben", actionRequired: "Record the verdict.", attemptId: "att2", status: "DEFENSE_SCHEDULED", defense: { startsAt: at(10), roomOrLink: null, status: "scheduled" } }),
    ];
    expect(queueOrder(rows).map((r) => r.student)).toEqual(["Ben", "Ana", "Zed"]);
    const out = html({ assignments: rows });
    expect(out).toContain("Gate 1b");
    expect(out).toContain('href="/panel/pr/pr1"');
    expect(out).toContain('href="/panel/defense/att1"');
    expect(out).not.toContain("Waiting");
  });

  it("the defense date stays after the close, as held (UX-028, D-10 A), in PHT (UX-021)", () => {
    const out = html({ assignments: [row({ status: "CLOSED", attemptId: "att1", defense: { startsAt: at(5), roomOrLink: "Room 2", status: "closed" } })] });
    expect(out).toContain("Defense held");
    expect(out).toContain("PHT");
    expect(out).not.toContain("Not scheduled");
    expect(out).not.toContain("PST");
  });

  it("a substitute shows the word on the row", () => {
    expect(html({ assignments: [row({ isSubstitute: true, designation: "none" })] })).toContain("Substitute");
  });
});
