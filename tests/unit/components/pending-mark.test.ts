// Issue #85 (NFR-04): a link shows a wait mark only while its navigation is pending.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PendingMark } from "@/components/patterns/loading/pending-mark";

const status = vi.hoisted(() => ({ pending: false }));
vi.mock("next/link", () => ({ useLinkStatus: () => status }));

describe("PendingMark (issue #85)", () => {
  it("shows nothing before a click and a named mark while the page loads", () => {
    expect(renderToStaticMarkup(createElement(PendingMark))).toBe("");
    status.pending = true;
    const html = renderToStaticMarkup(createElement(PendingMark));
    expect(html).toContain('role="status"');
    expect(html).toContain("Loading");
  });
});
