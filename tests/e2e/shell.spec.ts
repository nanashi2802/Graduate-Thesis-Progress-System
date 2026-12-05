import { neon } from "@neondatabase/serverless";
import { expect, test, type Page } from "@playwright/test";
import { AUTH_FILE } from "./roles";

// R2.8 (DESIGN.md §5.1, §10, BR-18): the app shell. Skip link first, the sidebar marks the current page,
// a locked item names its reason, the drawer and the sheets close with Escape and give focus back.
test.skip(!process.env.DEV_SEED_PASSWORD || !process.env.NEON_AUTH_BASE_URL, "needs .env.local and pnpm db:seed-dev");

// A navigation request of the App Router to one path: an RSC request that is not a prefetch.
function navRequests(page: Page, path: string) {
  const seen: string[] = [];
  page.on("request", (r) => {
    const h = r.headers();
    if (h["rsc"] !== "1" || h["next-router-prefetch"] || h["next-router-segment-prefetch"]) return;
    if (new URL(r.url()).pathname === path) seen.push(r.url());
  });
  return seen;
}

// R7a.11 step 4 (issue #92, UX-D-15, NFR-04): the destination skeleton shows before the server answers. The test
// holds each navigation request for 2 s (plain `page.route`, no `@next/playwright`), clicks each open sidebar
// item, and sees the loading.tsx blocks while the request is still held. Production build only: `pnpm dev` does
// not prefetch, so there the skeleton waits for the server.
const MENU = { student: "Student menu", adviser: "Adviser menu", panel: "Panel Member menu", coordinator: "Coordinator menu" } as const;

async function skeletonForEachItem(page: Page, role: keyof typeof MENU) {
  const home = `/${role}/dashboard`;
  const menu = MENU[role];
  test.setTimeout(120_000); // each item is held for 2 s, then rendered
  let held = 0;
  let answered = 0;
  await page.route(new RegExp(`/${role}/`), async (route) => {
    const h = route.request().headers();
    const nav = h["rsc"] === "1" && !h["next-router-prefetch"] && !h["next-router-segment-prefetch"];
    if (!nav) return route.continue();
    held++;
    await new Promise((r) => setTimeout(r, 2000));
    answered++;
    await route.continue();
  });
  await page.goto(home);
  const nav = page.locator(`aside nav[aria-label="${menu}"]:not([aria-busy])`);
  await expect(nav.getByRole("link").first()).toBeVisible();
  const hrefs = (await nav.getByRole("link").evaluateAll((as) => as.map((a) => a.getAttribute("href")!))).filter((h) => h !== home && !h.includes("#"));
  expect(hrefs.length).toBeGreaterThan(0);
  for (const href of hrefs) {
    await page.goto(home);
    await expect(nav.getByRole("link").first()).toBeVisible();
    await page.waitForLoadState("networkidle"); // the prefetches are done
    const before = answered;
    await nav.locator(`a[href="${href}"]`).click();
    await expect(page.locator("main [aria-busy='true'][data-page]"), href).toBeVisible({ timeout: 1000 });
    expect(answered, `${href}: the skeleton came after the answer`).toBe(before);
    await expect(page.locator("main [aria-busy='true'][data-page]")).toHaveCount(0, { timeout: 30000 });
    await expect(page).toHaveURL(new RegExp(`${href}$`));
  }
  expect(held).toBeGreaterThanOrEqual(hrefs.length);
}

