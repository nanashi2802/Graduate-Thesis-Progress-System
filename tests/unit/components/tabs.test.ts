// Task R7a.4, R7a.5, decision R7a-b A (UX-P-07a): the tabs pattern for S3 (History) and S4 (Consultations, Defense date).
// WAI-ARIA tabs with manual activation; the key rule is `nextTab` (src/lib/tabs.ts), tested with the workspace.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Tabs } from "@/components/patterns/tabs";

const html = (defaultTab?: string) =>
  renderToStaticMarkup(
    createElement(Tabs, {
      label: "Schedule",
      defaultTab,
      tabs: [
        { id: "a", label: "Consultations", count: 2, panel: createElement("p", null, "panel A") },
        { id: "b", label: "Defense date", panel: createElement("p", null, "panel B") },
      ],
    }),
  );

describe("tabs pattern (R7a-b A)", () => {
  it("renders a named tab list, one selected tab in the tab order, and linked panels", () => {
    const out = html();
    expect(out).toMatch(/role="tablist"[^>]*aria-label="Schedule"/);
    expect(out.match(/role="tab"/g)).toHaveLength(2);
    expect(out.match(/aria-selected="true"/g)).toHaveLength(1);
    expect(out.match(/tabindex="0"/g)).toHaveLength(1);
    const controls = [...out.matchAll(/aria-controls="([^"]+)"/g)].map((m) => m[1]);
    for (const id of controls) expect(out).toContain(`id="${id}"`);
    expect(out).toMatch(/role="tabpanel"/);
  });

  it("shows the selected panel and hides the other, and keeps the count in the tab", () => {
    const out = html("b");
    expect(out).toMatch(/aria-selected="true"[^>]*>Defense date/);
    expect(out).toMatch(/<div[^>]*role="tabpanel"[^>]*hidden=""[^>]*><p>panel A<\/p>/);
    expect(out).not.toMatch(/<div[^>]*role="tabpanel"[^>]*hidden=""[^>]*><p>panel B<\/p>/);
    expect(out).toContain(">2<");
  });

  it("throws on an empty tab list", () => {
    expect(() => renderToStaticMarkup(createElement(Tabs, { label: "x", tabs: [] }))).toThrow();
  });
});

// UX-P-07a feedback: the tab list showed a scroll bar. Each tab overlaps the list edge by 1 px (-mb-px), so an
// overflow on the list made it scroll. The list does not scroll; the tabs wrap on a narrow screen.
describe("tabs pattern, no scroll bar (UX-P-07a feedback)", () => {
  it("the tab list has no overflow class", () => {
    const out = html();
    const list = out.match(/<div[^>]*role="tablist"[^>]*>/)![0];
    expect(list).not.toMatch(/overflow-/);
    expect(list).toContain("flex-wrap");
  });
});
