// Task R7d.13 (design/screens/C4.md, FR-DOC-06, FR-DOC-07, FR-DOC-11, FR-WFL-10, BR-13, BR-14, BR-18, BR-19, D-12):
// the Coordinator documents screen. First day: the approved text. Rule: Verify asks once more with "Verify TDW 12 for
// <Student>? This locks the document." (BR-19). The record has 2 actions only: Verify and Return.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("next/dynamic", () => ({ default: () => () => null }));
// A server render does not render the dialog portal: show the dialog text in place.
vi.mock("@/components/patterns/dialog", async () => ({
  ...(await import("@/components/patterns/dialog/copy")),
  ConfirmDialog: (p: { title: string; body: string }) => createElement("div", { "data-stub": "dialog" }, `${p.title} ${p.body}`),
}));
const { DocumentsView, C4_TEXT } = await import("@/app/coordinator/documents/view");
const { outsideCells, toScan } = await import("@/app/coordinator/documents/inbox");
type Props = Parameters<typeof DocumentsView>[0];
type Scan = Props["scans"][number];

const ok = async () => ({});
const scan = (over: Partial<Scan> = {}): Scan => ({
  id: "d1",
  fileId: "f1",
  form: "TDW 12",
  name: "Final Defense Endorsement (fake)",
  student: "Dino Aquino (fake)",
  milestone: "Final",
  state: "locked_as_submitted",
  ageDays: 6,
  late: true,
  fileName: "TDW 12 Dino Aquino (fake) v1.pdf",
  uploadedAt: new Date("2027-01-09T13:14:00Z"),
  by: "Dino Aquino (fake)",
  sha256: "9f".repeat(32),
  ...over,
});
const html = (p: Partial<Props> = {}) =>
  renderToStaticMarkup(
    createElement(DocumentsView, {
      base: "/coordinator/documents",
      tab: "scans",
      scans: [scan()],
      selected: null,
      outside: [],
      students: [],
      history: null,
      onReview: ok,
      onSetOutside: ok,
      onScanUrl: ok,
      ...p,
    }),
  );
const maroon = (out: string) => out.match(/<button[^>]*class="[^"]*\bbg-primary\b[^"]*"[^>]*>[\s\S]*?<\/button>/g) ?? [];
// The visible text of the tab buttons.
const tabs = (out: string) => (out.match(/<button[^>]*role="tab"[\s\S]*?<\/button>/g) ?? []).map((t) => t.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());

describe("C4 view (R7d.13)", () => {
  it("first day: the approved empty text, a zero count and no record", () => {
    const out = html({ scans: [] });
    expect(`${C4_TEXT.empty.title} ${C4_TEXT.empty.body}`).toBe("No scans are waiting. New scans appear here when a Student uploads one.");
    expect(out).toContain(C4_TEXT.empty.title);
    expect(out).toContain(C4_TEXT.empty.body);
    expect(tabs(out)).toEqual(["Scans to check 0", "Outside offices", "All documents"]);
    expect(out).not.toContain('data-slot="inbox"');
    expect(maroon(out)).toHaveLength(0);
  });

  it("checking: 2 actions only, and Verify asks that this locks the document (BR-19)", () => {
    const out = html();
    expect(tabs(out)[0]).toBe("Scans to check 1");
    expect(out).toContain("Verify TDW 12 for Dino Aquino (fake)? This locks the document.");
    const m = maroon(out);
    expect(m).toHaveLength(1);
    expect(m[0]).toContain("Verify");
    expect(out).toMatch(/<button[^>]*>(<[^>]+>|\s)*Return<\/button>/);
    expect(out).not.toContain("Physical received");
    expect(out).toContain("9f9f9f");
    expect(out).toContain("Scan uploaded");
  });

  it("the oldest scan opens first, and ?scan= picks another one", () => {
    const scans = [scan(), scan({ id: "d2", fileId: "f2", form: "TDW_07", student: "Bea Santos (fake)", ageDays: 3, late: false })];
    expect(html({ scans })).toContain("Verify TDW 12 for Dino Aquino (fake)?");
    const second = html({ scans, selected: "d2" });
    expect(second).toContain("Verify TDW 07 for Bea Santos (fake)?");
    expect(second).toMatch(/<a[^>]*aria-current="true"[^>]*href="\/coordinator\/documents\?scan=d2"|<a[^>]*href="\/coordinator\/documents\?scan=d2"[^>]*aria-current="true"|<a[^>]*aria-current="true"[\s\S]*?Bea Santos/);
  });

  it("returned: the reason in quotes, the next step, and no actions (BR-13)", () => {
    const done = { kind: "returned" as const, scan: scan(), reason: "The Dean's signature is missing.", at: new Date("2027-01-12T02:02:00Z") };
    const out = html({ scans: [scan({ id: "d2", student: "Bea Santos (fake)" })], initialDone: done });
    expect(out).toContain("Returned to Dino Aquino (fake)");
    expect(out).toContain("“The Dean&#x27;s signature is missing.”");
    expect(out).toContain("Next: new scan from the Student");
    expect(maroon(out)).toHaveLength(0);
  });

  it("verified: the result says verified and locked, and no actions (BR-19)", () => {
    const done = { kind: "verified" as const, scan: scan(), at: new Date("2027-01-12T02:02:00Z") };
    const out = html({ scans: [], initialDone: done });
    expect(out).toContain("locked");
    expect(out).toContain("Jan 12, 2027");
    expect(maroon(out)).toHaveLength(0);
    // The record stays on the screen after the last scan leaves the list (UX-D-04).
    expect(out).toContain(done.scan.name);
  });

  it("a result gives way when the Coordinator opens another scan", () => {
    const done = { kind: "verified" as const, scan: scan(), at: new Date() };
    const out = html({ scans: [scan({ id: "d2", student: "Bea Santos (fake)" })], selected: "d2", initialDone: done });
    expect(out).toContain("Verify TDW 12 for Bea Santos (fake)?");
  });

  it("Outside offices: a selector for a current office, a value for a past one, and a blank cell for 'not yet' (BR-14)", () => {
    const outside = [
      {
        milestoneId: "m3",
        student: "Gio Tan (fake)",
        milestone: "Final",
        cells: outsideCells("final", { ethics: "APPROVED", ipmo: "NOT_SUBMITTED", rpo: "NOT_SUBMITTED", copyright: "NOT_APPLIED" }, { ethics: "NOT_SUBMITTED", ipmo: "PASSED", rpo: "UNDER_EDITING", copyright: "NOT_APPLIED" }),
      },
    ];
    const out = html({ tab: "outside", outside });
    expect(out).toContain('aria-label="IPMO, Gio Tan (fake)"');
    expect(out).toContain('aria-label="RPO, Gio Tan (fake)"');
    expect(out).toContain('aria-label="Copyright, Gio Tan (fake)"');
    expect(out).not.toContain('aria-label="Ethics, Gio Tan (fake)"');
    expect(out).toContain("Approved");
  });

  it("All documents: pick a Student, then read each record with its state history (FR-DOC-11)", () => {
    const students = [{ thesisId: "t1", name: "Dino Aquino (fake)" }];
    expect(html({ tab: "all", students })).toContain('href="/coordinator/documents?tab=all&amp;thesis=t1"');
    const history = {
      thesisId: "t1",
      student: "Dino Aquino (fake)",
      rows: [{ id: "d9", form: "TDW_07", name: "Proposal endorsement (fake)", milestone: "Proposal", state: "returned" as const, files: 1, events: ["Scan uploaded → Returned · The date is missing."] }],
    };
    const out = html({ tab: "all", students, history });
    expect(out).toContain("Proposal endorsement (fake)");
    expect(out).toContain("The date is missing.");
  });
});