test.describe("shell", () => {
  test.use({ storageState: AUTH_FILE("student") });

  test("starts with a skip link to the main region", async ({ page }) => {
    await page.goto("/student/dashboard");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await expect(skip).toHaveAttribute("href", "#main");
    await expect(page.locator("main#main")).toHaveCount(1);
  });

  test("marks the current page in the sidebar and gives each locked item a reason", async ({ page }) => {
    await page.goto("/student/dashboard");
    const nav = page.getByRole("navigation", { name: "Student menu" });
    await expect(nav.getByRole("link", { name: "Dashboard" })).toHaveAttribute("aria-current", "page");
    const locked = nav.locator('[aria-disabled="true"]');
    for (const el of await locked.all()) {
      const id = await el.getAttribute("aria-describedby");
      expect(id).toBeTruthy();
      await expect(page.locator(`[id="${id}"]`)).not.toBeEmpty();
    }
  });

  // R8.7 (issue #96, UX-P-08, BR-18): a click on a locked item shows its reason; keyboard focus shows it too; Escape
  // closes it and focus stays on the item. The seeded Student has at least one locked item (Clearance before Milestone 3).
  test("a click and keyboard focus on a locked item show its reason; Escape closes it", async ({ page }) => {
    await page.goto("/student/dashboard");
    const nav = page.locator('aside nav[aria-label="Student menu"]:not([aria-busy])');
    const item = nav.locator('[data-locked="true"]').first();
    await expect(item).toBeVisible();
    const reason = (await page.locator(`[id="${await item.getAttribute("aria-describedby")}"]`).textContent()) ?? "";
    const hint = page.locator('[data-slot="locked-hint"]');
    await item.click({ force: true }); // aria-disabled: Playwright waits for "enabled" without force
    await expect(hint).toHaveText(reason);
    await expect(item).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(hint).toHaveCount(0);
    await expect(item).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(item).toBeFocused();
    await expect(hint).toHaveText(reason);
  });

  // R8.9 keyboard pass (WCAG 2.4.3, 2.4.7): Tab from a locked item with its reason open moves to the next item, never
  // to the page body (the popover's focus guards took one Tab before the fix).
  test("Tab from a locked item with its reason open goes to the next item", async ({ page }) => {
    await page.goto("/student/dashboard");
    const nav = page.locator('aside nav[aria-label="Student menu"]:not([aria-busy])');
    const items = nav.locator('a, [data-locked="true"]');
    const locked = nav.locator('[data-locked="true"]').first();
    await expect(locked).toBeVisible();
    const all = await items.evaluateAll((els) => els.map((e) => e.textContent ?? ""));
    const at = all.indexOf((await locked.textContent()) ?? "");
    await page.keyboard.press("Tab"); // skip link
    while (!(await locked.evaluate((e) => e === document.activeElement))) await page.keyboard.press("Tab");
    await expect(page.locator('[data-slot="locked-hint"]')).toHaveCount(1);
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe("BODY");
    if (at + 1 < all.length) await expect(items.nth(at + 1)).toBeFocused();
    await expect(page.locator('[data-slot="locked-hint"]')).toHaveCount(0);
  });

  // R7a.11 step 2 (issue #90, UX-D-17): a plain click on the current page starts no server render.
  test("a click on the current page starts no navigation; Ctrl and middle click still open it", async ({ page, context }) => {
    await page.goto("/student/dashboard");
    const nav = page.locator('aside nav[aria-label="Student menu"]:not([aria-busy])');
    const current = nav.getByRole("link", { name: "Dashboard" });
    await expect(current).toHaveAttribute("aria-current", "page");
    await page.waitForLoadState("networkidle");
    const seen = navRequests(page, "/student/dashboard");
    for (let i = 0; i < 3; i++) await current.click();
    await page.waitForTimeout(800);
    expect(seen).toHaveLength(0);
    await expect(page).toHaveURL(/\/student\/dashboard$/);
    for (const click of [() => current.click({ modifiers: ["ControlOrMeta"] }), () => current.click({ button: "middle" })]) {
      const [tab] = await Promise.all([context.waitForEvent("page"), click()]);
      await tab.waitForLoadState("domcontentloaded");
      expect(new URL(tab.url()).pathname).toBe("/student/dashboard");
      await tab.close();
    }
  });

  test("shows the destination skeleton before the server answers, for each sidebar item", ({ page }) => skeletonForEachItem(page, "student"));

  test("closes the notification sheet with Escape and returns focus to the bell", async ({ page }) => {
    await page.goto("/student/dashboard");
    const bell = page.getByRole("button", { name: /^Notifications/ });
    await bell.click();
    await expect(page.getByRole("dialog", { name: "Notifications" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Notifications" })).toBeHidden();
    await expect(bell).toBeFocused();
  });

  test.describe("tablet", () => {
    test.use({ viewport: { width: 768, height: 1024 } });

    test("opens the sidebar drawer, closes it with Escape and returns focus", async ({ page }) => {
      await page.goto("/student/dashboard");
      const open = page.getByRole("button", { name: "Open menu" });
      await open.click();
      const drawer = page.getByRole("dialog", { name: "Student menu" });
      await expect(drawer).toBeVisible();
      await expect(drawer.getByRole("link", { name: "Dashboard" })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(drawer).toBeHidden();
      await expect(open).toBeFocused();
    });

    // R8.7 (issue #96, UX-P-08, BR-18): on a tablet a tap on a locked item shows its reason, and the drawer stays open.
    test.describe("touch", () => {
      test.use({ hasTouch: true });

      test("a tap on a locked item in the drawer shows its reason; the drawer stays open", async ({ page }) => {
        await page.goto("/student/dashboard");
        await page.getByRole("button", { name: "Open menu" }).tap();
        const drawer = page.getByRole("dialog", { name: "Student menu" });
        await expect(drawer).toBeVisible();
        const item = drawer.locator('[data-locked="true"]').first();
        await expect(item).toBeVisible();
        const reason = (await page.locator(`[id="${await item.getAttribute("aria-describedby")}"]`).textContent()) ?? "";
        await item.tap({ force: true });
        await expect(page.locator('[data-slot="locked-hint"]')).toHaveText(reason);
        await expect(drawer).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(page.locator('[data-slot="locked-hint"]')).toHaveCount(0);
        await expect(drawer).toBeVisible();
      });
    });

    // R7a.11 step 2 (issue #90): the click on the current page still closes the drawer.
    test("closes the drawer on a click on the current page, with no navigation", async ({ page }) => {
      await page.goto("/student/dashboard");
      await page.waitForLoadState("networkidle");
      const seen = navRequests(page, "/student/dashboard");
      await page.getByRole("button", { name: "Open menu" }).click();
      const drawer = page.getByRole("dialog", { name: "Student menu" });
      await drawer.getByRole("link", { name: "Dashboard" }).click();
      await expect(drawer).toBeHidden();
      await page.waitForTimeout(800);
      expect(seen).toHaveLength(0);
    });
  });
});

// R3.10 (R3-h A, UX-010, BR-19), on the C4 inbox since R7d.21: Verify asks once more. Escape closes the dialog, focus
// returns to the opener, and nothing is recorded. The dev data (UX-X-06: no re-seed) may have no waiting scan; then
// only the empty state is checked, and the test says so.
test.describe("confirm dialog on C4 Verify", () => {
  test.use({ storageState: AUTH_FILE("coordinator") });

  test("Verify opens the dialog; Escape records nothing", async ({ page }, info) => {
    await page.goto("/coordinator/documents");
    await expect(page.getByRole("tab", { name: /^Scans to check/ })).toBeVisible();
    await page.waitForLoadState("networkidle");
    const list = page.locator("main [data-region='list']");
    if ((await list.count()) === 0) {
      await expect(page.getByText("No scans are waiting.")).toBeVisible();
      info.annotations.push({ type: "gap", description: "No waiting scan in the dev data: the dialog path did not run." });
      return;
    }
    const ids = () => list.getByRole("link").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    const before = await ids();
    const opener = page.getByRole("button", { name: "Verify", exact: true });
    await opener.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: /^Verify .+ for .+\?$/ });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
    await page.reload();
    await expect(list.getByRole("link").first()).toBeVisible();
    expect(await ids()).toEqual(before);
  });
});

// R7a.11 step 2 (issue #90): the item still navigates when the page is not exactly the item. No sidebar item has a
// child route today (the unit test covers that case); C4 with a query is the live case of the same kind. The click
// also goes back to the first tab (R7d.21).
test.describe("sidebar item on its route with a query", () => {
  test.use({ storageState: AUTH_FILE("coordinator") });

  test("Documents on the All documents tab goes back to the scans to check", async ({ page }) => {
    await page.goto("/coordinator/documents?tab=all");
    await expect(page.getByRole("tab", { name: "All documents" })).toHaveAttribute("aria-selected", "true");
    await page.waitForLoadState("networkidle");
    const item = page.locator('aside nav[aria-label="Coordinator menu"]:not([aria-busy])').getByRole("link", { name: "Documents" });
    await expect(item).toHaveAttribute("aria-current", "page");
    await item.click();
    await expect(page).toHaveURL(/\/coordinator\/documents$/);
    await expect(page.getByRole("tab", { name: /^Scans to check/ })).toHaveAttribute("aria-selected", "true");
  });
});

// R7b.7: the same check on the Adviser menu, for the 5 R7b loading shapes.
test.describe("shell, Adviser", () => {
  test.use({ storageState: AUTH_FILE("adviser") });
  test("shows the destination skeleton before the server answers, for each sidebar item", ({ page }) => skeletonForEachItem(page, "adviser"));
});

// R7d.11: the same check on the Coordinator menu (gate 1 screens and the new Audit item, with its loading shape).
test.describe("shell, Coordinator", () => {
  test.use({ storageState: AUTH_FILE("coordinator") });
  test("shows the destination skeleton before the server answers, for each sidebar item", ({ page }) => skeletonForEachItem(page, "coordinator"));
});

// R7c.6: the same check on the Panel Member menu, for the 4 R7c loading shapes.
test.describe("shell, Panel Member", () => {
  test.use({ storageState: AUTH_FILE("panel") });
  test("shows the destination skeleton before the server answers, for each sidebar item", ({ page }) => skeletonForEachItem(page, "panel"));
});

// Issue #95 (FR-NTF-01, UX-011, UX-D-16): "Mark read" shows its pending state at the click, on the production build.
test.describe("shell, notification sheet", () => {
  test.use({ storageState: AUTH_FILE("panel") });

  test("Mark read and Mark all read show Marking… until the server answers", async ({ page }) => {
    // Two unread rows for the fake Panel Member of `pnpm db:seed-dev`. The test removes them.
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`insert into app.notification (recipient_user_id, event_code)
      select a.id, 'B3' from app.app_user a join neon_auth."user" u on u.id::text = a.auth_user_id cross join generate_series(1, 2)
      where u.email = 'panel@example.test' returning id`;
    try {
      expect(rows).toHaveLength(2);
      await page.goto("/panel/dashboard");
      // Hold each server action, so the pending state stays long enough to read.
      await page.route("**/*", async (route) => {
        if (route.request().headers()["next-action"]) await new Promise((r) => setTimeout(r, 2000));
        await route.continue();
      });
      await page.getByRole("button", { name: /^Notifications,/ }).click();
      const sheet = page.getByRole("dialog", { name: "Notifications" });
      const unread = sheet.getByText("Unread.");
      const marking = sheet.getByRole("button", { name: "Marking…" });
      await expect(unread.first()).toBeAttached();
      const before = await unread.count();
      await sheet.getByRole("button", { name: "Mark read", exact: true }).first().click();
      await expect(marking).toBeVisible({ timeout: 1500 });
      await expect(unread).toHaveCount(before - 1);
      await sheet.getByRole("button", { name: "Mark all read" }).click();
      await expect(marking).toBeVisible({ timeout: 1500 });
      await expect(unread).toHaveCount(0);
    } finally {
      await sql`delete from app.notification where id = any(${rows.map((r) => r.id)})`;
    }
  });
});

// Issue #82 (FR-NTF-01): a click on a notification opens the matter and closes the sheet.
test.describe("shell, open a notification", () => {
  test.use({ storageState: AUTH_FILE("adviser") });

  test("goes to the page, closes the sheet and marks the row read, also on the page itself", async ({ page }) => {
    const sql = neon(process.env.DATABASE_URL!);
    // Two fake reminder rows for the Adviser of `pnpm db:seed-dev`. A reminder goes to the home page.
    const rows = await sql`insert into app.notification (recipient_user_id, event_code, target_table, target_id)
      select a.id, 'A4', 'thesis_instance', gen_random_uuid() from app.app_user a
      join neon_auth."user" u on u.id::text = a.auth_user_id cross join generate_series(1, 2)
      where u.email = 'adviser@example.test' returning id`;
    try {
      expect(rows).toHaveLength(2);
      await page.goto("/adviser/availability");
      await page.route("**/*", async (route) => {
        if (route.request().headers()["next-action"]) await new Promise((r) => setTimeout(r, 2000));
        await route.continue();
      });
      const bell = page.getByRole("button", { name: /^Notifications,/ });
      const sheet = page.getByRole("dialog", { name: "Notifications" });
      const first = sheet.getByRole("button", { name: /The defense is near/ }).first();
      await bell.click();
      await first.click();
      await expect(sheet.getByRole("button", { name: "Opening…" })).toBeVisible({ timeout: 1500 });
      await expect(page).toHaveURL(/\/adviser\/dashboard$/);
      await expect(sheet).toBeHidden();
      const read = await sql`select count(*)::int as n from app.notification where id = any(${rows.map((r) => r.id)}) and read_at is not null`;
      expect(read[0]!.n).toBe(1);
      // Review Focus 3: the target is this page, so only the sheet changes.
      await bell.click();
      await first.click();
      await expect(sheet).toBeHidden();
      await expect(page).toHaveURL(/\/adviser\/dashboard$/);
    } finally {
      await sql`delete from app.notification where id = any(${rows.map((r) => r.id)})`;
    }
  });
});
