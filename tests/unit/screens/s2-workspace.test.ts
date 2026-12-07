// Task R7a.3 (design/screens/S2.md, FR-REV-01 to 08, FR-REV-14, BR-05, BR-07, BR-19, UX-030, decision R7a-a A): the S2 view.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
const { StudentWorkspaceView, S2_TEXT } = await import("@/app/student/pr/[prId]/view");
type Props = Parameters<typeof StudentWorkspaceView>[0];

const ok = async () => undefined;
const commit = { id: "c1", ordinal: 1, sha256: "a1b2c3d4e5f6", uploadedAt: new Date(Date.UTC(2027, 0, 4, 1)), uploader: "You", changeNote: null };
const firstDay: Props = {
  identity: { title: "Edge scheduling", degreeLevel: "masters", milestone: "Proposal" },
  status: "DRAFT",
  returnReason: null,
  locked: false,
  commits: [],
  selectedId: null,
  readyId: null,
  threads: [],
  ready: createElement("button", { type: "button" }, "Mark Ready"),
  viewer: null,
  upload: createElement("p", null, "upload form"),
  onReply: ok,
  onResolve: ok,
};
const thread = { id: "t1", commitOrdinal: 1, author: "Adviser", context: "iteration" as const, state: "OPEN" as const, page: 14, body: "Fix Table 4.", outdated: false, addressedBy: [], replies: [], own: false, canResolve: true };
const html = (p: Props) => renderToStaticMarkup(createElement(StudentWorkspaceView, p));

describe("S2 workspace view (R7a.3)", () => {
  it("first day: the approved empty-state text, the identity line and the upload region", () => {
    const out = html(firstDay);
    expect(S2_TEXT.noVersion.title).toBe("No version yet.");
    expect(out).toContain("No version yet.");
    expect(out).toContain("Upload your first version below.");
    expect(out).toContain('data-slot="identity-line"');
    expect(out).toContain("upload form");
  });

  it("the Student replies but never resolves, even when a thread says canResolve (BR-05)", () => {
    const out = html({ ...firstDay, commits: [commit], selectedId: "c1", threads: [thread], viewer: createElement("p", null, "pdf") });
    expect(out).toContain("Reply");
    expect(out).not.toMatch(/>\s*Resolve\s*</);
    expect(out).toContain("p. 14");
  });

  it("has no edit or delete control on a commit (BR-19)", () => {
    const out = html({ ...firstDay, commits: [commit], selectedId: "c1", viewer: createElement("p", null, "pdf") });
    expect(out).not.toMatch(/>\s*(Edit|Delete|Remove)\b/);
  });

  it("locked after Gate 1b: the merge box gives the reason in place of the action, and no upload (BR-07)", () => {
    const out = html({ ...firstDay, status: "COMMITTEE_ENDORSED", locked: true, commits: [commit], selectedId: "c1", readyId: "c1", viewer: createElement("p", null, "pdf"), upload: null });
    expect(out).toContain(S2_TEXT.locked);
    expect(out).not.toContain("upload form");
    expect(out).not.toContain(">Mark Ready<");
  });

  it("says the committee reads only after the appointment (issue #134, BR-08)", () => {
    const at = (status: Props["status"]) => html({ ...firstDay, status, commits: [commit], selectedId: "c1", viewer: createElement("p", null, "pdf") });
    expect(at("ADVISER_ENDORSED")).toContain("Your committee reads it after the Coordinator appoints it.");
    expect(at("COMMITTEE_APPOINTED")).toContain("Mark v1 Ready when you want your committee to read it.");
  });

  it("shows the Return reason word for word in the merge box", () => {
    const out = html({ ...firstDay, commits: [commit], selectedId: "c1", returnReason: "Chapter 3 needs the sample size.", viewer: createElement("p", null, "pdf") });
    expect(out).toContain("Chapter 3 needs the sample size.");
  });

  it("keeps the revision items after a defense with revisions, under the workspace (R7a.10, FR-REV-13)", () => {
    const out = html({ ...firstDay, commits: [commit], selectedId: "c1", revisions: createElement("section", { "aria-label": "Revision items" }, "Item 1") });
    expect(out).toContain('aria-label="Revision items"');
    expect(out.indexOf("Item 1")).toBeGreaterThan(out.indexOf('data-slot="identity-line"'));
    expect(html({ ...firstDay, commits: [commit], selectedId: "c1" })).not.toContain("Revision items");
  });
});
