// Task R7a.4 (design/screens/S3.md, FR-DOC-01 to 05, FR-DOC-09, FR-DOC-11, FR-DOC-12, BR-19, G2, G4, UX-016, UX-020): the S3 view.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DocumentsView, S3_TEXT, type DocRow } from "@/app/student/documents/view";
type Props = Parameters<typeof DocumentsView>[0];

const row = (over: Partial<DocRow> = {}): DocRow => ({
  id: "r1",
  formCode: "TDW_07",
  label: "Request for Proposal Defense",
  state: "not_started",
  paperSigners: null,
  downloadHref: "/forms/TDW-07.doc",
  upload: { kind: "student" },
  returnReason: null,
  ...over,
});
const base: Props = {
  identity: { title: "Edge scheduling", degreeLevel: "masters", milestone: "Proposal" },
  rows: [row(), row({ id: "r2", formCode: "TDW_08", label: "Proposal Defense Evaluation" })],
  completed: [],
  advising: [],
  renderUpload: (r) => createElement("button", { type: "button", "data-upload": "id" in r ? r.id : r.formCode }, r.state === "returned" ? "Upload new scan" : "Upload scan"),
};
const html = (p: Props) => renderToStaticMarkup(createElement(DocumentsView, p));

describe("S3 documents view (R7a.4)", () => {
  it("first day: every row shows Not started and Download form", () => {
    const out = html(base);
    expect(out.match(/Not started/g)).toHaveLength(2);
    expect(out.match(/>Download form</g)).toHaveLength(2);
    expect(out).toContain("This milestone · Proposal");
  });

  it("locks an uploaded scan: Upload scan is blocked with the BR-19 reason", () => {
    const out = html({ ...base, rows: [row({ state: "locked_as_submitted" })] });
    expect(S3_TEXT.locked).toBe("Locked. A replacement needs a Return.");
    expect(out).toContain(S3_TEXT.locked);
    expect(out).toMatch(/aria-disabled="true"[^>]*>[^<]*Upload scan/);
    expect(out).not.toContain("data-upload");
  });

  // The lock reason and the upload message are wider than a button. In the old flex row they moved the buttons left.
  it("keeps the buttons of each row in the same 2 fixed columns, in every state", () => {
    const states = ["not_started", "locked_as_submitted", "verified", "returned"] as const;
    const out = html({ ...base, rows: states.map((state) => row({ id: state, state })) });
    const grids = out.match(/data-slot="row-actions" class="[^"]*"/g) ?? [];
    expect(grids).toHaveLength(states.length);
    for (const g of grids) expect(g).toContain("grid-cols-[repeat(2,var(--row-action-w))]");
  });

  it("shows a Returned reason word for word and the Upload new scan action", () => {
    const out = html({ ...base, rows: [row({ state: "returned", returnReason: "Page 2 is cut off. Scan it again." })] });
    expect(out).toContain("Page 2 is cut off. Scan it again.");
    expect(out).toContain("Upload new scan");
  });

  it("shows a record the Student does not upload as a read-only row, with no upload control", () => {
    const out = html({ ...base, rows: [row({ formCode: "TDW_06", label: "Appointment form", upload: { kind: "other", who: "Coordinator" } })] });
    expect(out).toContain(S3_TEXT.appointment);
    expect(out).not.toContain("data-upload");
    expect(out).not.toMatch(/aria-disabled="true"/);
  });

  it("says who acts next on an evaluation sheet, with no Not started stamp (issue #132, BR-18)", () => {
    const out = html({ ...base, rows: [row({ formCode: "TDW_08", label: "Proposal Evaluation Sheet", upload: { kind: "other", who: "Coordinator" } })] });
    expect(out).toContain(S3_TEXT.sheets);
    expect(out).not.toContain("Not started");
  });

  it("gives each advising copy a Download form link (FR-DOC-12, issue #132)", () => {
    const out = html({ ...base, advising: (["TDW_01", "TDW_04", "TDW_02"] as const).map((f) => ({ formCode: f, label: f, state: "not_started" as const })) });
    for (const n of ["01", "04", "02"]) expect(out).toContain(`href="/forms/TDW-${n}"`);
  });

  it("puts earlier milestones in a closed group, and no codes or helper line in the header (G4, UX-016)", () => {
    const out = html({ ...base, completed: [{ label: "Proposal", rows: [row({ state: "verified" })] }] });
    expect(out).toContain("Completed milestones");
    expect(out).toMatch(/aria-expanded="false"/);
    expect(out).not.toMatch(/TDW_|NOT_STARTED|Upload a scan of each signed form/);
  });

  it("gives each row of this milestone an anchor, so S6 can link to it", () => {
    const out = html({ ...base, rows: [row({ id: "e1", formCode: "CONFERENCE_CERT", label: "Conference presentation certification", downloadHref: null })] });
    expect(out).toMatch(/id="doc-conference_cert"[^>]*>Conference presentation certification/);
  });
});

