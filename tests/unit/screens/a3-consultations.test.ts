// Task R7b.3 (design/screens/A3.md, FR-SCH-05, FR-SCH-06, BR-16, BR-18, G4, UX-021, D-8, decision R7b-e A): the A3 view.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
const { ConsultationsView, A3_TEXT } = await import("@/app/adviser/consultations/view");
type Props = Parameters<typeof ConsultationsView>[0];
type Advisee = Props["advisees"][number];

const saved = async () => ({ ok: true as const });
const at = (day: number, h = 9) => new Date(Date.UTC(2027, 0, day, h - 8));
const entry = (over: Partial<Advisee["phases"][number]["entries"][number]> = {}) => ({ id: "e1", heldAt: at(5), place: "Room 301", topic: "Methods", recommendations: null, confirmed: false, ...over });
const advisee = (id: string, over: Partial<Advisee> = {}): Advisee => ({
  thesisId: id,
  student: `Student ${id}`,
  current: "proposal",
  phases: [{ milestoneId: `m-${id}`, code: "proposal", status: "DRAFT", entries: [], tdw03: { state: "not_started", requiredItemId: "item-1" } }],
  toLog: [],
  lastMeeting: null,
  nextMeeting: null,
  ...over,
});
const base: Props = { advisees: [advisee("a")], selected: "a", onDraft: saved, onConfirm: saved, renderUpload: () => createElement("button", { type: "button" }, "Upload scan") };
const html = (p: Props) => renderToStaticMarkup(createElement(ConsultationsView, p));

describe("A3 view (R7b.3)", () => {
  it("first day: the approved empty-state text, and no page subtitle (G4)", () => {
    const out = html(base);
    expect(A3_TEXT.noLog.title + " " + A3_TEXT.noLog.body).toBe("No consultations yet. Entries appear here after each booked consultation.");
    expect(out).toContain("No consultations yet.");
    expect(out).toContain("Entries appear here after each booked consultation.");
    expect(out).not.toContain("There is no minimum count.");
  });

  it("an entry with no topic: Confirm entry is blocked with its reason (FR-SCH-05, BR-18)", () => {
    const out = html({ ...base, advisees: [advisee("a", { phases: [{ ...advisee("a").phases[0]!, entries: [entry({ topic: null })] }] })] });
    expect(A3_TEXT.needTopic).toBe("The Student adds the topic first.");
    expect(out).toContain("The Student adds the topic first.");
    expect(out).toMatch(/aria-disabled="true"[^>]*>[^<]*Confirm entry/);
    const withTopic = html({ ...base, advisees: [advisee("a", { phases: [{ ...advisee("a").phases[0]!, entries: [entry()] }] })] });
    expect(withTopic).not.toContain("The Student adds the topic first.");
  });

  it("one advisee: no picker and no overview; the page opens on that log", () => {
    const out = html(base);
    expect(out).not.toContain("All advisees");
    expect(out).toContain('aria-label="Consultation log of Student a"');
  });

  it("more advisees: name chips with All advisees first, and the overview table (R7b-e A)", () => {
    const out = html({ ...base, advisees: [advisee("a"), advisee("b")], selected: null });
    expect(out).toContain('aria-label="Advisees"');
    expect(out.indexOf("All advisees")).toBeLessThan(out.indexOf("Student a"));
    expect(out).toContain("Entries to confirm");
    expect(out).toContain('href="?student=b"');
  });

  // R7b.7 live check: with the time, the table was wider than its box at 1280 px and cut the TDW 03 column.
  it("overview: the last meeting is a date with no time; the next meeting keeps its time", () => {
    const out = html({ ...base, advisees: [advisee("a", { lastMeeting: at(5), nextMeeting: at(12) }), advisee("b")], selected: null });
    expect(out).toContain("5 Jan 2027");
    expect(out).not.toContain("5 Jan 2027, 09:00 PHT");
    expect(out).toContain("12 Jan 2027, 09:00 PHT");
  });

  it("more than 8 advisees: a select in place of the chips (R7b-e fallback)", () => {
    const many = Array.from({ length: 9 }, (_, i) => advisee(String(i)));
    const out = html({ ...base, advisees: many, selected: null });
    expect(out).toContain("<select");
    expect(out).not.toContain('aria-label="Advisees"'); // No chips; the overview rows still open each log.
  });

  it("a confirmed entry shows its recommendations in the Topics cell (§10.7)", () => {
    const out = html({ ...base, advisees: [advisee("a", { phases: [{ ...advisee("a").phases[0]!, entries: [entry({ confirmed: true, recommendations: "Add the sample size." })] }] })] });
    expect(out).toContain("Recommendations: Add the sample size.");
  });

  it("the TDW 03 card: stamp, Download form, Upload scan, and the date-confirmation note; PHT, not PST (UX-021)", () => {
    const out = html(base);
    expect(out).toContain('data-slot="document-stamp"');
    expect(out).toContain("Download form");
    expect(out).toContain("Upload scan");
    expect(out).toContain(A3_TEXT.beforeDate);
    expect(out).not.toContain("PST");
  });

  it("phase tabs: an earlier phase is read only and a later phase is locked", () => {
    const pre = { milestoneId: "m-a2", code: "pre_final" as const, status: "DRAFT" as const, entries: [], tdw03: { state: "not_started" as const, requiredItemId: "item-2" } };
    const old = { ...advisee("a").phases[0]!, status: "CERTIFIED" as const, entries: [entry({ id: "e9", topic: null })], tdw03: { state: "verified" as const, requiredItemId: "item-1" } };
    const out = html({ ...base, advisees: [advisee("a", { current: "pre_final", phases: [old, pre] })] });
    expect(out).toContain('role="tablist"');
    expect(out).toContain("Final");
    expect(out).toContain(A3_TEXT.later("Final"));
    expect(out).toContain(A3_TEXT.readOnly);
    // The old phase's entry has no confirm form: it is read only.
    expect(out).not.toContain("Confirm entry");
  });
});
