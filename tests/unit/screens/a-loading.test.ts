// Task R7b.7 (UX-D-15, UX-P-07b, issue #85): each R7b Adviser route loads with the preset of its own screen.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

describe("Adviser loading shapes (R7b.7)", () => {
  it.each([
    ["advisees", () => import("@/app/adviser/dashboard/loading")],
    ["workspace", () => import("@/app/adviser/pr/[prId]/loading")],
    ["consultations", () => import("@/app/adviser/consultations/loading")],
    ["availability", () => import("@/app/adviser/availability/loading")],
    ["defense-day", () => import("@/app/adviser/defense/[defenseId]/loading")],
  ] as const)("uses the %s preset", async (kind, load) => {
    const { default: Loading } = await load();
    expect(renderToStaticMarkup(createElement(Loading))).toContain(`data-page="${kind}"`);
  });
});
