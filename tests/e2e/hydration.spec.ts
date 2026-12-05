import { expect, test, type Browser } from "@playwright/test";
import { AUTH_FILE, ROLES, type RoleName } from "./roles";

// Hydration guard (NFR-04, UX-D-01): each page hydrates with no console error, in light and dark. A mismatch makes
// React drop the server HTML and render the tree again on the client; it then also logs "Encountered a script tag"
// for the theme script. This test uses a clean browser, so an error here comes from the app, not from an extension.
const PUBLIC = ["/", "/login"];
const STUDENT = ["/student/process", "/student/documents", "/student/schedule"];
const signedIn = !!process.env.DEV_SEED_PASSWORD && !!process.env.NEON_AUTH_BASE_URL;

async function errorsOn(browser: Browser, path: string, colorScheme: "light" | "dark", role?: RoleName) {
  const context = await browser.newContext({ colorScheme, storageState: role ? AUTH_FILE(role) : undefined });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().split("\n")[0] ?? ""); });
  page.on("pageerror", (e) => errors.push(e.message.split("\n")[0] ?? ""));
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(500); // a recoverable hydration error is logged after hydration ends
  await context.close();
  return errors;
}

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`hydration, ${colorScheme}`, () => {
    for (const path of PUBLIC) {
      test(`${path} hydrates with no console error`, async ({ browser }) => {
        expect(await errorsOn(browser, path, colorScheme)).toEqual([]);
      });
    }
    for (const role of ROLES) {
      const paths = role.name === "student" ? [role.home, ...STUDENT] : [role.home];
      for (const path of paths) {
        test(`${path} (${role.name}) hydrates with no console error`, async ({ browser }) => {
          test.skip(!signedIn, "needs .env.local and pnpm db:seed-dev");
          expect(await errorsOn(browser, path, colorScheme, role.name)).toEqual([]);
        });
      }
    }
  });
}
