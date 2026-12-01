// Task R7c.2 (design/screens/P2.md, FR-REV-11, FR-REV-15, FR-WFL-04, FR-WFL-07, BR-05, BR-18, BR-20, decision R7c-b A,
// issue #84): P2 on the shared review view with the Panel Member role.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
const { ReviewView, REVIEW_TEXT } = await import("@/app/_components/review-view");
type Props = Parameters<typeof ReviewView>[0];

const ok = async () => ({ ok: true as const });
const commit = { id: "c1", ordinal: 2, sha256: "a1b2c3d4e5f6", uploadedAt: new Date(Date.UTC(2027, 0, 4, 1)), uploader: "Juan Dela Cruz", changeNote: null };
const thread = (over: Record<string, unknown> = {}) => ({
  id: "t1",
  commitOrdinal: 2,
  author: "Adviser",
  context: "committee_review" as const,
  state: "OPEN" as const,
  page: null,
  body: "Fix Table 4.",
  outdated: false,
  addressedBy: [],
  replies: [],
  own: false,
  canResolve: true,
  ...over,
});
const base: Props = {
  role: "panel_member",
  identity: { title: "Edge scheduling", student: "Juan Dela Cruz", degreeLevel: "masters", committee: ["Dr. Ana Reyes (Lead Panel Member)"], milestone: "Proposal" },
  status: "COMMITTEE_APPOINTED",
  milestoneCode: "proposal",
  returnReason: null,
  locked: false,
  commits: [commit],
  selectedId: "c1",
  readyId: "c1",
  threads: [],
  gate: { kind: "none" },
  viewer: createElement("p", null, "pdf"),
  postBlockedReason: undefined,
  onGate1b: ok,
  onGate2: ok,
  onPost: ok,
  onReply: ok,
  onResolve: ok,
};
const html = (p: Props) => renderToStaticMarkup(createElement(ReviewView, p));

describe("P2 view (R7c.2)", () => {
  it("first day: no gate open for the Panel Member, with that reason on the blocked gate (BR-18)", () => {
    const out = html(base);
    expect(REVIEW_TEXT.noGate).toBe("No gate is open for you now.");
    expect(out).toContain("No gate is open for you now.");
    expect(out).not.toContain(REVIEW_TEXT.waitReady);
  });

  it("has no Return for a Panel Member, also with Gate 1b open (issue #84)", () => {
    const out = html({ ...base, gate: { kind: "gate1b", reason: undefined, locks: false } });
    expect(out).toContain("Endorse and lock manuscript");
    expect(out).not.toMatch(/>Return</);
  });

  it("resolves only own threads (BR-05): another reviewer's thread has no Resolve", () => {
    const out = html({ ...base, threads: [thread()] });
    expect(out).not.toMatch(/>Resolve</);
    expect(html({ ...base, threads: [thread({ own: true, author: "Panel Member" })] })).toMatch(/>Resolve</);
  });

  it("Gate 2 at Milestone 3 after the close: the Gate 2 button and the data layer's reason (FR-WFL-07)", () => {
    const final = { ...base, status: "CLOSED" as const, milestoneCode: "final" as const, identity: { ...base.identity, milestone: "Final" } };
    const open = html({ ...final, gate: { kind: "gate2", reason: undefined } });
    expect(open).toContain("Approve the final manuscript (Gate 2)");
    const done = html({ ...final, gate: { kind: "gate2", reason: "You already approved the final manuscript." } });
    expect(done).toContain("You already approved the final manuscript.");
    expect(done).toMatch(/aria-disabled="true"[^>]*>[^<]*Approve the final manuscript \(Gate 2\)/);
  });

  it("the Final Panel before the start: the read-only banner (FR-REV-15) and no composer", () => {
    const out = html({ ...base, milestoneCode: "final", status: "DEFENSE_SCHEDULED", banner: REVIEW_TEXT.finalPanelBefore, postBlockedReason: "The comment window opens at the scheduled start of the Final Defense." });
    expect(REVIEW_TEXT.finalPanelBefore).toBe("The Final Panel reads only until the defense starts.");
    expect(out).toContain(REVIEW_TEXT.finalPanelBefore);
    expect(out).not.toContain('aria-label="New thread"');
  });

  it("a closed comment window replaces the composer with that sentence and the data layer's reason", () => {
    const out = html({ ...base, postBlockedReason: "You approved Gate 2. The comment window is closed for you." });
    expect(REVIEW_TEXT.windowClosed).toBe("The comment window is closed.");
    expect(out).toContain(REVIEW_TEXT.windowClosed);
    expect(out).toContain("You approved Gate 2.");
    expect(out).not.toContain('aria-label="New thread"');
  });
});

// R7c.5 smoke check: a server view can pass only server actions to a client part, never a plain function ("Event
// handlers cannot be passed to Client Component props"). The gate box gets one of the page's actions in every state.
describe("review view: only page actions reach the gate box", () => {
  const gateBoxOf = (node: unknown): { onGate: unknown } | null => {
    if (!node || typeof node !== "object") return null;
    const el = node as { props?: Record<string, unknown> };
    if (el.props && "onGate" in el.props && "gateLabel" in el.props) return el.props as { onGate: unknown };
    for (const v of Object.values(el.props ?? {})) {
      for (const child of Array.isArray(v) ? v : [v]) {
        const hit = gateBoxOf(child);
        if (hit) return hit;
      }
    }
    return null;
  };
  const actions = (p: Props) => [p.onGate1a, p.onGate1b, p.onGate2].filter(Boolean);
  it.each([
    ["panel, no gate", { ...base, gate: { kind: "none" } }],
    ["panel, waiting", { ...base, gate: { kind: "waiting", text: "Locked." } }],
    ["panel, Gate 2", { ...base, gate: { kind: "gate2", reason: undefined } }],
    ["adviser, no gate", { ...base, role: "adviser", onGate1a: async () => ({ ok: true as const }), onReturn: ok, gate: { kind: "none" } }],
  ] as [string, Props][])("%s", (_, p) => {
    const box = gateBoxOf(ReviewView(p));
    expect(box).not.toBeNull();
    expect(actions(p)).toContain(box!.onGate);
  });
});