// D-3 (UX-P-07a, FR-DOC-07, FR-DOC-11, BR-13): the Return reason word for word and the History tab, from documentHistory.
describe("S3 history from documentHistory (D-3)", () => {
  const at = (d: Date) => d.toISOString();
  const ev = (fromState: string, toState: string, n: number, reason: string | null = null) => ({ fromState, toState, reason, createdAt: new Date(Date.UTC(2027, 0, n)) });

  it("joins an upload into one line and names who verifies or returns", async () => {
    const { historyEvents } = await import("@/app/student/documents/history");
    const out = historyEvents([ev("prepared", "scan_uploaded", 4), ev("scan_uploaded", "locked_as_submitted", 4), ev("locked_as_submitted", "returned", 6, "Sign page 2.")], at);
    expect(out).toEqual([
      { at: at(new Date(Date.UTC(2027, 0, 4))), text: "Scan uploaded. Locked as submitted.", reason: null },
      { at: at(new Date(Date.UTC(2027, 0, 6))), text: "Returned by the Coordinator.", reason: "Sign page 2." },
    ]);
  });

  it("gives the last Return reason only while the record is Returned", async () => {
    const { lastReturnReason } = await import("@/app/student/documents/history");
    const events = [ev("locked_as_submitted", "returned", 1, "Old reason."), ev("returned", "scan_uploaded", 2), ev("scan_uploaded", "locked_as_submitted", 2), ev("locked_as_submitted", "returned", 3, "New reason.")];
    expect(lastReturnReason("returned", events)).toBe("New reason.");
    expect(lastReturnReason("verified", events)).toBeNull();
  });

  it("shows the reason under a Returned row", () => {
    const out = html({ ...base, rows: [row({ state: "returned", returnReason: "The date is missing." })] });
    expect(out).toContain("The date is missing.");
  });

  it("has a History tab with each event and its reason, and the first-day text with no events (R7a.10, R7a-b A)", () => {
    const entry = { id: "d1", formCode: "TDW_07", label: "Request for Proposal Defense", events: [{ at: "6 Jan 2027", text: "Returned by the Coordinator.", reason: "Sign page 2." }] };
    const out = html({ ...base, history: [entry] });
    expect(out).toMatch(/role="tab"[^>]*>[^<]*History/);
    expect(out).toContain("Returned by the Coordinator.");
    expect(out).toContain("Sign page 2.");
    expect(html({ ...base, history: [] })).toContain(S3_TEXT.noHistory.title);
    expect(html(base)).not.toContain('role="tab"');
  });
  it("gives each document with a guide an info button named after it (FR-DOC-01)", () => {
    const out = html({ ...base, advising: [{ formCode: "TDW_02", label: "Advising Contract", state: "not_started" }] });
    expect(out).toContain('aria-label="About TDW 07, Request for Proposal Defense"');
    expect(out).toContain('aria-label="About TDW 08, Proposal Defense Evaluation"');
    expect(out).toContain('aria-label="About TDW 02, Advising Contract"');
    // A code with no guide shows no button.
    expect(html({ ...base, rows: [row({ formCode: "MINUTES", label: "Minutes" })] })).not.toContain('aria-label="About');
  });
});
