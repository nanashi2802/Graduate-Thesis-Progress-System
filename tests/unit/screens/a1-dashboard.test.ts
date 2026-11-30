// Task R7b.1 (design/screens/A1.md, FR-TRK-02, FR-TRK-06, FR-REV-09, FR-WFL-11, BR-17, BR-18, UX-014, UX-035, D-7):
// the A1 view.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
const { AdviserDashboardView, A1_TEXT } = await import("@/app/adviser/dashboard/view");
type Props = Parameters<typeof AdviserDashboardView>[0];

const saved = async () => ({ ok: true as const });
const firstDay: Props = { queue: [], advisees: [], adviseeLimitFlag: false, onApprove: saved };
const html = (p: Props) => renderToStaticMarkup(createElement(AdviserDashboardView, p));

const advisee = {
  thesisId: "t1",
  student: "Juan Dela Cruz",
  milestone: "proposal" as const,
  status: "DRAFT" as const,
  prId: "pr1",
  attemptId: null,
  pacingFlag: false,
  openComments: 3,
  defenseDate: null,
  nextConsultation: new Date(Date.UTC(2027, 0, 8, 1)),
};
const item = (over: Partial<Props["queue"][number]> = {}): Props["queue"][number] => ({
  id: "q1",
  kind: "gate_1a",
  student: "Juan Dela Cruz",
  milestone: "proposal",
  daysWaiting: 2,
  prId: "pr1",
  milestoneId: "m1",
  ...over,
});

describe("A1 view (R7b.1)", () => {
  it("first day: the two approved empty-state texts (UX-035)", () => {
    const out = html(firstDay);
    expect(A1_TEXT.noQueue.title + " " + A1_TEXT.noQueue.body).toBe("No requests are waiting. Requests appear here when an advisee marks a version Ready.");
    expect(A1_TEXT.noAdvisees.title + " " + A1_TEXT.noAdvisees.body).toBe("No advisees yet. The Coordinator assigns advisees when they make a Student account.");
    expect(out).toContain("No requests are waiting.");
    expect(out).toContain("Requests appear here when an advisee marks a version Ready.");
    expect(out).toContain("No advisees yet.");
    expect(out).toContain("The Coordinator assigns advisees when they make a Student account.");
    expect(out).not.toContain("Nothing waits for you.");
  });

  it("a late item is amber (pending) with a word, never red (A1 states, F5)", () => {
    const late = html({ ...firstDay, queue: [item({ daysWaiting: 9 })] });
    expect(late).toMatch(/text-tone-pending-fg[^>]*>[^<]*9 days/);
    expect(late).toContain("late");
    expect(late).not.toMatch(/text-destructive|tone-returned|text-red/);
    const fresh = html({ ...firstDay, queue: [item({ daysWaiting: 2 })] });
    expect(fresh).not.toMatch(/text-tone-pending-fg[^>]*>[^<]*2 days/);
  });

  it("a flag never blocks: the limit and pacing flags show, and every action stays open (BR-17)", () => {
    const out = html({ ...firstDay, adviseeLimitFlag: true, queue: [item()], advisees: [{ ...advisee, pacingFlag: true }] });
    expect(out).toContain('data-slot="flag"');
    expect(out).toContain("advisee limit");
    expect(out).toContain("past the target date");
    expect(out).not.toContain('aria-disabled="true"');
    expect(out).toContain('href="/adviser/pr/pr1"');
    expect(out).not.toMatch(/BR-\d|FR-/); // No rule ID in the text (UX-017).
  });

  it("each queue row has one action, and a gate row shows its gate tag", () => {
    const out = html({ ...firstDay, queue: [item(), item({ id: "q2", kind: "consultation_request", milestone: null, prId: null, milestoneId: null })] });
    expect(out).toContain("Gate 1a");
    expect(out).toContain("Open the review");
    expect(out).toContain('href="/adviser/availability"');
  });

  it("data gathering shows its approve control after CERTIFIED (FR-WFL-11), and TDW 03 shows the upload slot", () => {
    const out = html({ ...firstDay, queue: [item({ kind: "data_gathering" }), item({ id: "q3", kind: "tdw03", upload: createElement("p", null, "scan uploader") })] });
    expect(out).toContain("Approve data gathering");
    expect(out).toContain("scan uploader");
  });

  it("every row action sits in the one Action column at the right, after Waiting (UX-P-07b feedback)", () => {
    const out = html({ ...firstDay, queue: [item({ id: "q3", kind: "tdw03", daysWaiting: 4, upload: createElement("p", null, "scan uploader") })] });
    expect(out.indexOf("scan uploader")).toBeGreaterThan(out.indexOf("4 days"));
    expect(out.indexOf("scan uploader")).toBeGreaterThan(out.indexOf("Upload the signed TDW 03"));
  });

  it("an advisee row: the full stepper, the pill and two facts; the defense date replaces the comments (D-7)", () => {
    const out = html({ ...firstDay, advisees: [advisee] });
    expect(out).toContain('data-slot="stepper"');
    expect(out).toContain('data-slot="status-pill"');
    expect(out).toContain("3 open comments");
    expect(out).toContain("Next consultation");
    const set = html({ ...firstDay, advisees: [{ ...advisee, status: "DEFENSE_SCHEDULED", defenseDate: new Date(Date.UTC(2027, 1, 1, 1)), attemptId: "a1" }] });
    expect(set).toContain("Defense");
    expect(set).not.toContain("open comments");
    expect(set).toContain('href="/adviser/defense/a1"');
  });

  it("uses no old component: no FlagBanner text and no rule IDs (UX-014)", () => {
    const out = html({ ...firstDay, adviseeLimitFlag: true });
    expect(out).not.toContain("This is information only (BR-17)");
  });
});
