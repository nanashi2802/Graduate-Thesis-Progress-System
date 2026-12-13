// Task R7a.5 (design/screens/S4.md, FR-SCH-02 to 05, FR-SCH-08, FR-DEF-01, BR-09, BR-18, UX-017, UX-035, UX-039,
// decisions R7a-b A, R7a-e A, R7a-f A): the S4 view.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
const { ScheduleView, S4_TEXT, proposalState } = await import("@/app/student/schedule/view");
type Props = Parameters<typeof ScheduleView>[0];

const at = (d: number, h: number) => new Date(Date.UTC(2027, 0, d, h - 8));
const ok = async () => ({ ok: true as const });
const base: Props = {
  slots: [],
  adviserHasSlots: false,
  nextBooking: null,
  requests: [],
  threads: [],
  log: [],
  defense: { block: "Locked until Gate 1b.", nextStep: "Your Adviser reads v2.", earliest: null, proposed: null, freeDays: [], formHref: "/forms/TDW-07.doc" },
  onRequest: ok,
  onTopic: ok,
  onPropose: ok,
};
const html = (p: Props) => renderToStaticMarkup(createElement(ScheduleView, p));

describe("S4 schedule view (R7a.5)", () => {
  it("first day: the spec texts for no booking and no open slots", () => {
    const out = html(base);
    expect(`${S4_TEXT.noBooking.title} ${S4_TEXT.noBooking.body}`).toBe("No consultation booked. Pick one of your Adviser's open slots.");
    expect(S4_TEXT.noSlots.title).toBe("Your Adviser has no open slots yet.");
    expect(out).toContain("No consultation booked.");
    expect(out).toContain(S4_TEXT.noSlots.title);
  });

  it("first day: each region after the first has a divider, and the empty regions use one framed empty state", () => {
    const out = html(base);
    expect(out.match(/<section[^>]*border-t/g)?.length).toBeGreaterThanOrEqual(4);
    // Next booking, Open slots and My requests are framed; the log sits in the queue-table frame.
    expect(out.match(/data-slot="empty-state"[^>]*border-dashed/g)).toHaveLength(3);
    expect(out).toContain(S4_TEXT.hint.openSlots);
  });

  it("has the two tabs of the spec: Consultations and Defense date (R7a-b A)", () => {
    const out = html(base);
    expect(out).toMatch(/role="tablist"/);
    expect(out).toMatch(/role="tab"[^>]*>Consultations/);
    expect(out).toMatch(/role="tab"[^>]*>Defense date/);
  });

  it("locks the defense date before Gate 1b: the reason, the next step, no calendar, no rule ID (BR-18, UX-017)", () => {
    const out = html(base);
    expect(out).toContain("Locked until Gate 1b.");
    expect(out).toContain("Your Adviser reads v2.");
    expect(out).not.toMatch(/role="grid"/);
    expect(out).not.toContain(S4_TEXT.hint.defense); // no calendar, so no highlighted day to choose
    expect(out).not.toMatch(/BR-\d/);
    expect(out).toContain("TDW 07");
  });

  // Owner, 13 Dec 2026 (D-37): the calendar replaces the list of periods.
  const open = { ...base.defense, block: null, nextStep: null, earliest: new Date("2027-01-12T00:00:00+08:00") };
  it("shows the common free days on the calendar and no list of periods (FR-SCH-08)", () => {
    const out = html({ ...base, defense: { ...open, freeDays: [{ day: "2027-01-19", times: ["09:00 to 12:00"] }] } });
    expect(out).toMatch(/role="grid"/);
    expect(out).toContain("Tuesday 19 January 2027, every member is free");
    expect(out.match(/<button[^>]*data-day="2027-01-20"[^>]*>/)![0]).toContain('aria-disabled="true"');
    expect(out).not.toContain("Periods with every member free");
  });

  it.each([
    ["no common day", []],
    ["only a day that is too early", [{ day: "2027-01-08", times: ["13:00 to 16:00"] }]],
  ])("with %s: the next step, no calendar, and Propose date is blocked (BR-18)", (_, freeDays) => {
    const out = html({ ...base, defense: { ...open, freeDays } });
    expect(out).toContain(S4_TEXT.noFreeDay);
    expect(out).not.toMatch(/role="grid"/);
    expect(out).toMatch(/aria-disabled="true"[^>]*>(?:(?!<\/button>)[\s\S])*Propose date/);
  });

  it("shows the meeting link only on the Student's own booking, never on an open slot (FR-SCH-03)", () => {
    const out = html({
      ...base,
      adviserHasSlots: true,
      slots: [{ id: "s1", startsAt: at(12, 9), endsAt: at(12, 10), mode: "online", place: null }],
      requests: [{ id: "b1", startsAt: at(14, 9), endsAt: at(14, 10), mode: "online", place: null, meetingLink: "https://meet.test/x", status: "confirmed", agenda: null }],
    });
    expect(out.match(/Meeting link/g)).toHaveLength(1);
    expect(out).toContain("Request this slot");
  });

  it("shows a returned date as Returned, not as Proposed", () => {
    const out = html({ ...base, defense: { ...base.defense, proposed: { date: "Mon 18 Jan 2027", state: "returned", confirmed: null } } });
    expect(out).toContain("Returned date:");
    expect(out).toMatch(/>\s*Returned\s*</);
    expect(out).not.toContain("Proposed date:");
    expect(out).not.toMatch(/>\s*Proposed\s*</);
  });

  it("a date waits for the Coordinator only in DATE_PROPOSED: after a Return it is returned", () => {
    expect(proposalState("DATE_PROPOSED", null)).toBe("proposed");
    for (const status of ["RETURNED", "DRAFT", "READY", "COMMITTEE_ENDORSED"]) expect(proposalState(status, null)).toBe("returned");
    expect(proposalState("DEFENSE_SCHEDULED", new Date())).toBe("confirmed");
    expect(proposalState("DEFENSE_CLOSED", new Date())).toBe("confirmed");
  });

  it("shows a declined request with one state word (R7a-f A), and a proposed date as pending", () => {
    const out = html({
      ...base,
      requests: [{ id: "b2", startsAt: at(14, 9), endsAt: at(14, 10), mode: "in_person", place: "Room 301", meetingLink: null, status: "declined", agenda: null }],
      defense: { ...base.defense, block: "A date is proposed already.", nextStep: null, proposed: { date: "Mon 18 Jan 2027", state: "proposed", confirmed: null } },
    });
    expect(out).toContain("Declined");
    expect(out).toMatch(/data-tone="pending"[^>]*>[^]*Proposed/);
  });

  it("puts the consultation log in the Consultations tab, with a topic form for an entry not confirmed (R7a-e A)", () => {
    const out = html({ ...base, log: [{ id: "e1", heldAt: at(5, 9), place: "Room 301", topic: null, confirmed: false }] });
    expect(out).toContain("Consultation log");
    expect(out).toContain("Save topic");
  });
});
