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
const firstDay: Props = { role: "adviser", requests: [], slots: [], onDecide: saved, onWithdraw: saved, onPublish: { consultation: saved, defense: saved } };
const html = (p: Props) => renderToStaticMarkup(createElement(AvailabilityView, p));
const request = { bookingId: "b1", student: "Juan Dela Cruz", startsAt: at(12), endsAt: at(12, 10), agenda: "Chapter 3 method" };
const slot = (over: Partial<Props["slots"][number]> = {}): Props["slots"][number] => ({ id: "s1", kind: "consultation", startsAt: at(14), endsAt: at(14, 10), mode: "online", meetingLink: "https://meet.example.test/abc", status: "available", student: null, ...over });

describe("A4 view (R7b.4)", () => {
  it("first day: the two approved empty-state texts", () => {
    const out = html(firstDay);
    expect(A4_TEXT.noRequests.title + " " + A4_TEXT.noRequests.body).toBe("No requests. Advisees request a consultation from your open slots.");
    expect(A4_TEXT.noSlots.title + " " + A4_TEXT.noSlots.body).toBe("No slots yet. Publish a slot so advisees can book.");
    expect(out).toContain("No requests.");
    expect(out).toContain("Advisees request a consultation from your open slots.");
    expect(out).toContain("No slots yet.");
    expect(out).toContain("Publish a slot so advisees can book.");
  });

  it("'Publish a slot' is the one maroon action of the page (G1)", () => {
    const out = html({ ...firstDay, requests: [request], slots: [slot()] });
    const maroon = out.match(/<button[^>]*class="[^"]*\bbg-primary\b[^"]*"[^>]*>[\s\S]*?<\/button>/g) ?? [];
    expect(maroon).toHaveLength(1);
    expect(maroon[0]).toContain("Publish a slot");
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

  it("my slots: the kind, the meeting link of the Adviser's own slot, and Remove only on an open slot (FR-SCH-03)", () => {
    const out = html({ ...firstDay, slots: [slot(), slot({ id: "s2", kind: "defense", status: "confirmed", student: "Maria Reyes", meetingLink: null, mode: "in_person" })] });
    expect(out).toContain("Consultation");
    expect(out).toContain("Defense");
    expect(out).toContain("https://meet.example.test/abc");
    expect((out.match(/>\s*Remove\s*</g) ?? []).length).toBe(1);
    expect(out).toContain("Maria Reyes");
  });
});
