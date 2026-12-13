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

test("the title, the fields and the footnote start on one line", async ({ page }) => {
  for (const width of [1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/login");
    const field = (await page.getByLabel("Email address", { exact: true }).boundingBox())!.x;
    expect((await page.getByRole("heading", { level: 1 }).boundingBox())!.x).toBeCloseTo(field, 0);
    expect((await page.locator("footer p").first().boundingBox())!.x).toBeCloseTo(field, 0);
  }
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

test("login has a plain footnote and a high-priority campus photo", async ({ page }) => {
  await page.goto("/login");
  const footnote = await page.locator("footer").evaluate((element) => ({ image: getComputedStyle(element).backgroundImage, layers: element.childElementCount }));
  const photo = page.locator('[data-slot="auth-brand"] img[data-nimg="fill"]');

  expect(footnote).toEqual({ image: "none", layers: 1 });
  await expect(photo).toHaveAttribute("fetchpriority", "high");
  await expect(photo).toHaveAttribute("sizes", "(min-width: 1024px) max(70vw, 134vh), (min-width: 768px) and (orientation: landscape) max(50vw, 134vh), 150vw");
  await expect(photo).toHaveAttribute("srcset", /q=85/);
});

test("desktop sign-in uses a 70:30 photo and form split", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/login");
  const brand = page.locator('[data-slot="auth-brand"]');
  const columns = await brand.evaluate((element) =>
    getComputedStyle(element.parentElement!).gridTemplateColumns.split(" ").map((width) => Number.parseFloat(width)),
  );
  const [photoWidth = 0, formWidth = 0] = columns;
  expect(photoWidth / (photoWidth + formWidth)).toBeCloseTo(0.7, 2);
});

// Spec §5.1a: the white text reaches 4.5:1 on the brightest pixel of the photo under it, without its text shadow.
for (const [width, height] of [[1024, 768], [1366, 640], [1440, 900], [1920, 1080]] as const) {
  test(`white text on the photo reaches 4.5:1 at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/login", { waitUntil: "networkidle" });
    const boxes = await page.locator('[data-slot="auth-brand"] p').evaluateAll((lines) =>
      lines.flatMap((line) => {
        line.parentElement!.style.cssText = "color: transparent; text-shadow: none";
        const range = document.createRange();
        range.selectNodeContents(line);
        return [...range.getClientRects()].map(({ x, y, width, height }) => ({ x, y, width, height }));
      }),
    );
    expect(boxes.length).toBeGreaterThan(1);
    const shot = (await page.screenshot()).toString("base64");
    const lowest = await page.evaluate(
      async ({ shot, boxes }) => {
        const image = new Image();
        image.src = `data:image/png;base64,${shot}`;
        await image.decode();
        const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
        const context = canvas.getContext("2d")!;
        context.drawImage(image, 0, 0);
        const linear = (value: number) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4);
        let brightest = 0;
        for (const box of boxes) {
          const { data } = context.getImageData(box.x, box.y, box.width, box.height);
          for (let i = 0; i < data.length; i += 4) {
            brightest = Math.max(brightest, 0.2126 * linear(data[i]!) + 0.7152 * linear(data[i + 1]!) + 0.0722 * linear(data[i + 2]!));
          }
        }
        return 1.05 / (brightest + 0.05);
      },
      { shot, boxes },
    );
    expect(lowest).toBeGreaterThanOrEqual(4.5);
  });
}

for (const [width, height] of [[1440, 900], [1366, 768], [1366, 640], [1024, 768], [768, 1024], [390, 844], [375, 667], [360, 640]] as const) {
  test(`sign-in fits one screen at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/login");
    await expect(page.getByRole("button", { name: "Forgot password" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
  });
}

test("the photo stays in place when the reset form makes the page scroll", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 640 });
  await page.goto("/login");
  await page.getByRole("button", { name: "Forgot password" }).click();
  await page.getByRole("button", { name: "Send reset link" }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("button", { name: "Send reset link" })).toBeInViewport();
  const brand = await page.locator('[data-slot="auth-brand"]').boundingBox();
  expect(brand).toMatchObject({ y: 0, height: 640 });
});

test("an upright tablet stacks the photo over the form, and a landscape one splits them", async ({ page }) => {
  const brand = page.locator('[data-slot="auth-brand"]');
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/login");
  expect(await brand.boundingBox()).toMatchObject({ width: 768, height: 288 });
  await page.setViewportSize({ width: 900, height: 800 });
  expect(await brand.boundingBox()).toMatchObject({ width: 450, height: 800 });
});

test("at phone width the page does not scroll sideways and the photo band is 160 px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/login");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const band = await page.locator('[data-slot="auth-brand"]').boundingBox();
  expect(band?.height).toBe(160);
});
