// R7d.14 to R7d.16 (design/screens/C5.md, C6.md, C7.md): the shared inbox, composer, verdict and confirm words take
// records that are not a document scan: a date request (C5), an evaluation sheet (C6) and an evidence scan (C7).
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
const { InboxList, InboxRecord } = await import("@/components/patterns/inbox");
const { ReturnComposer } = await import("@/components/patterns/return-composer");
const { Verdict } = await import("@/components/patterns/verdict");
const { confirmCopy } = await import("@/components/patterns/dialog/copy");

const noop = async () => {};

describe("inbox records that are not documents (C5, C6)", () => {
  it("lists a date request with its detail line and no document stamp", () => {
    const out = renderToStaticMarkup(
      createElement(InboxList, { label: "Date requests", items: [{ id: "m1", href: "?m=m1", student: "Bea Santos (fake)", ageDays: 3, late: false, detail: "Proposed Feb 10, 2027", milestone: "Proposal" }], empty: "none" }),
    );
    expect(out).toContain("Proposed Feb 10, 2027");
    expect(out).toContain("3d");
    expect(out).not.toContain('data-slot="document-stamp"');
  });

  it("shows no age when the record has none", () => {
    const out = renderToStaticMarkup(
      createElement(InboxList, { label: "Sheets", items: [{ id: "e1", href: "?sheet=e1", student: "Ana Cruz (fake)", form: "TDW_08", state: "locked_as_submitted", milestone: "Proposal" }], empty: "none" }),
    );
    expect(out).not.toContain("waiting");
    expect(out).toContain("TDW 08");
  });

  it("builds a record with facts only: no stamp, no state bar, no file details", () => {
    const out = renderToStaticMarkup(
      createElement(InboxRecord, { name: "Proposal Defense", student: "Bea Santos (fake)", milestone: "Proposal", facts: createElement("p", null, "Room field") }),
    );
    expect(out).toContain("Room field");
    expect(out).not.toContain('data-slot="document-stamp"');
    expect(out).not.toContain("SHA-256");
    expect(out).not.toContain("<ol");
  });

  it("puts an extra field above the reason of a Return (C5: the purpose, BR-13)", () => {
    const out = renderToStaticMarkup(createElement(ReturnComposer, { onSend: noop, onCancel: () => {}, placeholder: "x" }, createElement("span", null, "PURPOSE FIELD")));
    expect(out.indexOf("PURPOSE FIELD")).toBeGreaterThan(-1);
    expect(out.indexOf("PURPOSE FIELD")).toBeLessThan(out.indexOf("Reason for return"));
  });
});

describe("read-only verdict (C6)", () => {
  const members = [{ name: "Ana Cruz (fake)", total: 88, actionTaken: "approved" as const, differs: false }];
  const render = (recorded: "approved" | null) =>
    renderToStaticMarkup(createElement(Verdict, { members, canRecord: false, readOnly: true, recorded, updatedAt: null, onRefresh: () => {}, onRecord: noop }));

  it("says that no verdict is recorded, with no done stamp, no control and no Refresh", () => {
    const out = render(null);
    expect(out).toContain("No verdict yet. The Lead Panel Member or the Panel Chair records it on or after the defense date.");
    expect(out).not.toContain('data-slot="verdict-stamp"');
    expect(out).not.toContain("<select");
    expect(out).not.toContain("<button");
  });

  it("shows the recorded verdict as a stamp", () => {
    expect(render("approved")).toContain("Recorded verdict: Approved");
    expect(render("approved")).toContain('data-slot="verdict-stamp"');
  });
});

describe("confirm words of the permanent actions left to R7d (BR-19)", () => {
  it("names the Student and what stays", () => {
    const all = [
      confirmCopy({ kind: "issueMinutes", student: "Bea (fake)" }),
      confirmCopy({ kind: "certify", student: "Bea (fake)" }),
      confirmCopy({ kind: "clearanceItem", item: "Final copy", student: "Bea (fake)" }),
      confirmCopy({ kind: "recordCleared", student: "Bea (fake)" }),
    ];
    expect(all.map((c) => c.confirmLabel)).toEqual(["Issue the Minutes", "Record the Certification", "Verify", "Record cleared"]);
    for (const c of all) {
      expect(c.title).toContain("Bea (fake)");
      expect(c.body).toMatch(/cannot/);
    }
  });
});

// BR-18, BR-19: a verified evidence document cannot be returned. Return keeps its place and shows the reason (C7).
describe("blocked Return (C7)", () => {
  it("shows the reason and keeps both actions", async () => {
    const { InboxActions } = await import("@/components/patterns/inbox");
    const out = renderToStaticMarkup(createElement(InboxActions, { primaryLabel: "Verify", onPrimary: () => {}, onReturn: () => {}, returnBlocked: "A verified document cannot be returned." }));
    expect(out).toContain("A verified document cannot be returned.");
    expect(out).toMatch(/<button[^>]*aria-disabled="true"[^>]*>[\s\S]{0,300}?Return/);
    expect(out).toContain("Verify");
  });
});
