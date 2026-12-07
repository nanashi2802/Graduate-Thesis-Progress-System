// Task R7d.17 (design/screens/C3.md, FR-CMT-01 to FR-CMT-04, BR-08, BR-17, BR-18, UX-017): the appointment board.
// First day: the approved text. Rule: a declined seat shows `returned` and "Needs a replacement".
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("@/app/student/documents/actions", () => ({ requestScan: vi.fn(), requestAdvisingCopy: vi.fn(), confirmScan: vi.fn() }));
// A server render does not render the sheet portal: show the sheet in place when it is open or deep linked.
vi.mock("@/components/patterns/side-sheet", () => ({
  SideSheet: (p: { title: string; children: ReactNode; footer?: ReactNode }) => createElement("aside", null, createElement("h2", null, p.title), p.children, p.footer),
  SheetClose: () => null,
  SCRIM: "",
}));
const { CommitteesView, C3_TEXT } = await import("@/app/coordinator/committees/view");
type Props = Parameters<typeof CommitteesView>[0];
type Row = Props["rows"][number];

const ok = async () => ({});
const seat = (over: Partial<Row["seats"][number]> = {}): Row["seats"][number] => ({ id: "s1", memberUserId: "u1", name: "Ana Cruz (fake)", designation: "lead_panel_member", status: "proposed", ndaLinked: false, ...over });
const row = (over: Partial<Row> = {}): Row => ({
  id: "m1",
  thesisId: "t1",
  student: "Bea Santos (fake)",
  adviser: "Rey Lim (fake)",
  milestone: "proposal",
  committeeId: "c1",
  required: 2,
  seats: [seat()],
  formLinked: false,
  uploadItems: null,
  appointed: false,
  advanced: false,
  appointBlocked: "The number of seats does not match the size for the degree level.",
  advanceBlocked: null,
  proposeBlocked: null,
  adviserFlag: null,
  ...over,
});
const html = (p: Partial<Props> = {}) =>
  renderToStaticMarkup(
    createElement(CommitteesView, {
      rows: [row()],
      pool: [{ id: "p1", name: "Lea Ramos (fake)", seats: 3, freeSlots: 2 }],
      selected: null,
      onPropose: ok,
      onAnswer: ok,
      onRemove: ok,
      onAppoint: ok,
      onAdvance: ok,
      ...p,
    }),
  );
const text = (out: string) => out.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const button = (out: string, name: string) => (out.match(/<button[^>]*>[\s\S]*?<\/button>/g) ?? [])// A pending button holds its 2 labels, and a row button also names its record: match the start.
  .find((b) => text(b).trim().startsWith(name));

describe("C3 board (R7d.17)", () => {
  it("first day: the approved empty text", () => {
    const out = html({ rows: [] });
    expect(`${C3_TEXT.empty.title} ${C3_TEXT.empty.body}`).toBe("No committees to appoint. Students appear here after Gate 1a.");
    expect(out).toContain(C3_TEXT.empty.title);
    expect(out).toContain(C3_TEXT.empty.body);
  });

  it("lists each Student with the seats filled, the paper state and Appoint", () => {
    const t = text(html());
    expect(t).toContain("Bea Santos (fake)");
    expect(t).toContain("1 of 2");
    expect(t).toContain("Form not uploaded");
    expect(button(html(), "Appoint")).toBeDefined();
  });

  it("lets the board cells wrap on a narrow screen, so no text is cut", () => {
    const out = html({ rows: [row({ seats: [seat({ status: "declined" })] })] });
    const cell = out.match(/<span data-slot="seats" class="([^"]*)"/)?.[1] ?? "";
    expect(cell).toContain("flex-wrap");
    expect(out).toContain('class="font-mono text-[0.8rem] whitespace-nowrap tabular-nums"');
    // A pill cannot wrap: the board uses plain text, and both cells wrap inside the table cell.
    for (const slot of ["seats", "student"]) expect(out.match(new RegExp(`<span data-slot="${slot}" class="([^"]*)"`))?.[1]).toContain("whitespace-normal");
    expect(out).toContain('<span class="font-medium text-tone-returned-fg">Needs a replacement</span>');
  });

  it("keeps an appointed committee in a second list, with View", () => {
    const out = html({ rows: [row({ appointed: true, advanced: true, formLinked: true })] });
    expect(text(out)).toContain("Appointed committees");
    expect(button(out, "View")).toBeDefined();
    expect(out).toContain(C3_TEXT.empty.title);
  });
});

