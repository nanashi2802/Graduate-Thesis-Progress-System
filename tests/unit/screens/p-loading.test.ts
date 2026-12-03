// Task R7c.6 (UX-D-15, UX-P-07c, issue #85): each R7c Panel Member route loads with the preset of its own screen.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

describe("Panel Member loading shapes (R7c.6)", () => {
  it.each([
    ["advisees", () => import("@/app/panel/dashboard/loading")],
    ["workspace", () => import("@/app/panel/pr/[prId]/loading")],
    ["availability", () => import("@/app/panel/availability/loading")],
    ["defense-day", () => import("@/app/panel/defense/[defenseId]/loading")],
  ] as const)("uses the %s preset", async (kind, load) => {
    const { default: Loading } = await load();
    expect(renderToStaticMarkup(createElement(Loading))).toContain(`data-page="${kind}"`);
  });

  it("names the P1 content: the assignments", async () => {
    const { default: Loading } = await import("@/app/panel/dashboard/loading");
    expect(renderToStaticMarkup(createElement(Loading))).toContain("Loading the assignments");
  });
});
