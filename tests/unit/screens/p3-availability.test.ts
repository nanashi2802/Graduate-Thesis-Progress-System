// Task R7c.3 (design/screens/P3.md, FR-SCH-07, G1, G4, decisions R7b-c A, R7c-b A): P3 on the shared availability view
// with the Panel Member role: defense slots only, no requests, no kind field.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
const { AvailabilityView, AVAILABILITY_TEXT } = await import("@/app/_components/availability");
type Props = Parameters<typeof AvailabilityView>[0];

const saved = async () => ({ ok: true as const });
const at = (day: number, h = 9) => new Date(Date.UTC(2027, 0, day, h - 8));
const firstDay: Props = { role: "panel_member", slots: [], onSave: saved };
const html = (p: Props) => renderToStaticMarkup(createElement(AvailabilityView, p));
const slot = { id: "s1", kind: "defense" as const, startsAt: at(14), endsAt: at(14, 12), mode: "in_person" as const, meetingLink: null, status: "available" as const, student: null };

describe("P3 view (R7c.3)", () => {
  it("first day: the approved empty-state text, and no requests region", () => {
    const out = html(firstDay);
    expect(AVAILABILITY_TEXT.panelNoSlots.title + " " + AVAILABILITY_TEXT.panelNoSlots.body).toBe("No slots yet. Publish your defense availability so the Coordinator can set dates.");
    expect(out).toContain("Publish your defense availability so the Coordinator can set dates.");
    expect(out).not.toContain("Requests");
    expect(out).not.toContain("Consultation");
  });

  it("defense times only, and Edit times is the one maroon action (G1)", () => {
    const out = html({ ...firstDay, slots: [slot], today: at(6) });
    const maroon = out.match(/<button(?![^>]*data-day)[^>]*class="[^"]*\bbg-primary\b[^"]*"[^>]*>[\s\S]*?<\/button>/g) ?? [];
    expect(maroon).toHaveLength(1);
    expect(maroon[0]).toContain("Edit times");
    expect(out).not.toContain("aria-pressed");
  });

  it("shows the defense slots on a calendar, with the slots of the next day (FR-SCH-07)", () => {
    const out = html({ ...firstDay, slots: [slot], today: at(6) });
    expect(out).toMatch(/role="grid"/);
    expect(out).toContain("Thursday 14 January 2027, you are available");
    expect(out).toMatch(/<td[^>]*aria-selected="true"[^>]*>\s*<button[^>]*data-day="2027-01-14"/);
    expect(out).toContain("1 time, from 09:00 to 12:00");
  });

  it("opens on today with no slot, and says so", () => {
    const out = html({ ...firstDay, today: at(6) });
    expect(out).toMatch(/<td[^>]*aria-selected="true"[^>]*>\s*<button[^>]*data-day="2027-01-06"/);
    expect(out).toContain("No times on this day.");
    expect(out).toContain("Add a time");
  });

  it("a past day has no button", () => {
    expect(html({ ...firstDay, today: at(6), initialDay: "2027-01-04" })).not.toMatch(/Add a time|Edit times/);
  });
});
