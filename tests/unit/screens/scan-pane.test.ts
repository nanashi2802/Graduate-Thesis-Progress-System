// D-18 (design/screens/C4.md "Scan", FR-DOC-06): the scan viewer of C4, C6 and C7. A PDF goes to the page viewer with
// the file name (the scan bar). A JPEG or a PNG goes in an <img> under the same bar. A scan never gets the PDF viewer
// when it is an image.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/dynamic", () => ({
  default: () => (p: { url: string; fileName: string }) => createElement("div", { "data-stub": "pdf-viewer", "data-url": p.url, "data-name": p.fileName }),
}));
const { ScanContent, ScanPane } = await import("@/app/_components/scan-pane");

const html = (mimeType: string) =>
  renderToStaticMarkup(createElement(ScanContent, { url: "https://store.test/k?sig=1", mimeType, fileName: "TDW 12 - Dino Aquino (fake).x", onRetry: () => {}, retried: false }));

describe("ScanContent (D-18)", () => {
  it.each(["image/jpeg", "image/png"])("shows a %s scan as an image under the scan bar, not in the PDF viewer", (mimeType) => {
    const out = html(mimeType);
    expect(out).toMatch(/<img[^>]*src="https:\/\/store\.test\/k\?sig=1"/);
    expect(out).toMatch(/<img[^>]*alt="TDW 12 - Dino Aquino \(fake\)\.x"/);
    expect(out).toMatch(/<img[^>]*style="width:100%"/);
    expect(out).toContain('data-slot="scan-bar"');
    expect(out).toContain('aria-label="Zoom in"');
    expect(out).not.toContain("data-stub");
  });

  it("gives a PDF scan to the page viewer with the file name", () => {
    const out = html("application/pdf");
    expect(out).toContain('data-stub="pdf-viewer"');
    expect(out).toContain('data-name="TDW 12 - Dino Aquino (fake).x"');
    expect(out).not.toContain("<img");
  });

  it("says that the file is opening before the link comes", () => {
    const out = renderToStaticMarkup(createElement(ScanPane, { target: { documentFileId: "f1" }, fileName: "a.pdf", load: async () => ({}) }));
    expect(out).toContain("Opening the file");
  });
});
