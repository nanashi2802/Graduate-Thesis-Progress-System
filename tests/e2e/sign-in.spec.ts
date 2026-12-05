import { expect, test } from "@playwright/test";

// P0-E03: sign-in and route access (FR-ACC-01, FR-ACC-02, D-23).
// It needs Neon Auth and the fake users from `pnpm db:seed-dev`, so it runs locally only.
// CI has no Neon secrets (AD-A-002), so it skips there.
const password = process.env.DEV_SEED_PASSWORD;
test.skip(!password || !process.env.NEON_AUTH_BASE_URL, "needs .env.local and pnpm db:seed-dev");

async function signIn(page: import("@playwright/test").Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password!);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

test("a signed-out user goes to /login, with the link in next (issue #93)", async ({ page }) => {
  await page.goto("/student/dashboard");
  await expect(page).toHaveURL(/\/login\?next=%2Fstudent%2Fdashboard$/);
});

// R7d.2 with issue #93 (FR-ACC-01, D-23): the sign-in page shows at once, with no portal skeleton, and the sign-in
// opens the link the user opened, with its query. It replaces the plain "reaches the Student portal" test, because
// `auth.setup.ts` signs in each role to its home page: Neon Auth limits sign-ins from the one server address, so
// this file keeps its number of sign-ins. A `next` of another portal is a unit test (`auth-after-sign-in.test.ts`).
test("a signed-out deep link signs in to the same link, with its query (issue #93)", async ({ page }) => {
  const seen: string[] = [];
  page.on("response", (r) => {
    if (r.request().isNavigationRequest()) seen.push(`${r.status()} ${new URL(r.url()).pathname}`);
  });
  await page.goto("/student/documents?from=link");
  await expect(page).toHaveURL(/\/login\?next=%2Fstudent%2Fdocuments%3Ffrom%3Dlink$/);
  await expect(page.locator("aside nav")).toHaveCount(0);
  expect(seen[0], "the proxy answered with a redirect, not the portal page").toBe("307 /student/documents");
  await page.getByLabel("Email address").fill("student@example.test");
  await page.getByLabel("Password").fill(password!);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/student\/documents\?from=link$/);
});

test("a Student sees Access Denied on the Coordinator portal", async ({ page }) => {
  await signIn(page, "student@example.test");
  await page.waitForURL(/\/student\/dashboard$/);
  await page.goto("/coordinator/dashboard");
  // Issue #94: one page for each refusal. It names no role, and it leads to the user's own pages.
  await expect(page.getByRole("heading", { name: "You can't open this page" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Go to my dashboard" })).toHaveAttribute("href", "/student/dashboard");
  await expect(page.getByRole("button", { name: "Sign in with another account" })).toBeVisible();
  await expect(page.locator("body")).not.toContainText(/another role|Coordinator/);
});

test("a wrong password does not sign in", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email address").fill("student@example.test");
  await page.getByLabel("Password").fill("not-the-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText("The email address or the password is not correct.")).toBeVisible();
});

test("a Neon Auth user with no app account is signed out at once (D-23)", async ({ page }) => {
  await signIn(page, "stranger@example.test");
  await expect(page).toHaveURL(/\/login\?error=no_account$/);
  await expect(page.getByText(/This sign-in has no account/)).toBeVisible();
  await page.goto("/student/dashboard");
  await expect(page).toHaveURL(/\/login\?next=%2Fstudent%2Fdashboard$/);
});
