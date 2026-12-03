// Task R7c.4 (design/screens/P4.md, FR-DEF-05 to FR-DEF-07, BR-01, BR-10, BR-15, BR-17, BR-18, F2, F4, decisions
// R7c-a A, R7c-c A, D-11 A): the P4 view.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
const { PanelDefenseView, P4_TEXT } = await import("@/app/panel/defense/[defenseId]/view");
type Props = Parameters<typeof PanelDefenseView>[0];

const ok = async () => ({ ok: true as const });
const rows = [
  { id: "r1", code: "A1", name: "Problem statement", weight: 20, score: 18 },
  { id: "r2", code: "A2", name: "Method", weight: 30, score: 25 },
];
const member: Props = {
  identity: { title: "Edge scheduling", student: "Juan Dela Cruz", degreeLevel: "masters", milestone: "Proposal", when: "Mon 1 Feb 2027, 09:00 PHT", place: "Room 301" },
  status: "DEFENSE_SCHEDULED",
  isSubstitute: false,
  phase: "open",
  form: "TDW_08",
  rows,
  comments: {},
  actionTaken: "approved",
  blockedReason: undefined,
  sheets: { saved: 2, expected: 4 },
  manuscriptHref: null,
  verdict: null,
  onSave: ok,
  onRecord: ok,
  onMarkHeld: ok,
};
const seat = {
  members: [
    { name: "Dr. Ana Reyes", designation: "Lead Panel Member", total: 43, actionTaken: "approved" as const },
    { name: "Dr. Ben Cruz", total: null, actionTaken: null },
  ],
  canRecord: true,
  reason: undefined,
  recorded: null,
  closed: false,
  heldReason: "Record the verdict first.",
  updatedAt: new Date("2027-02-01T06:05:00Z"),
};
const html = (p: Props) => renderToStaticMarkup(createElement(PanelDefenseView, p));

describe("P4 view (R7c.4)", () => {
  it("before the start: 'Opens at the scheduled start.' with the date, and no form (BR-10)", () => {
    const out = html({ ...member, phase: "before" });
    expect(P4_TEXT.before).toBe("Opens at the scheduled start.");
    expect(out).toContain("Opens at the scheduled start.");
    expect(out).toContain("Mon 1 Feb 2027, 09:00 PHT");
    expect(out).not.toContain('data-slot="defense-form"');
  });

  it("the Verdict tab shows only to the verdict seat (P4 rules)", () => {
    expect(html(member)).not.toMatch(/role="tab"[^>]*>[^<]*Verdict/);
    const out = html({ ...member, verdict: seat });
    expect(out).toMatch(/role="tab"[^>]*>[^<]*My evaluation/);
    expect(out).toMatch(/role="tab"[^>]*>[^<]*Verdict/);
  });

  it("the verdict seat before the date: Record verdict blocked with the data layer's reason (BR-18)", () => {
    const out = html({ ...member, verdict: { ...seat, canRecord: false, reason: "The verdict is for the defense date or later." } });
    expect(out).toContain("The verdict is for the defense date or later.");
    expect(out).toMatch(/aria-disabled="true"[^>]*>[^<]*Record verdict/);
  });

  it("a missing sheet is a flag that never blocks Record verdict (F2, BR-17), and Mark the defense held stays for the seat", () => {
    const out = html({ ...member, verdict: seat });
    expect(out).toContain("1 sheet is not saved yet.");
    expect(out).not.toMatch(/aria-disabled="true"[^>]*>[^<]*Record verdict/);
    expect(out).toContain("Mark the defense held");
    expect(out).toContain("Record the verdict first.");
  });

  // R7d.4 (PR #100 review note, FR-DEF-07): "Updated" is the time of the last sheet save or verdict, not the render time.
  it("the verdict panel shows the last change time from the data, and no time before any change", () => {
    expect(html({ ...member, verdict: seat })).toContain("Updated 14:05 PHT");
    expect(html({ ...member, verdict: { ...seat, updatedAt: null } })).not.toContain("Updated");
  });

  it("scores are ink numbers: no grade word and no color on the total (F4, BR-15)", () => {
    const out = html({ ...member, verdict: seat });
    const total = out.match(/data-slot="sheet-total"[\s\S]*?<\/p>/)?.[0] ?? "";
    expect(total).toContain("43");
    expect(total).not.toMatch(/tone-|text-red|text-green/);
    expect(out).not.toMatch(/\b(Excellent|Very good|Passed|Failed|grade)\b/i);
  });

  it("Save stays blocked until an Action Taken is chosen (UX-P-07b, shared sheet R7c-c)", () => {
    expect(html({ ...member, actionTaken: null })).toMatch(/aria-disabled="true"[^>]*>[^<]*Save my evaluation/);
  });

  it("the Final: a Manuscript and comments tab that links to P2", () => {
    const out = html({ ...member, form: "TDW_13", identity: { ...member.identity, milestone: "Final" }, manuscriptHref: "/panel/pr/pr1" });
    expect(out).toMatch(/role="tab"[^>]*>[^<]*Manuscript and comments/);
    expect(out).toContain('href="/panel/pr/pr1"');
  });

  it("a substitute sees the substitute banner (D-11)", () => {
    expect(html({ ...member, isSubstitute: true })).toContain(P4_TEXT.substitute);
    expect(html(member)).not.toContain(P4_TEXT.substitute);
  });
});
