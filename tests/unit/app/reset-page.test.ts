// FR-ACC-08, issue #91: a used or expired reset link shows "not valid" when it opens, not after the user
// types a new password. Neon Auth checks the link at the click and sends `error=INVALID_TOKEN` with no token.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
const { LOGIN_TEXT, ResetView } = await import("@/app/(auth)/login/view");

const render = (token: string) => renderToStaticMarkup(createElement(ResetView, { token, setPassword: async () => ({}) }));

describe("/login/reset (FR-ACC-08)", () => {
  it("shows the password form for a link that Neon Auth accepted", () => {
    const html = render("ok-token");
    expect(html).toContain('name="password"');
    expect(html).toContain('value="ok-token"');
  });

  it("shows 'not valid', no form and the way back when the link has no token", () => {
    const html = render("");
    expect(html).toContain(LOGIN_TEXT.noToken);
    expect(html).not.toContain('name="password"');
    expect(html).toContain('href="/login"');
  });
});
