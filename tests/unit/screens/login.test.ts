// Task R7d.6 (design/screens/LOGIN.md, issues #88 and #89, FR-ACC-01, FR-ACC-04, FR-ACC-08, D-23, BR-18, UX-X-04 per R7d-g A):
// the LOGIN and reset views on the shared form patterns. No sign-in error is silent, and no text offers a self sign-up.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { loginErrorMessage } from "@/app/(auth)/login/errors";
import { LOGIN_TEXT, LoginView, ResetView, type PhotoTreatment } from "@/app/(auth)/login/view";

const idle = async () => ({});
const login = (urlError: string | null = null, photoTreatment: PhotoTreatment = "gradient") =>
  renderToStaticMarkup(createElement(LoginView, { urlError, signIn: idle, requestReset: idle, onGoogle: () => {}, photoTreatment }));
const reset = (token: string) => renderToStaticMarkup(createElement(ResetView, { token, setPassword: idle }));
const alerts = (html: string) => [...html.matchAll(/role="alert"[^>]*>[\s\S]*?<span[^>]*>([^<]*)<\/span>/g)].map((m) => m[1]);

describe("LOGIN view (R7d.6)", () => {
  it("shows the account_not_linked error once, in the form feedback slot, with the fix (#88)", () => {
    const html = login(loginErrorMessage("account_not_linked"));
    expect(alerts(html)).toEqual([
      "This Google account is not linked to your account. Sign in with your email address and password, or ask the Coordinator.",
    ]);
    expect(html).toContain('data-slot="form-feedback"');
  });

  it("shows the general message for an unknown error value, never the raw value (#88)", () => {
    const html = login(loginErrorMessage("state_mismatch"));
    expect(alerts(html)).toEqual(["Sign-in did not complete. Try again, or ask the Coordinator."]);
    expect(html).not.toContain("state_mismatch");
  });

  it("shows no alert with no error", () => {
    expect(alerts(login())).toEqual([]);
  });

  it("offers no self sign-up, and names who makes accounts (FR-ACC-04)", () => {
    const html = login();
    expect(html).not.toMatch(/sign[ -]?up|register|create (an )?account/i);
    expect(html).toContain(LOGIN_TEXT.note);
    expect(LOGIN_TEXT.note).toBe("Accounts are made by the CpE Thesis Coordinator.");
  });

  it("has the photo brand side as decoration only, and the footnote band with the photo credit (spec §5.1)", () => {
    for (const html of [login(), reset("t")]) {
      expect(html).toMatch(/data-slot="auth-brand"[^>]*aria-hidden="true"|aria-hidden="true"[^>]*data-slot="auth-brand"/);
      expect(html).toContain("pup-main-building-vivid.jpg");
      expect(html).toContain("CC BY-SA 4.0");
    }
  });

  it("uses the official logo and keeps both photo treatments available (F1, UX-D-10)", () => {
    const gradient = login();
    const blur = login(null, "blur");
    expect(gradient).toContain('src="/brand/thesisko-logo-horizontal_reversed.png"');
    expect(gradient).toContain('data-photo-treatment="gradient"');
    expect(gradient).toContain("from-black/70");
    expect(blur).toContain('data-photo-treatment="blur"');
    expect(blur).toContain("backdrop-blur-[5px]");
  });

  it("uses the shared fields: each label names its control, and the controls are the shared class (UX-013)", () => {
    const html = login();
    expect(html).toMatch(/<label for="login-email"[^>]*>Email address<\/label>/);
    expect(html).toMatch(/<label for="login-password"[^>]*>Password<\/label>/);
    expect(html).toMatch(/<input[^>]*id="login-email"[^>]*>/);
    expect(html).toMatch(/id="login-email"[^>]*autoComplete="email"|autoComplete="email"[^>]*id="login-email"/);
    expect(html).toMatch(/autoComplete="current-password"/);
    expect(html.match(/border-input/g)?.length).toBeGreaterThanOrEqual(2);
    expect(html).toContain("lg:h-9");
    expect(html).toContain("focus-visible:outline-2");
    expect(html).toContain("aria-invalid:border-tone-returned-fg");
  });

  it("has one maroon action, Sign in, as a pending button; Google is the outline button (G1, D-23)", () => {
    const html = login();
    const maroon = html.match(/<button[^>]*class="[^"]*\bbg-primary\b[^"]*"[^>]*>[\s\S]*?<\/button>/g) ?? [];
    expect(maroon).toHaveLength(1);
    expect(maroon[0]).toContain("Sign in");
    expect(maroon[0]).toContain("Signing in…");
    expect(html).toContain("Sign in with Google");
  });

  it("shows the masthead rule and the brand mark (G4)", () => {
    const html = login();
    expect(html).toMatch(/aria-hidden="true" class="h-\[3px\] bg-primary"/);
    expect(html).toContain('data-slot="brand-mark"');
    expect(html).toMatch(/<h1[^>]*>Sign in<\/h1>/);
  });

  it("keeps Forgot password closed as a toggle button, not <details> (#89)", () => {
    const html = login();
    expect(html).not.toContain("<details");
    expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*>Forgot password<\/button>/);
    expect(html).not.toContain("Send reset link");
  });
});

describe("Reset view (R7d.6, UX-X-04 per R7d-g A, FR-ACC-08)", () => {
  it("with a token: the new password field, its 8-character rule, and Save password", () => {
    const html = reset("tok");
    expect(html).toMatch(/<h1[^>]*>Set a password<\/h1>/);
    expect(html).toMatch(/<label for="reset-password"[^>]*>New password<\/label>/);
    expect(html).toMatch(/minLength="8"/);
    expect(html).toContain("Use at least 8 characters.");
    expect(html).toContain("Save password");
    expect(html).toContain('href="/login"');
  });

  it("with no token: the reason and the way back, and no form (BR-18)", () => {
    const html = reset("");
    expect(html).toContain(LOGIN_TEXT.noToken);
    expect(html).not.toContain("<form");
    expect(html).toContain('href="/login"');
  });
});
