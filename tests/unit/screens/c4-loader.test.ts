// R7d.21 (FR-DOC-06): the C1 queue links to `/coordinator/documents?thesis=`. The loader asks the view to start on the
// oldest waiting scan of that Student. It does not use `selected`: the result of a check must stay on the screen.
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("next/dynamic", () => ({ default: () => () => null }));
vi.mock("@/app/coordinator/_lib/action", () => ({ pageContext: async () => ({}) }));
vi.mock("@/app/coordinator/documents/actions", () => ({ reviewDocumentAction: async () => ({}) }));
vi.mock("@/app/_lib/outside-actions", () => ({ setOutsideAction: async () => ({}) }));
vi.mock("@/app/_lib/scan-actions", () => ({ scanUrlAction: async () => ({}) }));
vi.mock("@/server/data/students", () => ({ listStudents: async () => [] }));
vi.mock("@/server/data/outside", () => ({ listOutsideStatuses: async () => new Map() }));
const waiting = (documentId: string, thesisId: string) => ({
  documentId,
  thesisId,
  fileId: `f-${documentId}`,
  versionNo: 1,
  formCode: "TDW_12",
  label: null,
  state: "scan_uploaded",
  studentName: "A fake Student",
  milestone: "final",
  uploadedAt: new Date("2027-01-01T00:00:00Z"),
  uploadedByName: "A fake Student",
  sha256: "0".repeat(64),
  mimeType: "application/pdf",
});
// Oldest first, as `scanInbox` gives them.
vi.mock("@/server/data/documents", () => ({ scanInbox: async () => [waiting("d1", "t1"), waiting("d2", "t2"), waiting("d3", "t2")], deliverables: async () => [], documentHistory: async () => ({}) }));

const load = async (query: Record<string, string>) => {
  const { default: Page } = await import("@/app/coordinator/documents/page");
  const element = (await Page({ params: Promise.resolve({}), searchParams: Promise.resolve(query) } as never)) as unknown as { props: Record<string, unknown> };
  return element.props;
};

describe("C4 loader (R7d.21)", () => {
  it("starts on the oldest scan of the Student in ?thesis=, and selects nothing", async () => {
    const props = await load({ thesis: "t2" });
    expect(props.first).toBe("d2");
    expect(props.selected).toBeNull();
  });

  it("asks for no first scan without ?thesis=", async () => {
    expect((await load({})).first).toBeNull();
  });

  it("keeps ?scan= as the selection", async () => {
    expect((await load({ scan: "d3" })).selected).toBe("d3");
  });
});
