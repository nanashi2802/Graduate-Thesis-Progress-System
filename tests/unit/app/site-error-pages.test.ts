// Issue #109 (BR-18, NFR-01): the site-wide not-found, error and global error pages.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/globals.css", () => ({}));

const { default: NotFound } = await import("@/app/not-found");
const { default: RootError } = await import("@/app/error");
const { default: GlobalError } = await import("@/app/global-error");

const leak = Object.assign(new Error("relation \"users\" does not exist"), { digest: "1234567" });

describe("site-wide not-found page", () => {
  const html = renderToStaticMarkup(createElement(NotFound));

  it("explains the problem in a heading", () => {
    expect(html).toMatch(/<h1[^>]*>We can(&#x27;|')t find this page<\/h1>/);
  });

  it("links to the dashboard route, which sends a signed-out user to sign-in", () => {
    expect(html).toContain('href="/auth/after-sign-in"');
    expect(html).toContain('href="/"');
  });
});

describe.each([
  ["error page", RootError],
  ["global error page", GlobalError],
])("site-wide %s", (_name, Page) => {
  const html = renderToStaticMarkup(createElement(Page, { error: leak, reset: () => {} }));

  it("offers a retry", () => {
    expect(html).toMatch(/<button[^>]*>Try again<\/button>/);
    expect(html).toContain('role="alert"');
  });

  it("shows no internal error text and no digest", () => {
    expect(html).not.toContain("does not exist");
    expect(html).not.toContain("1234567");
  });
});

it("global error page renders its own html and body", () => {
  const html = renderToStaticMarkup(createElement(GlobalError, { error: leak, reset: () => {} }));
  expect(html).toMatch(/^<html lang="en">(<head><\/head>)?<body /);
});
