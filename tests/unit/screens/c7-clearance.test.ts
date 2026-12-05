// Task R7d.16 (design/screens/C7.md, FR-CLR-01 to FR-CLR-04, FR-WFL-07, FR-WFL-10, BR-02, BR-14, BR-18, BR-19, D-18):
// the Coordinator clearance screen. First day: the approved text. Rule: "Record cleared" is blocked with "A clearance
// item is incomplete.". Items are a task list with the outside chips; the evidence rows use the inbox record.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("next/dynamic", () => ({ default: () => () => null }));
vi.mock("@/components/patterns/dialog", async () => ({
  ...(await import("@/components/patterns/dialog/copy")),
  ConfirmDialog: (p: { title: string }) => createElement("div", { "data-stub": "dialog" }, p.title),
}));
const { ClearanceView, C7_TEXT } = await import("@/app/coordinator/clearance/view");
const { closeBlock, evidenceBlocks } = await import("@/app/coordinator/clearance/rows");
type Props = Parameters<typeof ClearanceView>[0];
type Detail = NonNullable<Props["detail"]>;
type Evidence = Detail["evidence"][number];

const ok = async () => ({});
const evidence = (over: Partial<Evidence> = {}): Evidence => ({
  kind: "final_copy",
  label: "Final copy received and matched to the approved manuscript",
  documentId: "d1",
  form: "FINAL_COPY",
  state: "locked_as_submitted",
  returnReason: null,
  itemDone: false,
  file: { id: "f1", name: "Final copy Bea (fake) v1.pdf", uploadedAt: new Date("2027-05-01T01:00:00Z"), by: "Bea Santos (fake)", sha256: "ab".repeat(32) },
  ...over,
});
const detail = (over: Partial<Detail> = {}): Detail => ({
  thesisId: "t1",
  student: "Bea Santos (fake)",
  milestoneId: "m3",
  cleared: false,
  offices: [
    { kind: "ipmo", value: "PASSED" },
    { kind: "rpo", value: "UNDER_EDITING" },
    { kind: "copyright", value: "NOT_APPLIED" },
  ],
  gate2Done: true,
  evidence: [evidence()],
  verifyBlocked: null,
  closeBlocked: "A clearance item is incomplete.",
  ...over,
});
const html = (p: Partial<Props> = {}) =>
  renderToStaticMarkup(
    createElement(ClearanceView, {
      base: "/coordinator/clearance",
      students: [{ thesisId: "t1", name: "Bea Santos (fake)", done: 3, total: 7, ageDays: 4, late: false, cleared: false }],
      detail: null,
      selected: null,
      onVerify: ok,
      onReview: ok,
      onSetOutside: ok,
      onClose: ok,
      onScanUrl: ok,
      ...p,
    }),
  );
const text = (out: string) => out.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const button = (out: string, name: string) => (out.match(/<button[^>]*>[\s\S]*?<\/button>/g) ?? []).find((b) => text(b).trim() === name);

describe("C7 list (R7d.16)", () => {
  it("first day: the approved empty text", () => {
    const out = html({ students: [] });
    expect(`${C7_TEXT.empty.title} ${C7_TEXT.empty.body}`).toBe("No Students in clearance. Students appear here at Milestone 3.");
    expect(out).toContain(C7_TEXT.empty.title);
    expect(out).toContain(C7_TEXT.empty.body);
  });

  it("lists each Student with the items done, the age and Check item", () => {
    const out = html();
    const t = text(out);
    expect(t).toContain("Bea Santos (fake)");
    expect(t).toContain("3 of 7");
    expect(t).toContain("4d");
    expect(out).toContain('href="/coordinator/clearance?thesis=t1"');
    expect(t).toContain("Check item");
  });
});

describe("C7 items of one Student (R7d.16)", () => {
  it("blocks Record cleared while an item is incomplete (BR-18)", () => {
    const out = html({ detail: detail() });
    expect(text(out)).toContain("A clearance item is incomplete.");
    expect(button(out, "Record cleared")).toContain('aria-disabled="true"');
    expect(closeBlock([{ done: true }, { done: false }], { ok: true })).toBe("A clearance item is incomplete.");
    expect(closeBlock([{ done: true }], { ok: false, reason: "Your role cannot make this change." })).toBe("Your role cannot make this change.");
    expect(closeBlock([{ done: true }], { ok: true })).toBeNull();
  });

  it("records Cleared only after it asks (BR-19)", () => {
    const out = html({ detail: detail({ closeBlocked: null }) });
    expect(button(out, "Record cleared")).not.toContain('aria-disabled="true"');
    expect(out).toContain("Record Bea Santos (fake) as Cleared?");
  });

  it("shows the outside offices with chips and selectors, and Gate 2", () => {
    const out = html({ detail: detail() });
    expect(out).toContain('aria-label="IPMO status"');
    expect(out).toContain('aria-label="RPO status"');
    expect(out).toContain('aria-label="Copyright status"');
    expect(text(out)).toContain("Gate 2 approved by the Final Panel");
    // No change yet: no Save button.
    expect(button(out, "Save")).toBeUndefined();
  });

  it("checks evidence on the inbox record, with the match check before Verify (FR-CLR-03)", () => {
    const out = html({ detail: detail() });
    expect(out).toContain('data-slot="inbox"');
    expect(text(out)).toContain("The final copy matches the approved manuscript");
    expect(text(out)).toContain("Check the final copy against the approved manuscript first.");
    expect(button(out, "Verify")).toContain('aria-disabled="true"');
    expect(button(out, "Return")).not.toContain('aria-disabled="true"');
    expect(out).toContain("abababab");
  });

  it("a cleared Student shows the achieved pill and no close button", () => {
    const out = html({ detail: detail({ cleared: true, closeBlocked: null, evidence: [evidence({ itemDone: true, state: "verified" })] }) });
    expect(text(out)).toContain("Cleared");
    expect(button(out, "Record cleared")).toBeUndefined();
    expect(button(out, "Verify")).toBeUndefined();
  });
});

describe("the evidence action reasons (BR-18, BR-19)", () => {
  const of = (e: Partial<Evidence>, gate: string | null = null, matches = true) => evidenceBlocks(evidence(e), gate, matches);

  it("names why Verify or Return is not possible", () => {
    expect(of({})).toEqual({ verify: null, return: null });
    expect(of({ documentId: null, file: null, state: "not_started" })).toEqual({
      verify: "The Student has not uploaded the evidence for this item yet.",
      return: "The Student has not uploaded the evidence for this item yet.",
    });
    expect(of({ state: "returned" })).toEqual({ verify: "The evidence is returned. The Student uploads a new scan.", return: "This scan is returned already." });
    expect(of({ state: "verified" })).toEqual({ verify: null, return: "A verified document cannot be returned." });
    expect(of({}, "Verify items after Gate 2 is approved.").verify).toBe("Verify items after Gate 2 is approved.");
    expect(of({}, null, false).verify).toBe("Check the final copy against the approved manuscript first.");
    expect(of({ kind: "journal_pub" }, null, false).verify).toBeNull();
  });
});

// FR-CLR-03: the match check is about one file. A newer file needs a new check.
describe("the final copy check (R7d.16)", () => {
  it("counts only for the file that was checked", async () => {
    const { matchChecked } = await import("@/app/coordinator/clearance/rows");
    expect(matchChecked("f1", { id: "f1" })).toBe(true);
    expect(matchChecked("f1", { id: "f2" })).toBe(false);
    expect(matchChecked(null, null)).toBe(false);
  });
});