describe("C4 data mapping (R7d.13)", () => {
  const row = {
    documentId: "d1",
    fileId: "f1",
    versionNo: 2,
    formCode: "TDW_12" as const,
    label: "Final Defense Endorsement (fake)",
    state: "locked_as_submitted" as const,
    thesisId: "t1",
    studentName: "Dino Aquino (fake)",
    milestone: "pre_final" as const,
    uploadedAt: new Date("2027-01-01T00:00:00Z"),
    uploadedByName: "Dino Aquino (fake)",
    sha256: "a".repeat(64),
    mimeType: "image/jpeg",
  };

  it("counts the days waiting, and says late only after 5 days (R3-a A)", () => {
    expect(toScan(row, new Date("2027-01-06T01:00:00Z"))).toMatchObject({ ageDays: 5, late: false, milestone: "Pre-Final" });
    expect(toScan(row, new Date("2027-01-07T00:00:00Z"))).toMatchObject({ ageDays: 6, late: true });
  });

  it("names a document with no template item by its form", () => {
    expect(toScan({ ...row, formCode: "OR", label: null }, new Date("2027-01-02T00:00:00Z"))).toMatchObject({ form: "Official receipt", name: "Official receipt" });
  });

  it("builds a file name from the form, the Student, the version and the type", () => {
    expect(toScan(row, new Date("2027-01-02T00:00:00Z")).fileName).toBe("TDW 12 Dino Aquino (fake) v2.jpg");
  });

  it("shows an office only from the milestone that reads it", () => {
    const none = { ethics: "NOT_SUBMITTED", ipmo: "NOT_SUBMITTED", rpo: "NOT_SUBMITTED", copyright: "NOT_APPLIED" } as const;
    expect(outsideCells("proposal", none, none)).toEqual({ ethics: { current: true, value: "NOT_SUBMITTED" }, ipmo: null, rpo: null, copyright: null });
    expect(outsideCells("pre_final", { ...none, ethics: "APPROVED" }, none)).toEqual({ ethics: { current: false, value: "APPROVED" }, ipmo: { current: true, value: "NOT_SUBMITTED" }, rpo: null, copyright: null });
    // A past office that never started stays blank.
    expect(outsideCells("final", none, none).ethics).toBeNull();
    expect(outsideCells("final", none, none)).toMatchObject({ ipmo: { current: true }, rpo: { current: true }, copyright: { current: true } });
  });
});

// The C1 queue opens C4 with `?thesis=`: the record starts on the scan of that Student (R7d.21).
describe("C4 first record (R7d.21)", () => {
  const two = [scan(), scan({ id: "d2", fileId: "f2", student: "Ella Reyes (fake)", ageDays: 1, late: false })];
  const record = (out: string) => out.slice(out.indexOf('data-region="record"'));

  it("opens the first scan of the asked Student, and the oldest scan when none is asked", () => {
    expect(record(html({ scans: two, first: "d2" }))).toContain("Ella Reyes (fake)");
    expect(record(html({ scans: two }))).toContain("Dino Aquino (fake)");
  });

  it("lets a chosen scan win over the asked Student", () => {
    expect(record(html({ scans: two, first: "d2", selected: "d1" }))).toContain("Dino Aquino (fake)");
  });
});
