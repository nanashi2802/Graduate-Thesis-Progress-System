// Task R7a.1 (design/screens/S1.md, FR-TRK-01, FR-TRK-05, FR-WFL-12, G1, BR-17, BR-18, issue #83 item 1): the S1 view.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
const { DashboardView, S1_TEXT } = await import("@/app/student/dashboard/view");
const { TITLE_LOCKED } = await import("@/app/student/dashboard/title-editor");
type Props = Parameters<typeof DashboardView>[0];

const MAROON = /bg-primary text-primary-foreground/g;
const rename = async () => ({ ok: true as const });

const firstDay: Props = {
  record: true,
  identity: { title: "Edge scheduling for campus networks", degreeLevel: "masters", titleEditable: true },
  onRename: rename,
  docket: {
    current: 1,
    completed: [],
    milestone: "Proposal",
    status: "DRAFT",
    blocker: null,
    action: { label: "Open the manuscript", href: "/student/pr/p1", text: "Upload your manuscript, then mark it Ready for your Adviser." },
    processLink: true,
  },
  residency: null,
  keyDates: [],
  checklist: { label: "This milestone · Proposal", items: [] },
  adviser: { name: "Dr. Maria Santos", openComments: 0, anyComments: false, nextConsultation: null },
  defenseHref: null,
};
const html = (p: Props) => renderToStaticMarkup(createElement(DashboardView, p));

describe("S1 dashboard view (R7a.1)", () => {
  it("shows the first-day texts of the spec and the link to PROCESS", () => {
    const out = html(firstDay);
    expect(out).toContain(S1_TEXT.noDates);
    expect(S1_TEXT.noDates).toBe("No dates yet. Your defense date appears here after the Coordinator confirms it.");
    expect(out).toContain("No comments yet.");
    expect(out).toContain("See the whole process");
    expect(out).toContain("Step 1 of 4");
  });

  it("has one maroon button on the page: the Docket action (G1)", () => {
    expect(html(firstDay).match(MAROON)).toHaveLength(1);
    const waiting: Props = { ...firstDay, docket: { ...firstDay.docket, action: null, blocker: "Your Adviser reads v2. Your Adviser acts." } };
    expect(html(waiting).match(MAROON) ?? []).toHaveLength(0);
    expect(html(waiting)).toContain("Your Adviser reads v2.");
  });

  it("shows no outside-offices section and no codes or rule IDs (S1 rules, UX-016, UX-017)", () => {
    const out = html(firstDay);
    expect(out).not.toMatch(/Outside statuses|BR-\d|FR-[A-Z]+-\d|DRAFT/);
  });

  it("keeps Edit title while the manuscript is locked, blocked with its reason (R7a-d A, BR-18)", () => {
    const locked = html({ ...firstDay, identity: { ...firstDay.identity, titleEditable: false } });
    expect(locked).toContain("Edit title");
    expect(locked).toContain(TITLE_LOCKED);
    // Title lock option A (UX-P-07a): the same words as the server refusal (`students.ts` TITLE_LOCKED).
    expect(TITLE_LOCKED).toBe("The title is locked while the manuscript is locked. It opens when the defense closes.");
    expect(locked).toMatch(/aria-disabled="true"/);
  });

  it("shows the residency flag as information, never as a blocker (BR-17)", () => {
    const out = html({ ...firstDay, residency: "Your residency period ends on 2027-03-01, in 30 days." });
    expect(out).toContain('data-slot="flag"');
    expect(out).toContain("Nothing blocks this step.");
  });

  it("falls back to a plain title when the thesis has none (#83)", () => {
    expect(html({ ...firstDay, identity: { ...firstDay.identity, title: null } })).toContain(S1_TEXT.noTitle);
  });
});

// D-5 (UX-P-07a, FR-DOC-01, UX-031): the Docket form link is the endorsement form of the step, from process/steps.ts.
describe("S1 Docket form link (D-5)", () => {
  it("links TDW 07, 09 or 12 while the next action is to choose a date, and nothing at other times", async () => {
    const { docketFormLink } = await import("@/app/student/process/steps");
    expect(docketFormLink("proposal", "Choose a date")).toEqual({ href: "/forms/TDW-07.doc", label: "Download form TDW 07" });
    expect(docketFormLink("pre_final", "Choose a date")).toEqual({ href: "/forms/TDW-09.doc", label: "Download form TDW 09" });
    expect(docketFormLink("final", "Choose a date")).toEqual({ href: "/forms/TDW-12.doc", label: "Download form TDW 12" });
    expect(docketFormLink("proposal", "Open the manuscript")).toBeNull();
    expect(docketFormLink("final", null)).toBeNull();
  });

  it("shows the form link in the Docket, as a plain link and not a second maroon button (R7a.10, G1)", () => {
    const formLink = { href: "/forms/TDW-07.doc", label: "Download form TDW 07" };
    const out = html({ ...firstDay, docket: { ...firstDay.docket, action: { label: "Choose a date", href: "/student/schedule", text: "Pick a defense date." }, formLink } });
    expect(out).toContain('href="/forms/TDW-07.doc"');
    expect(out).toContain("Download form TDW 07");
    expect(out.match(MAROON)).toHaveLength(1);
    expect(html(firstDay)).not.toContain("Download form");
  });
});
