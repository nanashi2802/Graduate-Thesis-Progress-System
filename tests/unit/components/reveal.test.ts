// UX-P-07a feedback (owner, 28 Nov 2026): a form that a button opens grows into place, so the section does not jump.
// The `reveal` pattern animates the height and the opacity; with reduced motion the change is instant (DESIGN.md §6.1).
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Reveal, REVEAL_S } from "@/components/patterns/reveal";

describe("reveal pattern (UX-P-07a feedback)", () => {
  it("shows the children when open, in a clipped region, and nothing when closed", () => {
    const open = renderToStaticMarkup(createElement(Reveal, { open: true }, createElement("form", null, "the form")));
    expect(open).toMatch(/data-slot="reveal"[^>]*>[^]*the form/);
    expect(open).toMatch(/overflow-hidden|overflow:\s*hidden/);
    const closed = renderToStaticMarkup(createElement(Reveal, { open: false }, createElement("form", null, "the form")));
    expect(closed).not.toContain("the form");
  });

  it("uses the motion token time and a reduced-motion path", () => {
    expect(REVEAL_S).toBeGreaterThan(0.1);
    expect(REVEAL_S).toBeLessThanOrEqual(0.28);
    const src = readFileSync("src/components/patterns/reveal/index.tsx", "utf8");
    expect(src).toContain("useReducedMotion");
  });

  it("is used where a button opens a form: Reply, Return (gate box and workspace), Request this slot, Edit title", () => {
    for (const f of [
      "src/components/patterns/thread-feed/index.tsx",
      "src/components/patterns/gate-box/index.tsx",
      "src/app/_components/workspace-controls.tsx",
      "src/app/student/schedule/request-slot.tsx",
      "src/app/student/dashboard/title-editor.tsx",
    ]) {
      expect(readFileSync(f, "utf8"), f).toContain("<Reveal open=");
    }
  });
});
