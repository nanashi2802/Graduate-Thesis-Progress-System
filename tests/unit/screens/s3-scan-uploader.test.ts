// R7a.10 (UX-011, UX-D-16, DESIGN.md §7.4 `form-feedback`): the S3 scan upload puts its result in the one
// form-feedback slot, with a pending button that keeps its width. The 3 server actions do not change (NFR-02, NFR-12).
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("@/components/patterns/toast", () => ({ useToast: () => ({ show: () => {} }) }));
vi.mock("@/app/student/documents/actions", () => ({ requestScan: vi.fn(), requestAdvisingCopy: vi.fn(), confirmScan: vi.fn() }));
const { ScanUploader } = await import("@/app/student/documents/scan-uploader");

const src = readFileSync("src/app/student/documents/scan-uploader.tsx", "utf8");

describe("S3 ScanUploader on the form-feedback contract (R7a.10)", () => {
  it("renders a fixed-height feedback slot and a pending button with both labels", () => {
    const html = renderToStaticMarkup(createElement(ScanUploader, { milestoneId: "m1", requiredItemId: "i1", label: "scan" }));
    expect(html).toMatch(/data-slot="form-feedback" class="[^"]*\bh-10\b/);
    expect(html).toMatch(/<button[^>]*>[\s\S]*Upload scan[\s\S]*Uploading…/);
    expect(html).toContain('type="file"');
  });

  it("names the form of an advising copy for a screen reader, with a short button text", () => {
    const html = renderToStaticMarkup(createElement(ScanUploader, { advisingForm: "TDW_01", label: "copy" }));
    expect(html).toMatch(/<button[^>]*><span class="sr-only">TDW 01: <\/span>[\s\S]*Upload copy/);
  });

  it("has no ad-hoc status line, and keeps the 3 server actions and the saved-scan result on the screen", () => {
    expect(src).not.toMatch(/role="status" aria-live="polite"/);
    expect(src).not.toContain("text-destructive");
    expect(src).toMatch(/import \{ confirmScan, requestAdvisingCopy, requestScan \} from "\.\/actions"/);
    // A committee form (TDW 05, 06, 11) is verified on upload (issue #132). Every other scan waits, locked.
    expect(src).toContain('{ status: "done", message: target.confirmPaper ? "Scan saved and verified." : "Scan saved. It is now locked as submitted." }');
  });
});
