import { expect, test, type Page } from "@playwright/test";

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

// The logo reveal holds the hero text, so the reader can end it at any time, also while its images load (DESIGN.md §5.7).
for (const [name, skip] of [
  ["a key press", (page: Page) => page.keyboard.press("a")],
  ["a scroll", (page: Page) => page.mouse.wheel(0, 900)],
  ["a click", (page: Page) => page.mouse.click(720, 600)],
] as const) {
  test(`${name} ends the logo reveal while its images load`, async ({ page }) => {
    await page.route("**/brand/novie/*.webp", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      await route.continue();
    });
    await page.goto("/", { waitUntil: "commit" });
    const html = page.locator("html");
    await expect(html).toHaveAttribute("data-reveal", "load");
    await skip(page);
    await expect(html).not.toHaveAttribute("data-reveal", /./, { timeout: 500 });
    // It does not come back when the images are there.
    await page.waitForFunction(() => [...document.querySelectorAll<HTMLImageElement>(".hero-reveal .novie img")].every((image) => image.complete));
    await page.waitForTimeout(300);
    await expect(html).not.toHaveAttribute("data-reveal", /./);
    await expect(page.locator(".hero-reveal")).toBeHidden();
  });
}

// Novie hops in the logo reveal at every size, also where the curve is below the fold (owner, 13 Dec 2026; DESIGN.md §5.7).
for (const [width, height] of [[320, 568], [390, 844], [844, 390], [768, 1024], [1024, 600], [1440, 900]] as const) {
  test(`Novie hops across the screen in the logo reveal at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/", { waitUntil: "commit" });
    await expect(page.locator("html")).toHaveAttribute("data-reveal", "run", { timeout: 10_000 });
    const novie = page.locator('.hero-reveal [data-part="novie"]');
    // At rest on Clearance, when the book opens: whole on the screen, at the right, above the last dot.
    await expect(novie).toHaveAttribute("data-pose", "think2", { timeout: 10_000 });
    const box = (await novie.boundingBox())!;
    const dot = (await page.locator(".page-curve-dot").last().boundingBox())!;
    expect(box.x).toBeGreaterThan(width / 2);
    expect(box.y).toBeGreaterThan(0);
    expect(dot.y + dot.height).toBeLessThan(height);
    expect(Math.abs(box.y + box.height - dot.y)).toBeLessThan(30);
    // The whole logo does not touch Novie.
    await expect(page.locator('.hero-reveal [data-part="full"]')).toHaveCSS("opacity", "1", { timeout: 10_000 });
    const logo = (await page.locator('.hero-reveal [data-part="full"]').boundingBox())!;
    expect(logo.x + logo.width <= box.x || logo.y + logo.height <= box.y).toBe(true);
    // After the leap, the curve is back in its place.
    await expect(page.locator("html")).not.toHaveAttribute("data-reveal-novie", /./, { timeout: 15_000 });
    await expect(page.locator(".page-curve")).toHaveCSS("translate", "none");
  });
}

// src/lib/hydration-guard.ts: an extension can put an element first in <body> before React loads.
test("an element from a browser extension does not break hydration", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && /hydrat|#418|#423/i.test(message.text()) && errors.push(message.text()));
  await page.addInitScript(() => {
    new MutationObserver((_, observer) => {
      if (!document.body) return;
      observer.disconnect();
      document.body.prepend(Object.assign(document.createElement("div"), { id: "extension" }));
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto("/");
  await page.getByRole("tab", { name: "Adviser" }).click();
  await expect(page.getByRole("tab", { name: "Adviser" })).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#extension")).toBeAttached();
  expect(errors).toEqual([]);
});

// Novie goes with the reader: nine stands, one Novie at a time (FR-ACC-01, DESIGN.md §5.7).
test.describe("Novie on the landing page", () => {
  const card = '[data-slot="landing-milestone-mascot"]';
  const guide = '[data-slot="novie-guide"]';
  const hit = '[data-slot="novie-hit"]';
  const scrollTo = (page: Page, top: number) => page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), top);
  /** Ends the logo reveal and waits for the pose files. */
  const start = async (page: Page) => {
    await page.goto("/");
    await page.keyboard.press("a");
    await page.waitForFunction(() => {
      const images = [...document.querySelectorAll<HTMLImageElement>('[data-slot="novie-guide"] img[src]')];
      return images.length > 0 && images.every((image) => image.complete);
    });
  };

  test("lands on each stand, and goes back to the hero card", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const poses = { curve: "idea", journey: "presentation", "roles-title": "standard", "role-card": "proud", comments: "laptop", "version-history": "presentation2", result: "think2", footer: "standard" };
    for (const [id, pose] of Object.entries(poses)) {
      const mark = page.locator(`[data-novie-stand="${id}"]`);
      await scrollTo(page, await mark.evaluate((el) => el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.6));
      await expect(page.locator(guide)).toHaveAttribute("data-pose", pose);
      await expect(page.locator(hit)).toBeVisible();
      await expect(page.locator(guide)).toHaveCSS("opacity", "1");
      await expect(page.locator(card)).toHaveCSS("opacity", "0");
      // The feet are on the ground of the stand, after the card has faded in.
      await expect
        .poll(async () => {
          const box = (await page.locator(guide).boundingBox())!;
          const ground = (await mark.boundingBox())!;
          return Math.max(Math.abs(box.x + box.width / 2 - ground.x), Math.abs(box.y + box.height * 0.9375 - ground.y));
        })
        .toBeLessThan(3);
    }
    await scrollTo(page, 0);
    await expect(page.locator(card)).toHaveCSS("opacity", "1");
    await expect(page.locator(guide)).toHaveCSS("opacity", "0");
  });

  test("answers a hover and a click", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const mark = page.locator('[data-novie-stand="comments"]');
    await scrollTo(page, await mark.evaluate((el) => el.getBoundingClientRect().top + window.scrollY - 500));
    await expect(page.locator(guide)).toHaveAttribute("data-pose", "laptop");
    await page.locator(hit).hover();
    await expect(page.locator(guide)).toHaveAttribute("data-pose", "focused");
    await page.mouse.down();
    await page.mouse.up();
    await expect(page.locator(guide)).toHaveAttribute("data-pose", "focused2");
  });

  for (const [name, width, reducedMotion] of [["a phone", 390, "no-preference"], ["reduced motion", 1440, "reduce"]] as const) {
    test(`stays in the hero card with ${name}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ reducedMotion });
      await page.goto("/", { waitUntil: "networkidle" });
      await page.keyboard.press("a");
      await scrollTo(page, 1200);
      await page.waitForTimeout(800);
      await expect(page.locator(card)).toHaveCSS("opacity", "1");
      await expect(page.locator(guide)).toHaveCSS("opacity", "0");
    });
  }
});

test("browser and Apple icons use the official ThesIsko symbol", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="icon"][href*="favicon.ico"]')).toBeAttached();
  await expect(page.locator('link[rel="icon"][href*="icon.png"]')).toBeAttached();
  await expect(page.locator('link[rel="apple-touch-icon"][href*="apple-icon.png"]')).toBeAttached();
});

test("only the landing page hides the scroll bar, and it still scrolls", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveCSS("scrollbar-width", "none");
  await page.keyboard.press("End");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
  await page.goto("/login");
  await expect(page.locator("html")).toHaveCSS("scrollbar-width", "auto");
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
    // It loads after the logo reveal, which plays for about 5.5 seconds before the hero.
    await expect(page.locator(shards)).toBeAttached({ timeout: 15_000 });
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
