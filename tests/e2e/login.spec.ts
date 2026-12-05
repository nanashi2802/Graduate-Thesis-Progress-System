import { expect, test } from "@playwright/test";

// R7d LOGIN (issue #89, #88): the split brand panel and the sign-in messages. It does not sign in, so it needs no Neon.

test("an account_not_linked redirect shows its message (#88)", async ({ page }) => {
  await page.goto("/login?error=account_not_linked");
  await expect(page.locator('[data-slot="form-feedback"]').getByRole("alert")).toContainText("This Google account is not linked to your account.");
});

test("an unknown error value shows the general message (#88)", async ({ page }) => {
  await page.goto("/login?error=zzz");
  await expect(page.locator('[data-slot="form-feedback"]').getByRole("alert")).toHaveText("Sign-in did not complete. Try again, or ask the Coordinator.");
});

test("the LOGIN and reset pages have their own titles", async ({ page }) => {
  await page.goto("/login");
  await expect(page).toHaveTitle("Sign in · ThesIsko");
  await page.goto("/login/reset?token=x");
  await expect(page).toHaveTitle("Set a password · ThesIsko");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Set a password");
});

test("Forgot password moves the focus in on open and back on close", async ({ page }) => {
  await page.goto("/login");
  const toggle = page.getByRole("button", { name: "Forgot password" });
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Email address for the reset link")).toBeFocused();
  await toggle.click();
  await expect(toggle).toBeFocused();
});

test("the fields are 44 px high at laptop width", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/login");
  const box = await page.getByLabel("Email address", { exact: true }).boundingBox();
  expect(box?.height).toBe(44);
});

test("at phone width the page does not scroll sideways and the photo band is 160 px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/login");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const band = await page.locator('[data-slot="auth-brand"]').boundingBox();
  expect(band?.height).toBe(160);
});
