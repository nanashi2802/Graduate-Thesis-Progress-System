import { expect, test } from "@playwright/test";
import { ROLES } from "./roles";

// Issue #93: a signed-out portal link returns to that link after the sign-in (FR-ACC-01, FR-ACC-02, NFR-01).
// Like shell.spec.ts, it needs Neon Auth and the fake users, so it runs locally only (AD-A-002).
const password = process.env.DEV_SEED_PASSWORD;
test.skip(!password || !process.env.NEON_AUTH_BASE_URL, "needs .env.local and pnpm db:seed-dev");

test("a signed-out portal link goes to /login at once, and the sign-in returns to it", async ({ page }) => {
  const response = await page.goto("/student/schedule?from=test");
  // A server redirect: no portal page or skeleton rendered first.
  expect(response?.request().redirectedFrom()).toBeTruthy();
  await expect(page).toHaveURL(/\/login(\?|$)/);
  await expect(page.getByRole("navigation", { name: "Student menu" })).toHaveCount(0);
  await expect(page.getByText("Thesis process")).toHaveCount(0);

  await page.getByLabel("Email address").fill(ROLES[0].email);
  await page.getByLabel("Password").fill(password!);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/student\/schedule\?from=test$/);
  expect((await page.context().cookies()).map((c) => c.name)).not.toContain("return_to");
});