describe("C3 appoint sheet (R7d.17)", () => {
  const open = (over: Partial<Row> = {}) => html({ rows: [row(over)], selected: "t1" });

  it("a declined seat shows returned and Needs a replacement", () => {
    const out = open({ seats: [seat({ status: "declined" })] });
    expect(out).toContain('data-tone="returned"');
    expect(text(out)).toContain("Needs a replacement");
    // The seats are full again: the history seat asks for nothing.
    const replaced = open({ seats: [seat({ status: "declined" }), seat({ id: "s2", status: "accepted" }), seat({ id: "s3", status: "accepted" })] });
    expect(text(replaced)).not.toContain("Needs a replacement");
  });

  it("records an answer for a proposed seat, and shows workload and availability (FR-CMT-02)", () => {
    const out = open();
    expect(button(out, "Accepted")).toBeDefined();
    expect(button(out, "Declined")).toBeDefined();
    expect(text(out)).toContain("Lea Ramos (fake) · 3 seats · 2 free defense slots");
  });

  it("offers Remove seat on a proposed and an accepted seat, not on a declined seat (owner, 7 Dec 2026)", () => {
    const out = open({ seats: [seat(), seat({ id: "s2", name: "Ben Dela Cruz (fake)", status: "accepted" }), seat({ id: "s3", name: "Cy Reyes (fake)", status: "declined" })] });
    // One button for each seat that can leave: the proposed one and the accepted one.
    const removes = (out.match(/<button[^>]*>[\s\S]*?<\/button>/g) ?? []).map((x) => text(x).trim()).filter((x) => x.startsWith(C3_TEXT.remove));
    expect(removes).toHaveLength(2);
    expect(removes.join("|")).toMatch(/Ana Cruz[\s\S]*Ben Dela Cruz/);
    expect(removes.join("|")).not.toContain("Cy Reyes");
    expect(text(out)).toContain("Declined or removed");
  });

  it("offers no Remove seat after the appointment", () => {
    expect(button(open({ appointed: true, seats: [seat({ status: "accepted" })] }), C3_TEXT.remove)).toBeUndefined();
  });

  it("blocks Propose a seat on a full committee and shows the reason (BR-18)", () => {
    const reason = "All seats are filled. Remove a seat to propose another member.";
    const full = open({ proposeBlocked: reason, seats: [seat({ status: "accepted" }), seat({ id: "s2", status: "accepted" })] });
    expect(button(full, "Propose a seat")).toContain('aria-disabled="true"');
    expect(text(full)).toContain(reason);
    expect(button(open(), "Propose a seat")).not.toContain('aria-disabled="true"');
  });

  it("blocks Mark appointed with the data layer's reason (BR-18)", () => {
    const out = open();
    expect(button(out, "Mark appointed")).toContain('aria-disabled="true"');
    expect(text(out)).toContain("The number of seats does not match the size for the degree level.");
    expect(button(open({ appointBlocked: null }), "Mark appointed")).not.toContain('aria-disabled="true"');
  });

  it("shows each paper as Verified once recorded, with no Link step (FR-CMT-04, issue #132)", () => {
    const none = open();
    expect(text(none).match(/Not started/g)).toHaveLength(2);
    expect(none).not.toMatch(/>\s*Link /);
    const done = open({ formLinked: true, seats: [seat({ ndaLinked: true }), seat({ id: "s2", status: "declined" })] });
    expect(text(done).match(/Verified/g)).toHaveLength(2);
    expect(text(done)).toContain(C3_TEXT.noNda);
    expect(text(open({ milestone: "final" }))).toContain("TDW 11");
  });

  it("with no scan yet, the Coordinator confirms the paper and uploads (FR-CMT-04, FR-DOC-06, issue #132)", () => {
    const out = open({ uploadItems: { form: "i6", nda: "i5" } });
    expect(button(out, "Upload TDW 06 scan")).toBeDefined();
    expect(button(out, "Upload NDA of Ana Cruz (fake)")).toBeDefined();
    // One file input for each NDA: the member is part of the id.
    expect(out).toContain('id="scan-i5-u1"');
    // The upload is the Verify: each upload asks for the confirmation first.
    expect(out.match(/<input type="checkbox" required=""/g)).toHaveLength(2);
    expect(text(out)).toContain("The scan matches the signed paper.");
    // A recorded paper offers no upload.
    expect(button(open({ uploadItems: { form: "i6", nda: "i5" }, formLinked: true }), "Upload TDW 06 scan")).toBeUndefined();
  });

  it("shows the advisee flag only when it exists, and no rule ID (BR-17, UX-017)", () => {
    expect(open()).not.toContain('data-slot="flag"');
    const flagged = open({ adviserFlag: "Rey Lim (fake) advises 6 active Students, over the advisee limit." });
    expect(flagged).toContain('data-slot="flag"');
    expect(text(flagged)).not.toMatch(/\b(BR|FR|NFR|INV)-/);
  });

  it("after the appointment, offers the milestone move only while it is needed", () => {
    const out = open({ appointed: true, appointBlocked: "The committee is already appointed.", advanceBlocked: "Verify the NDA first.", proposeBlocked: "The committee is already appointed." });
    expect(button(out, "Mark appointed")).toBeUndefined();
    expect(button(out, "Move to Committee appointed")).toContain('aria-disabled="true"');
    expect(button(out, "Accepted")).toBeUndefined();
  });
});
