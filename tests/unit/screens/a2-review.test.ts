// Task R7b.2 (design/screens/A2.md, FR-REV-04, FR-WFL-03, FR-WFL-04, FR-WFL-05, FR-WFL-07, BR-05, BR-07, BR-18, F3,
// UX-030, D-4b, decision R7b-b A): the A2 view.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
const { ReviewView, REVIEW_TEXT: A2_TEXT, reviewChecks: a2Checks } = await import("@/app/_components/review-view");
type Props = Parameters<typeof ReviewView>[0];

const ok = async () => ({ ok: true as const });
const commit = { id: "c1", ordinal: 1, sha256: "a1b2c3d4e5f6", uploadedAt: new Date(Date.UTC(2027, 0, 4, 1)), uploader: "Juan Dela Cruz", changeNote: null };
const thread = (over: Record<string, unknown> = {}) => ({
  id: "t1",
  commitOrdinal: 1,
  author: "Adviser",
  context: "iteration" as const,
  state: "OPEN" as const,
  page: null,
  body: "Fix Table 4.",
  outdated: false,
  addressedBy: [],
  replies: [],
  own: true,
  canResolve: true,
  ...over,
});
const firstDay: Props = {
  role: "adviser",
  identity: { title: "Edge scheduling", student: "Juan Dela Cruz", degreeLevel: "masters", committee: ["Dr. Ana Reyes (Lead Panel Member)"], milestone: "Proposal" },
  status: "DRAFT",
  milestoneCode: "proposal",
  returnReason: null,
  locked: false,
  commits: [],
  selectedId: null,
  readyId: null,
  threads: [],
  gate: { kind: "none" },
  viewer: null,
  postBlockedReason: "Upload a commit first.",
  onGate1a: ok,
  onGate1b: ok,
  onReturn: ok,
  onPost: ok,
  onReply: ok,
  onResolve: ok,
};
const html = (p: Props) => renderToStaticMarkup(createElement(ReviewView, p));
const working: Props = { ...firstDay, status: "READY", commits: [commit], selectedId: "c1", readyId: "c1", viewer: createElement("p", null, "pdf"), postBlockedReason: undefined };

describe("A2 view (R7b.2)", () => {
  it("first day: the gate box waits for Ready, and the gate button is blocked with that reason (BR-18)", () => {
    const out = html(firstDay);
    expect(A2_TEXT.waitReady).toBe("Waiting for the Student to mark a version Ready.");
    expect(out).toContain(A2_TEXT.waitReady);
    expect(out).toMatch(/aria-disabled="true"[^>]*>[^<]*Endorse \(Gate 1a\)/);
    expect(out).toContain("The Student has not uploaded a commit.");
  });

  it("the identity line names the Student, the degree level and the committee (UX-030, D-4b)", () => {
    const out = html(firstDay);
    expect(out).toContain('data-slot="identity-line"');
    expect(out).toContain("Juan Dela Cruz");
    expect(out).toContain("Master’s");
    expect(out).toContain("Committee: Dr. Ana Reyes (Lead Panel Member)");
  });

  it("the Adviser resolves only own threads (BR-05); own open threads block the gate", () => {
    const mine = thread();
    const theirs = thread({ id: "t2", author: "Panel Member", own: false, canResolve: false, body: "Check the method." });
    const out = html({ ...working, threads: [mine, theirs], gate: { kind: "gate1a", reason: "You have open threads. Resolve them first." } });
    expect((out.match(/>\s*Resolve\s*</g) ?? []).length).toBe(1);
    expect(out).toMatch(/aria-disabled="true"[^>]*>[^<]*Endorse \(Gate 1a\)/);
    expect(out).toContain("You have open threads. Resolve them first.");
  });

  it("Return is an outline button and stays open while the gate is blocked (F3, FR-WFL-05)", () => {
    const out = html({ ...working, gate: { kind: "gate1a", reason: "You have open threads. Resolve them first." } });
    const ret = out.match(/<button[^>]*>(?:(?!<\/button>)[\s\S])*Return to the Student/)?.[0] ?? "";
    expect(ret).not.toBe("");
    expect(ret).not.toContain('aria-disabled="true"');
    expect(ret).not.toMatch(/(^|[\s"])bg-(destructive|tone-returned)/); // A solid fill, not the hover tint.
    expect(ret).toContain("bg-card");
  });

  it("all conditions met: the gate button is the one open maroon action", () => {
    const out = html({ ...working, gate: { kind: "gate1a", reason: undefined } });
    expect(out).toMatch(/<button[^>]*>Endorse \(Gate 1a\)<\/button>/);
    expect(out).not.toMatch(/aria-disabled="true"[^>]*>[^<]*Endorse \(Gate 1a\)/);
  });

  it("Milestone 2 Gate 1a lists IPMO PASSED; Milestone 3 Gate 1b lists the Pre-Final revisions", () => {
    const m2 = a2Checks({ kind: "gate1a", reason: "The IPMO check has not passed." }, "pre_final", 1, 0);
    expect(m2.find((c) => c.id === "ipmo")).toMatchObject({ ok: false, reason: "The IPMO check has not passed." });
    expect(a2Checks({ kind: "gate1a", reason: undefined }, "proposal", 1, 0).some((c) => c.id === "ipmo")).toBe(false);
    const m3 = a2Checks({ kind: "gate1b", reason: "Accept the Pre-Final revisions first.", locks: false }, "final", 1, 0);
    expect(m3.find((c) => c.id === "revisions")).toMatchObject({ label: "Pre-Final revisions accepted", ok: false });
    // A check after a failing one is not shown as passed: the data layer stops at the first reason.
    const unknown = a2Checks({ kind: "gate1a", reason: "You have open threads. Resolve them first." }, "pre_final", 1, 2);
    expect(unknown.find((c) => c.id === "ipmo")!.ok).toBe(false);
  });

  it("locked: the lock text, no Return, and the composer page field (BR-07, FR-REV-04)", () => {
    const locked = html({ ...working, status: "COMMITTEE_ENDORSED", locked: true, gate: { kind: "waiting", text: "You endorsed v1. The manuscript is locked until the defense closes." }, postBlockedReason: "The comment window is closed." });
    expect(locked).toContain("The manuscript is locked until the defense closes.");
    expect(locked).not.toContain("Return to the Student");
    const open = html({ ...working, gate: { kind: "gate1a", reason: undefined } });
    expect(open).toContain("Page (optional)");
  });

  it("keeps the revision items under the workspace (FR-REV-13, the R7a.10 lesson)", () => {
    const out = html({ ...working, revisions: createElement("section", { "aria-label": "Revision items" }, "Item 1") });
    expect(out).toContain('aria-label="Revision items"');
  });
});
