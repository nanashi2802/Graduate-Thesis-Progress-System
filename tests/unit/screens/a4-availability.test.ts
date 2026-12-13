// Task R7b.4 (design/screens/A4.md, FR-SCH-01, FR-SCH-02, FR-SCH-03, FR-SCH-07, G1, UX-039, decisions R7b-a A,
// R7b-c A): the A4 view.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
const { AvailabilityView, AVAILABILITY_TEXT: A4_TEXT } = await import("@/app/_components/availability");
type Props = Extract<Parameters<typeof AvailabilityView>[0], { role: "adviser" }>;

const saved = async () => ({ ok: true as const });
const at = (day: number, h = 9) => new Date(Date.UTC(2027, 0, day, h - 8));
const firstDay: Props = { role: "adviser", requests: [], slots: [], onDecide: saved, onSave: saved };
const html = (p: Props) => renderToStaticMarkup(createElement(AvailabilityView, p));
const request = { bookingId: "b1", student: "Juan Dela Cruz", startsAt: at(12), endsAt: at(12, 10), agenda: "Chapter 3 method" };
const slot = (over: Partial<Props["slots"][number]> = {}): Props["slots"][number] => ({ id: "s1", kind: "consultation", startsAt: at(14), endsAt: at(14, 10), mode: "online", meetingLink: "https://meet.example.test/abc", status: "available", student: null, ...over });

describe("A4 view (R7b.4)", () => {
  it("first day: the two approved empty-state texts", () => {
    const out = html(firstDay);
    expect(A4_TEXT.noRequests.title + " " + A4_TEXT.noRequests.body).toBe("No requests. Advisees request a consultation from your open slots.");
    expect(A4_TEXT.noSlots.title + " " + A4_TEXT.noSlots.body).toBe("No slots yet. Choose a day and add a time, so advisees can book.");
    expect(out).toContain("No requests.");
    expect(out).toContain("Advisees request a consultation from your open slots.");
    expect(out).toContain("No slots yet.");
    expect(out).toContain("Choose a day and add a time, so advisees can book.");
  });

  it("'Edit times' is the one maroon action of the page (G1)", () => {
    const out = html({ ...firstDay, requests: [request], slots: [slot()], today: at(6) });
    const maroon = out.match(/<button(?![^>]*data-day)[^>]*class="[^"]*\bbg-primary\b[^"]*"[^>]*>[\s\S]*?<\/button>/g) ?? [];
    expect(maroon).toHaveLength(1);
    expect(maroon[0]).toContain("Edit times");
  });

  it("Confirm and Decline have the same width, and neither is maroon", () => {
    const out = html({ ...firstDay, requests: [request] });
    const confirm = out.match(/<button[^>]*>(?:(?!<\/button>)[\s\S])*Confirm(?:(?!<\/button>)[\s\S])*<\/button>/)?.[0] ?? "";
    const decline = out.match(/<button[^>]*>(?:(?!<\/button>)[\s\S])*Decline(?:(?!<\/button>)[\s\S])*<\/button>/)?.[0] ?? "";
    const width = (b: string) => b.match(/\bw-(\d+|\[[^\]]+\])/)?.[0];
    expect(width(confirm)).toBeDefined();
    expect(width(confirm)).toBe(width(decline));
    expect(confirm).not.toMatch(/\bbg-primary\b/);
  });

  it("the requests name the Student, the slot and the agenda", () => {
    const out = html({ ...firstDay, requests: [request] });
    expect(out).toContain("Juan Dela Cruz");
    expect(out).toContain("Chapter 3 method");
  });

  it("one calendar with a Consultation and Defense switch, open on Consultation (FR-SCH-01, FR-SCH-07)", () => {
    const out = html({ ...firstDay, today: at(6), slots: [slot(), slot({ id: "s2", kind: "defense", startsAt: at(19), endsAt: at(19, 12) })] });
    expect(out.match(/role="grid"/g)).toHaveLength(1);
    expect(out).toMatch(/aria-pressed="true"[^>]*>Consultation</);
    expect(out).toMatch(/aria-pressed="false"[^>]*>Defense</);
    expect(out).toContain("Thursday 14 January 2027, you are available");
    expect(out).not.toContain("Tuesday 19 January 2027, you are available");
  });

  it("a busy day shows three times at most, a booked time with its Student and link, and the rest as a count (FR-SCH-03)", () => {
    const open = [8, 10, 11, 12].map((h) => slot({ id: `o${h}`, startsAt: at(14, h), endsAt: at(14, h + 1), mode: "in_person", meetingLink: null }));
    const booked = slot({ id: "b", startsAt: at(14, 15), endsAt: at(14, 16), status: "confirmed", student: "Maria Reyes" });
    const out = html({ ...firstDay, today: at(6), slots: [...open, booked] });
    expect(out.match(/data-slot="time-row"/g)).toHaveLength(3);
    expect(out).toContain("5 times, from 08:00 to 16:00");
    expect(out).toContain("+ 2 more");
    expect(out).toContain("Maria Reyes");
    expect(out).toContain("https://meet.example.test/abc");
    expect(out).not.toContain("12:00 to 13:00");
  });
});
