// R7d.13 to R7d.19 (BR-02, NFR-01, issue #58): the gate 2 Coordinator loaders and the shared submission view. A refused role gets nothing, and the
// loader makes no data call.
import { describe, expect, it, vi } from "vitest";
const calls: string[] = [];
const trap = (names: string[]) => Object.fromEntries(names.map((n) => [n, async () => (calls.push(n), [])]));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }), notFound: () => {} }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/dynamic", () => ({ default: () => () => null }));
vi.mock("@/app/coordinator/_lib/action", () => ({ pageContext: async () => null, runAction: async () => ({}), sessionContext: async () => null, text: () => "", int: () => 0 }));
vi.mock("@/server/data/defense", () => trap(["dateRequest", "listAttempts", "printedCopyStatus", "defensePage", "confirmDefenseDate", "checkPrintedCopies", "recordPrintedCopies"]));
vi.mock("@/server/data/defense-view", () => trap(["defenseDetail"]));
vi.mock("@/server/data/students", () => trap(["listStudents"]));
vi.mock("@/server/data/overview", () => trap(["coordinatorOverview"]));
vi.mock("@/server/data/tracker", () => trap(["readinessChecklist"]));
vi.mock("@/server/data/milestones", () => trap(["checkTransition", "transitionMilestone"]));
vi.mock("@/app/coordinator/schedule/actions", () => trap(["confirmDateAction"]));
vi.mock("@/server/data/clearance", () => trap(["clearanceView"]));
vi.mock("@/server/data/documents", () => trap(["scanInbox", "documentHistory"]));
vi.mock("@/server/data/outside", () => trap(["readOutsideStatuses", "listOutsideStatuses"]));
vi.mock("@/app/coordinator/clearance/actions", () => trap(["verifyItemAction"]));
vi.mock("@/app/coordinator/documents/actions", () => trap(["reviewDocumentAction"]));
vi.mock("@/app/_lib/outside-actions", () => trap(["setOutsideAction"]));
vi.mock("@/app/coordinator/defense/[defenseId]/actions", () => trap(["verifySheetAction"]));
vi.mock("@/app/_lib/scan-actions", () => trap(["scanUrlAction"]));
vi.mock("@/app/_components/revision-panel", () => ({ RevisionItemsForm: () => null }));
vi.mock("@/server/data/committees", () => trap(["appointmentBoard"]));
vi.mock("@/server/data/templates", () => trap(["listTemplates", "processCounts"]));
vi.mock("@/app/coordinator/committees/actions", () => trap(["proposeSeatAction"]));
vi.mock("@/app/coordinator/templates/actions", () => trap(["saveTemplateAction"]));
vi.mock("@/server/auth/session", () => ({ getSessionState: async () => ({ status: "signed_out" }) }));
vi.mock("@/server/data/db", () => ({ getDb: () => (calls.push("getDb"), {}) }));
vi.mock("@/server/data/coordinator", () => ({ InputProblem: class extends Error {} }));
vi.mock("@/components/patterns/access-denied", () => ({ AccessDeniedPage: () => null, RECORD_REASON: {} }));
vi.mock("@/server/data/submission-view", () => trap(["submissionView"]));
vi.mock("@/app/_components/pdf-pane", () => ({ PdfPane: () => null }));

const none = { params: Promise.resolve({ defenseId: "a1" }), searchParams: Promise.resolve({}) } as never;

describe("R7d loaders refuse before any data call", () => {
  for (const path of ["@/app/coordinator/documents/page", "@/app/coordinator/schedule/page", "@/app/coordinator/defense/[defenseId]/page", "@/app/coordinator/clearance/page", "@/app/coordinator/committees/page", "@/app/coordinator/templates/page"]) {
    it(path, async () => {
      calls.length = 0;
      const { default: Page } = await import(path);
      await expect(Page(none)).resolves.toBeNull();
      expect(calls).toEqual([]);
    });
  }
  it("the shared submission view, with no session", async () => {
    calls.length = 0;
    const { SubmissionViewScreen } = await import("@/app/_components/submission-view");
    await expect(SubmissionViewScreen({ milestoneId: "m1" })).resolves.toBeNull();
    expect(calls).toEqual([]);
  });
});
