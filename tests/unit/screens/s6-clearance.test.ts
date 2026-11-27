// Task R7a.7 (design/screens/S6.md, FR-CLR-01, FR-CLR-02, BR-21, data addition D-2, decision R7a-c A): the S6 view.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ClearanceView, S6_TEXT, type ClearanceItemView } from "@/app/student/clearance/view";
type Props = Parameters<typeof ClearanceView>[0];

const items: ClearanceItemView[] = [
  { kind: "ipmo", label: "IPMO check passed", done: false, stamp: { kind: "outside", outside: "ipmo", value: "UNDER_REVIEW" }, evidence: null },
  { kind: "gate_2", label: "Gate 2 approved by the Final Panel", done: true, stamp: { kind: "status", tone: "done", label: "Done" }, evidence: null },
  { kind: "conference_cert", label: "Conference presentation certification", done: false, stamp: { kind: "document", form: "CONFERENCE_CERT", state: "returned" }, evidence: { state: "returned", returnReason: "The certificate has no date." } },
  { kind: "journal_pub", label: "Journal publication copy or acceptance", done: false, stamp: { kind: "document", form: "JOURNAL_PUB", state: "not_started" }, evidence: { state: "not_started", returnReason: null } },
];
const open: Props = { identity: { title: "Edge scheduling", degreeLevel: "doctoral" }, open: true, cleared: false, items, documentsHref: "/student/documents" };
const html = (p: Props) => renderToStaticMarkup(createElement(ClearanceView, p));

describe("S6 clearance view (R7a.7)", () => {
  it("before Milestone 3: the first-day text and no items", () => {
    const out = html({ ...open, open: false, items: [] });
    expect(S6_TEXT.closed.title).toBe("Clearance opens after the Final Defense.");
    expect(out).toContain(S6_TEXT.closed.title);
    expect(out).not.toContain("IPMO");
  });

  it("gives the Student no verify control: the Coordinator verifies each item", () => {
    const out = html(open);
    expect(out).not.toMatch(/>\s*Verify\b/);
    expect(out).not.toMatch(/<button[^>]*>[^<]*(Verify|Mark done)/);
    expect(out).toContain(S6_TEXT.coordinatorVerifies);
  });

  it("shows each item with its outside chip or document stamp (D-2) and the Return reason word for word", () => {
    const out = html(open);
    expect(out).toContain('data-slot="outside-chip"');
    expect(out).toContain('data-slot="document-stamp"');
    expect(out).toContain("The certificate has no date.");
  });

  it("links an item that needs evidence to its row on S3 (R7a-c A), and no upload control on S6", () => {
    const out = html(open);
    expect(out.match(/href="\/student\/documents#/g)?.length).toBe(2);
    expect(out).not.toMatch(/type="file"/);
  });

  // UX-P-07a (owner question, 28 Nov 2026): "Upload evidence" opens S3 at the row of that evidence form.
  it("links each evidence item to its own row on S3", () => {
    const out = html(open);
    expect(out).toContain('href="/student/documents#doc-conference_cert"');
    expect(out).toContain('href="/student/documents#doc-journal_pub"');
  });

  it("shows the achieved pill when the thesis is Cleared", () => {
    const out = html({ ...open, cleared: true, items: items.map((i) => ({ ...i, done: true })) });
    expect(out).toMatch(/data-tone="achieved"[^>]*>[^]*Cleared/);
  });
});
