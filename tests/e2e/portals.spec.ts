import { expect, test } from "@playwright/test";
import { AUTH_FILE, ROLES } from "./roles";

// P1-E13-T02: each role opens its own portal home with the saved session (FR-ACC-02).
// The `setup` project writes the sessions. Without Neon secrets this file skips.
test.skip(!process.env.DEV_SEED_PASSWORD || !process.env.NEON_AUTH_BASE_URL, "needs .env.local and pnpm db:seed-dev");

for (const role of ROLES) {
  test.describe(role.name, () => {
    test.use({ storageState: AUTH_FILE(role.name) });

    test(`opens ${role.home}`, async ({ page }) => {
      await page.goto(role.home);
      await expect(page).toHaveURL(new RegExp(`${role.home}$`));
      await expect(page.getByRole("heading", { level: 1, name: role.heading })).toBeVisible();
    });

    // P3-E07-T06 (INV-24, NFR-01): the P0-E04 file spike is gone. Moved here at R7d.2: a signed-out request now goes
    // to /login (issue #93), so only a signed-in Coordinator can see the 404.
    if (role.name === "coordinator") {
      test("gets 404 for the old file spike route", async ({ page }) => {
        const res = await page.goto("/coordinator/spike-files");
        expect(res?.status()).toBe(404);
      });
    }

    // R8.8 (UX-041, UX-042): the home page does not scroll sideways on a 390 px phone (DESIGN.md §5.6).
    test("fits a 390 px phone with no sideways scroll", async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(role.home);
      await expect(page.getByRole("heading", { level: 1, name: role.heading })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    });

    test("sees Access Denied on another portal", async ({ page }) => {
      const other = ROLES.find((r) => r.name !== role.name)!;
      await page.goto(other.home);
      await expect(page.getByRole("heading", { name: "You can't open this page" })).toBeVisible();
    });

    // R4.6 (PROCESS, FR-ACC-02): the Thesis process page is for the Student only.
    test(role.name === "student" ? "opens the Thesis process page" : "is refused the Thesis process page", async ({ page }) => {
      await page.goto("/student/process");
      if (role.name === "student") {
        await expect(page.getByRole("heading", { level: 1, name: "Thesis process" })).toBeVisible();
        await expect(page.getByText("You are here")).toBeVisible();
        const nav = page.getByRole("navigation", { name: "Student menu" });
        await expect(nav.getByRole("link", { name: "Thesis process" })).toHaveAttribute("aria-current", "page");
      } else {
        await expect(page.getByRole("heading", { name: "You can't open this page" })).toBeVisible();
        await expect(page.getByRole("heading", { name: "Thesis process" })).toHaveCount(0);
      }
    });
  });
}
