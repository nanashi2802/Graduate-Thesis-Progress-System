// RouteTabs (owner decision of 10 Dec 2026, C9 and C11 as tabs of Users): the current tab has aria-current="page".
// Rule: the longest matching href wins, so the Privacy route does not also mark Accounts.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

let path = "/coordinator/users";
vi.mock("next/navigation", () => ({ usePathname: () => path }));
const { RouteTabs } = await import("@/components/patterns/tabs/route-tabs");

const TABS = [
  { label: "Accounts", href: "/coordinator/users" },
  { label: "Privacy", href: "/coordinator/users/privacy" },
];
const current = (p: string) => {
  path = p;
  const out = renderToStaticMarkup(createElement(RouteTabs, { label: "Users", tabs: TABS }));
  return [...out.matchAll(/<a[^>]*aria-current="page"[^>]*>([^<]*)</g)].map((m) => m[1]);
};

describe("RouteTabs", () => {
  it("marks Accounts on the Users route", () => {
    expect(current("/coordinator/users")).toEqual(["Accounts"]);
  });

  it("marks only Privacy on the Privacy route", () => {
    expect(current("/coordinator/users/privacy")).toEqual(["Privacy"]);
  });

  it("marks nothing on another route", () => {
    expect(current("/coordinator/audit")).toEqual([]);
  });
});
