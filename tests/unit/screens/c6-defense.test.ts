// Task R7d.15 (design/screens/C6.md, FR-DEF-08 to FR-DEF-10, FR-WFL-06, FR-REV-13, BR-02, BR-12, BR-15, BR-18, BR-19,
// D-18, UX-008): the Coordinator defense screen. Not ready: "Close stage" is blocked with "A sheet is not verified.".
// Sheet check: Verify = matched, Return = mismatch with a reason. The verdict is read only.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("next/dynamic", () => ({ default: () => () => null }));
// A server render does not render the dialog portal: show the dialog titles in place.
vi.mock("@/components/patterns/dialog", async () => ({
  ...(await import("@/components/patterns/dialog/copy")),
  ConfirmDialog: (p: { title: string }) => createElement("div", { "data-stub": "dialog" }, p.title),
}));
const { DefenseView, C6_TEXT } = await import("@/app/coordinator/defense/[defenseId]/view");
type Props = Parameters<typeof DefenseView>[0];
type Sheet = Props["sheets"][number];

const ok = async () => ({});
const sheet = (over: Partial<Sheet> = {}): Sheet => ({
  entryId: "e1",
  memberId: "u1",
  name: "Ana Cruz (fake)",
  actionTaken: "approved",
  total: 88,
  hasScan: true,
  match: "pending",
  verifyBlocked: null,
  uploadBlocked: null,
  comments: [],
  ...over,
});
const base: Props = {
  base: "/coordinator/defense/a1",
  scheduleHref: "/coordinator/schedule",
  identity: { title: "A fake thesis title", student: "Bea Santos (fake)", degreeLevel: "masters" },
  milestone: "Proposal",
  attemptId: "a1",
  attemptNo: 1,
  milestoneId: "m1",
  when: new Date("2027-01-20T01:00:00Z"),
  room: "Room 204",
  form: "TDW 08",
  verdict: "approved",
  sheets: [sheet(), sheet({ entryId: null, memberId: "u2", name: "Rey Lim (fake)", actionTaken: null, total: null, hasScan: false, verifyBlocked: "The member has not saved the sheet yet.", uploadBlocked: "The member has not saved the sheet yet." })],
  selected: null,
  minutes: null,
  minutesBlocked: null,
  closed: false,
  closeBlocked: "A sheet is not verified.",
  certify: null,
  onVerifySheet: ok,
  onMinutes: ok,
  onClose: ok,
  onCertify: ok,
  onScanUrl: ok,
  onRequestScan: ok,
  onConfirmScan: ok,
};
const html = (p: Partial<Props> = {}) => renderToStaticMarkup(createElement(DefenseView, { ...base, ...p }));
const text = (out: string) => out.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const maroon = (out: string) => out.match(/<button[^>]*class="[^"]*\bbg-primary\b[^"]*"[^>]*>[\s\S]*?<\/button>/g) ?? [];
const button = (out: string, name: string) => (out.match(/<button[^>]*>[\s\S]*?<\/button>/g) ?? []).find((b) => text(b).trim() === name);

describe("C6 view (R7d.15)", () => {
  it("not ready: Close stage is blocked with the data layer's reason", () => {
    const out = html();
    expect(text(out)).toContain("A sheet is not verified.");
    expect(button(out, "Close stage")).toContain('aria-disabled="true"');
  });

  it("ready: Close stage is open and asks first", () => {
    const out = html({ closeBlocked: null });
    expect(button(out, "Close stage")).not.toContain('aria-disabled="true"');
    expect(out).toContain("Close the stage for Bea Santos (fake)?");
  });

  it("shows the identity line and the entry tracker for each member", () => {
    const t = text(html());
    expect(t).toContain("A fake thesis title");
    expect(t).toContain("Proposal Defense, attempt 1");
    expect(t).toContain("Room 204");
    expect(t).toContain("Rey Lim (fake)");
    expect(t).toContain("Not saved");
    expect(t).toContain("The member has not saved the sheet yet.");
  });

  it("checks a sheet on the inbox: the saved scores, then Verify and Return only (BR-12)", () => {
    const out = html();
    const t = text(out);
    expect(out).toContain('data-slot="inbox"');
    expect(t).toContain("TDW 08");
    expect(t).toContain("Action Taken Approved");
    expect(t).toContain("Total 88");
    expect(button(out, "Verify")).toBeDefined();
    expect(button(out, "Return")).toBeDefined();
    expect(out).toContain("Mark the TDW 08 scan of Ana Cruz (fake) as a match?");
    // BR-15: no grade.
    expect(t).not.toMatch(/grade/i);
  });

  it("offers no action on a verified sheet", () => {
    const out = html({ sheets: [sheet({ match: "matched", verifyBlocked: "This sheet is verified. It cannot change.", uploadBlocked: "This sheet is verified. It cannot change." })] });
    expect(button(out, "Verify")).toBeUndefined();
    expect(button(out, "Return")).toBeUndefined();
    expect(text(out)).toContain("Verified and locked");
  });

  it("keeps the verdict read only", () => {
    const out = html({ verdict: null });
    expect(text(out)).toContain("No verdict yet.");
    expect(text(out)).not.toContain("Record verdict");
  });

  it("takes the Minutes, or blocks them with the reason (BR-18)", () => {
    expect(button(html(), "Issue the Minutes")).not.toContain('aria-disabled="true"');
    const blocked = html({ minutesBlocked: "The Minutes follow a held defense." });
    expect(button(blocked, "Issue the Minutes")).toContain('aria-disabled="true"');
    const issued = html({ minutes: { body: "The panel asked for 2 changes.", issuedAt: new Date("2027-01-21T01:00:00Z") } });
    expect(text(issued)).toContain("The panel asked for 2 changes.");
    expect(button(issued, "Issue the Minutes")).toBeUndefined();
  });

  it("starts the Minutes box with the draft from the sheets (owner, 5 Dec 2026)", () => {
    const out = html({ sheets: [sheet({ comments: [{ section: "general_observations", body: "A fake remark." }] })] });
    const box = out.match(/<textarea[^>]*>([\s\S]*?)<\/textarea>/)?.[1] ?? "";
    expect(box).toContain("Verdict: Approved");
    expect(box).toContain("- General observations: A fake remark.");
    expect(text(out)).toContain("Draft from 1 of 1 sheets. Check it and edit it before you issue it.");
  });

  it("after the close: a done pill, the unlocked manuscript, then Certification (BR-07, FR-WFL-06)", () => {
    const out = html({ closed: true, closeBlocked: "The stage is closed.", certify: { blocked: null } });
    expect(text(out)).toContain(C6_TEXT.unlocked);
    expect(button(out, "Close stage")).toBeUndefined();
    expect(maroon(out).some((b) => text(b).includes("Record the Certification"))).toBe(true);
    expect(out).toContain("Record the Certification for Bea Santos (fake)?");
  });
});

// FR-DEF-08: a check result belongs to the scan that the Coordinator saw. A new upload needs a new check.
describe("the result of a sheet check (R7d.15)", () => {
  it("ends when a new scan of the same entry is uploaded", async () => {
    const { resultFor } = await import("@/app/coordinator/defense/[defenseId]/view");
    const done = { entryId: "e1", version: 0 };
    expect(resultFor(done, "e1", 0)).toBe(done);
    expect(resultFor(done, "e1", 1)).toBeNull();
    expect(resultFor(done, "e2", 0)).toBeNull();
    expect(resultFor(null, "e1", 0)).toBeNull();
  });
});
