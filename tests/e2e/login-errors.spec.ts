import { expect, test } from "@playwright/test";

// Issue #88: no sign-in error is silent on /login (FR-ACC-01, D-23, BR-18).
// It needs no session, so it also runs in CI. Alerts are read inside `main`: the Next.js route announcer is also an alert.

test("account_not_linked shows why the Google sign-in failed and the next step", async ({ page }) => {
  await page.goto("/login?error=account_not_linked");
  const alert = page.getByRole("main").getByRole("alert");
  await expect(alert).toContainText("This Google account is not linked to your account.");
  await expect(alert).toContainText("Sign in with your email address and password");
});

test("an unknown error shows a general message, not the raw value", async ({ page }) => {
  await page.goto("/login?error=state_mismatch");
  const alert = page.getByRole("main").getByRole("alert");
  await expect(alert).toHaveText("Sign-in did not complete. Try again, or ask the Coordinator.");
  await expect(alert).not.toContainText("state_mismatch");
});

test("no error value shows no alert", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
});
