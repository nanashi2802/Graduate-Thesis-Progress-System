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

test("fields are compact on laptops and stay 44 px on tablets", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/login");
  const box = await page.getByLabel("Email address", { exact: true }).boundingBox();
  expect(box?.height).toBe(36);
  await page.setViewportSize({ width: 900, height: 800 });
  const tabletBox = await page.getByLabel("Email address", { exact: true }).boundingBox();
  expect(tabletBox?.height).toBe(44);
});

test("login controls stay slim and centered inside a wide desktop form panel", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/login");
  const panel = page.locator('[data-slot="auth-brand"]').locator("xpath=following-sibling::div[1]");
  const formPanel = await panel.boundingBox();
  const email = await page.getByLabel("Email address", { exact: true }).boundingBox();
  const password = await page.getByLabel("Password", { exact: true }).boundingBox();
  const signIn = await page.getByRole("button", { name: "Sign in", exact: true }).boundingBox();
  const google = await page.getByRole("button", { name: "Sign in with Google" }).boundingBox();

  expect(email?.width).toBe(300);
  expect(password?.width).toBe(300);
  expect(signIn?.width).toBe(300);
  expect(google?.width).toBe(300);
  expect(email && formPanel).toBeTruthy();
  expect(Math.abs(email!.x + email!.width / 2 - (formPanel!.x + formPanel!.width / 2))).toBeLessThanOrEqual(1);
});

test("login uses a visible maroon lattice and a high-priority campus photo", async ({ page }) => {
  await page.goto("/login");
  const line = page.locator('[data-slot="auth-footnote-pattern"]');
  const accent = await line.evaluate((element) => getComputedStyle(element.closest("footer")!).getPropertyValue("--footnote-line"));
  const photo = page.locator('[data-slot="auth-brand"] img[data-nimg="fill"]');

  expect(accent).toMatch(/^#800000/i);
  await expect(photo).toHaveAttribute("fetchpriority", "high");
  await expect(photo).toHaveAttribute("sizes", "(min-width: 1024px) 70vw, (min-width: 768px) 40vw, 100vw");
  await expect(photo).toHaveAttribute("srcset", /q=85/);
});

test("desktop sign-in uses a 70:30 photo and form split", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/login");
  const brand = page.locator('[data-slot="auth-brand"]');
  await expect(brand).toHaveAttribute("data-photo-treatment", "gradient");
  const columns = await brand.evaluate((element) =>
    getComputedStyle(element.parentElement!).gridTemplateColumns.split(" ").map((width) => Number.parseFloat(width)),
  );
  const [photoWidth = 0, formWidth = 0] = columns;
  expect(photoWidth / (photoWidth + formWidth)).toBeCloseTo(0.7, 2);
});

test("at phone width the page does not scroll sideways and the photo band is 160 px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/login");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const band = await page.locator('[data-slot="auth-brand"]').boundingBox();
  expect(band?.height).toBe(160);
});
