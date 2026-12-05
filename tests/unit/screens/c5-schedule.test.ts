// Task R7d.14 (design/screens/C5.md, FR-DEF-03, FR-DEF-04, FR-DOC-08, FR-SCH-07, BR-09, BR-13, BR-17, BR-18, D-13,
// UX-028): the Coordinator schedule screen. First day: the approved text. Rule: "Confirm date" is blocked with the
// missing checklist item (SITEMAP §9). A member with no open slot shows "none".
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
const { ScheduleView, C5_TEXT } = await import("@/app/coordinator/schedule/view");
const { blockedReason, freeText } = await import("@/app/coordinator/schedule/rows");
type Props = Parameters<typeof ScheduleView>[0];
type Request = Props["requests"][number];
type Defense = Props["defenses"][number];

const ok = async () => ({});
const request = (over: Partial<Request> = {}): Request => ({
  id: "m1",
  student: "Bea Santos (fake)",
  milestone: "Proposal",
  proposedDate: "2027-02-10",
  ageDays: 3,
  late: false,
  members: [
    { name: "Ana Cruz (fake)", free: "9:00 AM to 12:00 PM, in person" },
    { name: "Rey Lim (fake)", free: null },
  ],
  checklist: [{ label: "TDW 03 submitted", done: true }],
  blocked: null,
  copiesDueDate: "2027-02-03",
  expectedCopies: 5,
  copiesLate: false,
  ...over,
});
const defense = (over: Partial<Defense> = {}): Defense => ({
  attemptId: "a1",
  student: "Dino Aquino (fake)",
  milestone: "Final",
  when: new Date("2027-01-20T01:00:00Z"),
  room: "Room 204",
  status: "held",
  copiesDueDate: "2027-01-13",
  expectedCopies: 5,
  receipt: null,
  copiesLate: true,
  ...over,
});
const html = (p: Partial<Props> = {}) =>
  renderToStaticMarkup(
    createElement(ScheduleView, {
      base: "/coordinator/schedule",
      defenseBase: "/coordinator/defense",
      requests: [request()],
      selected: null,
      defenses: [],
      onConfirm: ok,
      onReturn: ok,
      onRecordCopies: ok,
      onCheckCopies: ok,
      ...p,
    }),
  );
const maroon = (out: string) => out.match(/<button[^>]*class="[^"]*\bbg-primary\b[^"]*"[^>]*>[\s\S]*?<\/button>/g) ?? [];
const text = (out: string) => out.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("C5 view (R7d.14)", () => {
  it("first day: the approved empty text and no record", () => {
    const out = html({ requests: [] });
    expect(`${C5_TEXT.empty.title} ${C5_TEXT.empty.body}`).toBe("No date requests. Requests appear here after a Student proposes a date.");
    expect(out).toContain(C5_TEXT.empty.title);
    expect(out).toContain(C5_TEXT.empty.body);
    expect(out).not.toContain('data-slot="inbox"');
    expect(maroon(out)).toHaveLength(0);
  });

  it("shows the proposed date, each member's availability or none, the checklist and the copies due date", () => {
    const t = text(html());
    expect(t).toContain("Feb 10, 2027");
    expect(t).toContain("Ana Cruz (fake) 9:00 AM to 12:00 PM, in person");
    expect(t).toContain("Rey Lim (fake) none");
    expect(t).toContain("TDW 03 submitted");
    expect(t).toContain("5 printed copies are due Feb 3, 2027");
  });

  it("has a room field and 2 actions: Confirm date (the one maroon button) and Return", () => {
    const out = html();
    expect(text(out)).toContain("Room or meeting link");
    expect(maroon(out)).toHaveLength(1);
    expect(maroon(out)[0]).toContain("Confirm date");
    expect(out).toMatch(/<button[^>]*>(<[^>]+>|\s)*Return<\/button>/);
  });

  it("blocks Confirm date with the missing checklist item (BR-18)", () => {
    const reason = blockedReason([{ label: "TDW 03 submitted", done: true }, { label: "Every NDA verified", done: false }], { ok: false, reason: "x" });
    expect(reason).toBe("An item is missing: Every NDA verified.");
    const out = html({ requests: [request({ blocked: reason })] });
    expect(text(out)).toContain("An item is missing: Every NDA verified.");
    expect(out).toMatch(/<button[^>]*aria-disabled="true"[^>]*>[\s\S]{0,200}Confirm date/);
    // No missing item: the data layer's own reason.
    expect(blockedReason([], { ok: false, reason: "The date is too early." })).toBe("The date is too early.");
    expect(blockedReason([], { ok: true })).toBeNull();
  });

  it("flags late printed copies and never blocks (BR-17)", () => {
    const out = html({ requests: [request({ copiesLate: true })] });
    expect(text(out)).toContain("The printed copies are late. This does not block any step.");
    expect(maroon(out)[0]).not.toContain('aria-disabled="true"');
  });

  it("lists held and closed defenses with their copies and the defense page (UX-028)", () => {
    const out = html({
      defenses: [defense(), defense({ attemptId: "a2", status: "closed", copiesLate: false, receipt: { count: 5, receivedOn: "2027-01-12", result: "matched" } })],
    });
    const t = text(out);
    expect(t).toContain("Held");
    expect(t).toContain("Closed");
    expect(t).toContain("Late: not received");
    expect(t).toContain("5 on Jan 12, 2027, matched");
    expect(out).toContain('href="/coordinator/defense/a1"');
    // Only an open defense takes copies.
    expect(out.match(/>Printed copies<\/button>/g)).toHaveLength(1);
  });

  it("names a slot in Philippine time", () => {
    expect(freeText({ startsAt: new Date("2027-02-10T01:00:00Z"), endsAt: new Date("2027-02-10T04:00:00Z"), mode: "in_person" })).toBe("9:00 AM to 12:00 PM, in person");
    expect(freeText(null)).toBeNull();
  });
});
