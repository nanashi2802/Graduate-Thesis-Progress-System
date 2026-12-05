import { expect, test, type Page } from "@playwright/test";
import { AUTH_FILE, ROLES } from "./roles";

// Issue #91 (FR-ACC-01, FR-ACC-08, BR-18): the Account settings sheet of each role, and the domain
// check of "Forgot password". It changes no seed password and sends no email.
test.skip(!process.env.DEV_SEED_PASSWORD || !process.env.NEON_AUTH_BASE_URL, "needs .env.local and pnpm db:seed-dev");

async function openAccountSettings(page: Page) {
  await page.locator('header button[aria-haspopup="menu"]').click();
  await page.getByRole("menuitem", { name: "Account settings" }).click();
  const sheet = page.getByRole("dialog", { name: "Account settings" });
  await expect(sheet).toBeVisible();
  return sheet;
}

const LABEL = { student: "Student", adviser: "Adviser", panel: "Panel Member", coordinator: "Coordinator" } as const;

for (const role of ROLES) {
  test.describe(`account settings, ${role.name}`, () => {
    test.use({ storageState: AUTH_FILE(role.name) });

    test("opens from the user menu and shows the own account", async ({ page }) => {
      await page.goto(role.home);
      const sheet = await openAccountSettings(page);
      // The development data can hold another app address for a seed user, so the check is the
      // role of this account and a fake address (AGENTS.md §11).
      await expect(sheet.getByRole("definition").nth(1)).toContainText("@example.test");
      await expect(sheet.getByRole("definition").nth(2)).toHaveText(LABEL[role.name]);
      await expect(sheet.getByText("To change your name or email address, ask the Coordinator.")).toBeVisible();
    });
  });
}

test.describe("account settings, actions", () => {
  test.use({ storageState: AUTH_FILE("student") });

  test("refuses a wrong current password", async ({ page }) => {
    await page.goto("/student/dashboard");
    const sheet = await openAccountSettings(page);
    await sheet.getByLabel("Current password").fill("not-the-current-password");
    await sheet.getByLabel("New password", { exact: true }).fill("a new fake password");
    await sheet.getByLabel("Type the new password again").fill("a new fake password");
    await sheet.getByRole("button", { name: "Change password" }).click();
    await expect(sheet.getByRole("alert")).toContainText("The current password is not correct.");
  });

  test("opens the email preferences", async ({ page }) => {
    await page.goto("/student/dashboard");
    const sheet = await openAccountSettings(page);
    await sheet.getByRole("button", { name: "Email preferences" }).click();
    await expect(page.getByRole("dialog", { name: "Email preferences" })).toBeVisible();
  });
});

test("Forgot password refuses a domain that does not exist", async ({ page }) => {
  await page.goto("/login");
  await page.getByText("Forgot password").click();
  await page.getByLabel("Email address for the reset link").fill("someone@no-such-domain.invalid");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("This email domain does not exist or does not accept email. Check the address.")).toBeVisible();
});
