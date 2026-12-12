import { expect, test } from "@playwright/test";

// The landing page loads, offers one way in (Sign in) and no sign-up (FR-ACC-01, FR-ACC-04).
test("landing page loads and links to sign-in", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("ThesIsko — PUP CpE Thesis Progress System");
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Your thesis. One clear path.");

  // Every way in goes to the sign-in page; there is no sign-up or demo link.
  const signIn = page.getByRole("link", { name: "Sign in" });
  await expect(signIn.first()).toBeVisible();
  for (const link of await signIn.all()) {
    await expect(link).toHaveAttribute("href", "/login");
  }
  await expect(page.getByRole("link", { name: /sign up|register|get started|demo/i })).toHaveCount(0);
});

test("landing page uses the brand artwork, light pattern and milestone mascot (F1, UX-D-10)", async ({ page }) => {
  await page.goto("/");
  for (const region of ["header", "footer"]) {
    await expect(page.locator(`${region} [data-slot="brand-mark"]`)).toHaveAttribute("src", "/brand/thesisko-logo-horizontal_reversed.png");
  }
  await expect(page.locator('[data-slot="landing-milestone-mascot"]')).toBeVisible();
  const pattern = await page.locator("#versions").evaluate((element) => getComputedStyle(element, "::before").backgroundImage);
  expect(pattern).toContain("book-pattern-tile_maroon-6pct_for-light.png");
  const rolesPattern = await page.locator(".landing-roles-bg").evaluate((element) => getComputedStyle(element, "::before").backgroundImage);
  expect(rolesPattern).toBe("none");
  await expect(page.locator(".landing-hero-photo img")).toHaveAttribute("fetchpriority", "high");
});

test("browser and Apple icons use the official ThesIsko symbol", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="icon"][href*="favicon.ico"]')).toBeAttached();
  await expect(page.locator('link[rel="icon"][href*="icon.png"]')).toBeAttached();
  await expect(page.locator('link[rel="apple-touch-icon"][href*="apple-icon.png"]')).toBeAttached();
});

test("landing page has no horizontal scroll on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBe(0);
});

// The header is transparent: a gap above the hero shows as a white strip.
for (const width of [360, 768, 1440]) {
  test(`hero photo starts at the top edge at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    expect((await page.locator(".landing-hero-photo").boundingBox())?.y).toBe(0);
  });
}

test.describe("Aero Shards background", () => {
  const shards = "#journey canvas";

  test("loads on a desktop", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(shards)).toBeAttached();
  });

  for (const [device, viewport] of [
    ["phone", { width: 390, height: 844 }],
    ["phone on its side", { width: 844, height: 390 }],
    ["tablet", { width: 1024, height: 1366 }],
  ] as const) {
    test(`never loads on a ${device}`, async ({ browser, baseURL }) => {
      const context = await browser.newContext({ baseURL, viewport, isMobile: true, hasTouch: true });
      const page = await context.newPage();
      await page.goto("/", { waitUntil: "networkidle" });
      // The role pills answer a tap only after hydration, when the canvas would mount.
      await page.getByRole("tab", { name: "Adviser" }).tap();
      await expect(page.getByRole("tab", { name: "Adviser" })).toHaveAttribute("aria-selected", "true");
      await expect(page.locator(shards)).toHaveCount(0);
      await context.close();
    });
  }
});

// The landing page is light only. Under a dark theme it keeps the light status tones, so text on its white cards stays readable (UX-D-01).
test("landing page keeps the light tokens under a dark theme", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  const landing = page.locator(".landing");
  const tokens = await landing.evaluate((el) => {
    const s = getComputedStyle(el);
    return { done: s.getPropertyValue("--tone-done-fg").trim().toLowerCase(), scheme: s.colorScheme };
  });
  expect(tokens).toEqual({ done: "#15803d", scheme: "light" });
});

test("role pills switch the role tile", async ({ page }) => {
  await page.goto("/");
  const panel = page.getByRole("tabpanel");
  await expect(panel.getByRole("heading", { level: 3 })).toHaveText("Student");

  await page.getByRole("tab", { name: "Panel Member" }).click();
  await expect(page.getByRole("tab", { name: "Panel Member" })).toHaveAttribute("aria-selected", "true");
  await expect(panel.getByRole("heading", { level: 3 })).toHaveText("Panel Member");

  // Arrow keys move to the next pill and select it.
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Coordinator" })).toBeFocused();
  await expect(panel.getByRole("heading", { level: 3 })).toHaveText("Coordinator");
});
