import { expect, test } from "@playwright/test";

// The privacy notice is public and reachable from the sign-in page (NFR-07).
test("the sign-in page links to the privacy notice, which needs no account", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("link", { name: "Privacy notice" }).click();
  await expect(page).toHaveURL(/\/privacy$/);
  await expect(page.getByRole("heading", { level: 1, name: "Privacy notice" })).toBeVisible();
  await expect(page.getByText("PUP has not approved this notice.")).toBeVisible();
});
