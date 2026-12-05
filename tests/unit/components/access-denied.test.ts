// Issue #94: the Access Denied page (FR-ACC-02, BR-18, NFR-01). One response for each refusal of a
// signed-in user, so the page cannot tell which role or account a page belongs to (OWASP A01:2025).
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ACCESS_DENIED_TEXT, AccessDeniedPage, RECORD_REASON } from "@/components/patterns/access-denied";

const ROLE_WORDS = ["Student", "Adviser", "Panel Member", "Coordinator", "another role", "another thesis"];

const render = (props: Parameters<typeof AccessDeniedPage>[0]) =>
  renderToStaticMarkup(createElement(AccessDeniedPage, props)).replaceAll("&#x27;", "'");

describe("AccessDeniedPage (issue #94)", () => {
  it("shows the title, the generic line and both actions for a user with a dashboard", () => {
    const html = render({ homeHref: "/adviser/dashboard" });
    expect(html).toContain(ACCESS_DENIED_TEXT.title);
    expect(html).toContain(ACCESS_DENIED_TEXT.body);
    expect(html).toContain('href="/adviser/dashboard"');
    expect(html).toContain("Go to my dashboard");
    expect(html).toContain("Sign in with another account");
  });

  it("names no role, no owner and no reason for a user with a dashboard", () => {
    const html = render({ homeHref: "/student/dashboard" });
    for (const word of ROLE_WORDS) expect(html).not.toContain(word);
  });

  it("gives the same page for each role's dashboard, apart from the link", () => {
    const a = render({ homeHref: "/student/dashboard" }).replace("/student/dashboard", "X");
    const b = render({ homeHref: "/coordinator/dashboard" }).replace("/coordinator/dashboard", "X");
    expect(a).toBe(b);
  });

  it("shows no dashboard action and shows the reason when there is no dashboard (BR-18)", () => {
    const html = render({ homeHref: null });
    expect(html).not.toContain("Go to my dashboard");
    expect(html).toContain("Sign in with another account");
    expect(html).toContain(ACCESS_DENIED_TEXT.noHome);
    expect(ACCESS_DENIED_TEXT.noHome).toContain("Coordinator");
  });

  it("has one maroon action at most (G1)", () => {
    for (const homeHref of ["/panel/dashboard", null]) {
      const primaries = render({ homeHref }).match(/data-variant="default"/g) ?? [];
      expect(primaries.length).toBeLessThanOrEqual(1);
    }
    expect(render({ homeHref: "/panel/dashboard" })).toContain('data-variant="default"');
  });

  it("uses one heading and marks the graphic as decoration", () => {
    const html = render({ homeHref: "/panel/dashboard" });
    expect(html.match(/<h1/g)?.length).toBe(1);
    expect(html).toMatch(/<svg[^>]*aria-hidden="true"/);
  });
});

// R8.6 (R8-c A, BR-18, NFR-01): the same page for a record refusal (the right role, the wrong record). It shows the
// reason that the caller gives, in place of the generic line, and keeps "Go to my dashboard".
describe("AccessDeniedPage with a reason (R8.6)", () => {
  const REASON = "Your account is not linked to this manuscript.";

  it("shows the reason in place of the generic line, with the same title and both actions", () => {
    const html = render({ homeHref: "/adviser/dashboard", reason: REASON });
    expect(html).toContain(ACCESS_DENIED_TEXT.title);
    expect(html).toContain(REASON);
    expect(html).not.toContain(ACCESS_DENIED_TEXT.body);
    expect(html).toContain('href="/adviser/dashboard"');
    expect(html).toContain("Go to my dashboard");
    expect(html).toContain("Sign in with another account");
  });

  it("adds no role word of its own: only the reason differs from the generic page", () => {
    const withReason = render({ homeHref: "/student/dashboard", reason: REASON });
    for (const word of ROLE_WORDS) expect(withReason).not.toContain(word);
    const generic = render({ homeHref: "/student/dashboard" });
    expect(withReason.replace(REASON, "X")).toBe(generic.replace(ACCESS_DENIED_TEXT.body, "X"));
  });

  it("refuses a blank reason (BR-18)", () => {
    expect(() => render({ homeHref: "/student/dashboard", reason: "  " })).toThrow(/BR-18/);
  });

  it("keeps one maroon action and one heading", () => {
    const html = render({ homeHref: "/panel/dashboard", reason: REASON });
    expect(html.match(/data-variant="default"/g)).toHaveLength(1);
    expect(html.match(/<h1/g)).toHaveLength(1);
  });
});

// UX-P-08 (5 Dec 2026): the approved record refusal reasons. Each says why and names no role and no owner.
describe("RECORD_REASON (R8.6, UX-P-08)", () => {
  it.each(Object.entries(RECORD_REASON))("%s names no role and no owner", (_key, text) => {
    expect(text.trim()).not.toBe("");
    for (const word of ROLE_WORDS) expect(text).not.toContain(word);
  });

  it("keeps the approved words", () => {
    expect(RECORD_REASON.manuscript).toBe("Your account is not linked to this manuscript.");
    expect(RECORD_REASON.panelManuscript).toBe("Your account is not linked to this manuscript, or your appointment form and NDA are not verified yet.");
    expect(RECORD_REASON.defense).toBe("Your account is not linked to this defense.");
    expect(RECORD_REASON.panelRecord).toBe("Your account is not linked to this record, or your appointment form and NDA are not verified yet.");
    expect(RECORD_REASON.record).toBe("Your account is not linked to this record.");
  });
});
