// R7d LOGIN (issue #89, #88, spec docs/superpowers/specs/2026-11-30-login-revamp-design.md): messages and the view.
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@neon/auth/next", () => ({ createAuthClient: () => ({ signIn: { social: vi.fn() } }) }));
vi.mock("@/app/(auth)/login/actions", () => ({ signInWithEmail: vi.fn(), requestReset: vi.fn(), setNewPassword: vi.fn() }));

const { LOGIN_TEXT, loginErrorMessage, signInFeedback, resetFeedback } = await import("@/app/(auth)/login/messages");
const { LoginView } = await import("@/app/(auth)/login/view");
const { ResetForm } = await import("@/app/(auth)/login/reset/reset-form");

describe("loginErrorMessage (#88)", () => {
  it("keeps today's texts and adds account_not_linked and a general text", () => {
    expect(loginErrorMessage("no_account")).toBe("This sign-in has no account. Only the Coordinator makes accounts. Ask the Coordinator.");
    expect(loginErrorMessage("deactivated")).toBe("Your account is deactivated. Ask the Coordinator.");
    expect(loginErrorMessage("account_not_linked")).toBe(
      "This Google account is not linked to your account. Sign in with your email address and password, or ask the Coordinator.",
    );
    expect(loginErrorMessage("x")).toBe("Sign-in did not complete. Try again, or ask the Coordinator.");
    // A repeated `?error=` is not one value: no message (tests/unit/login-errors.test.ts).
    expect(loginErrorMessage(["account_not_linked", "x"])).toBeNull();
    expect(loginErrorMessage("constructor")).toBe(LOGIN_TEXT.errors.other);
  });

  it("shows nothing for no value or an empty value", () => {
    expect(loginErrorMessage(undefined)).toBeNull();
    expect(loginErrorMessage("")).toBeNull();
  });
});

describe("feedback helpers", () => {
  it("signInFeedback: pending, then the action error, then the redirect error", () => {
    expect(signInFeedback({}, "msg", false)).toEqual({ status: "error", message: "msg" });
    expect(signInFeedback({ error: "bad" }, "msg", false)).toEqual({ status: "error", message: "bad" });
    expect(signInFeedback({}, "msg", true)).toEqual({ status: "pending" });
    expect(signInFeedback({}, null, false)).toEqual({ status: "idle" });
  });

  it("resetFeedback: the result as done, the error as error", () => {
    expect(resetFeedback({ message: "sent" }, false)).toEqual({ status: "done", message: "sent" });
    expect(resetFeedback({ error: "e" }, false)).toEqual({ status: "error", message: "e" });
    expect(resetFeedback({}, true)).toEqual({ status: "pending" });
  });
});

describe("LOGIN view (R7d)", () => {
  const html = (redirectError: string | null) => renderToStaticMarkup(createElement(LoginView, { redirectError }));

  it("shows a redirect error as an alert in the feedback slot", () => {
    const out = html(LOGIN_TEXT.errors.account_not_linked);
    expect(out).toMatch(/data-slot="form-feedback"[^]*role="alert"[^]*This Google account is not linked/);
  });

  it("keeps the fixed feedback slot and shows no alert with no error", () => {
    const out = html(null);
    expect(out).toContain('data-slot="form-feedback"');
    expect(out).not.toContain('role="alert"');
  });

  it("has the form side text, the footnote band and a decorative brand side", () => {
    const out = html(null);
    for (const t of ["Sign in</h1>", LOGIN_TEXT.subtitle, "Sign in with Google", "Forgot password", LOGIN_TEXT.note, "CC BY-SA 4.0"]) {
      expect(out).toContain(t);
    }
    expect(out).not.toContain("PUP CpE Thesis Progress");
    expect(out).toMatch(/data-slot="auth-brand"[^>]*aria-hidden="true"|aria-hidden="true"[^>]*data-slot="auth-brand"/);
    expect(out).toMatch(/<input[^>]*class="[^"]*\bh-11 lg:h-11"[^>]*id="email"/);
  });

  it("renders the reset form on the patterns", () => {
    const out = renderToStaticMarkup(createElement(ResetForm, { token: "t" }));
    expect(out).toContain("New password");
    expect(out).toContain("Set password");
    expect(out).toContain('data-slot="form-feedback"');
  });

  it("uses no raw hex and opens the reset form with Reveal", () => {
    for (const f of ["src/app/(auth)/login/view.tsx", "src/app/(auth)/_components/auth-shell.tsx"]) {
      expect(readFileSync(f, "utf8"), f).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    }
    expect(readFileSync("src/app/(auth)/login/login-form.tsx", "utf8")).toContain("<Reveal open=");
  });
});
