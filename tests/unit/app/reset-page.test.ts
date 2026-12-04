// FR-ACC-08, issue #91: a used or expired reset link shows "not valid" when it opens, not after
// the user types a new password. Neon Auth checks the link at the click and adds `error=INVALID_TOKEN`.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/(auth)/login/actions", () => ({ setNewPassword: vi.fn() }));
const { ResetBody } = await import("@/app/(auth)/login/reset/reset-body");

const render = async (params: Record<string, string>) =>
  renderToStaticMarkup(await ResetBody({ searchParams: Promise.resolve(params) }));

describe("/login/reset (FR-ACC-08)", () => {
  it("shows the password form for a link that Neon Auth accepted", async () => {
    const html = await render({ token: "ok-token" });
    expect(html).toContain('name="password"');
    expect(html).toContain('value="ok-token"');
  });

  it("shows 'not valid' and no form for a used or expired link", async () => {
    const html = await render({ error: "INVALID_TOKEN" });
    expect(html).toContain("This reset link is not valid or has expired.");
    expect(html).not.toContain('name="password"');
    expect(html).toContain('href="/login"');
  });

  it("shows 'not valid' and no form when the link has no token", async () => {
    const html = await render({});
    expect(html).toContain("This reset link is not valid or has expired.");
    expect(html).not.toContain('name="password"');
  });
});
