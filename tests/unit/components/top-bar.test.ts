// Task R2.2 (D-08, FR-NTF-01, UX-005): the top-bar controls. The bell names the unread count; the badge is 12.8 px or more.
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }), usePathname: () => "/" }));
const { NotificationsBody, NotificationsSheet, PreferencesBody, UserMenu } = await import("@/components/patterns/top-bar");

const noop = async () => {};
const nowhere = async () => null;
const items = [{ id: "n1", event: "Your Adviser endorsed the manuscript.", nextAction: "Wait for the committee.", createdAt: new Date("2027-01-12T01:00:00Z"), read: false }];

describe("top bar (R2.2)", () => {
  it("names the bell with the unread count and hides the badge from screen readers", () => {
    const html = renderToStaticMarkup(createElement(NotificationsSheet, { items, unread: 12, actions: { markRead: noop, markAllRead: noop, openNotification: nowhere } }));
    expect(html).toMatch(/aria-label="Notifications, 12 unread"/);
    expect(html).toMatch(/<span aria-hidden="true"[^>]*>9\+<\/span>/);
    expect(renderToStaticMarkup(createElement(NotificationsSheet, { items: [], unread: 0, actions: { markRead: noop, markAllRead: noop, openNotification: nowhere } }))).toMatch(
      /aria-label="Notifications, none unread"/,
    );
  });

  it("uses a 12.8 px badge (UX-005), tokens only, and solid focus outlines", () => {
    const src = readFileSync("src/components/patterns/top-bar/index.tsx", "utf8");
    expect(src).not.toMatch(/text-\[1[01]px\]/);
    expect(src).toContain("text-[0.8rem]");
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(src).not.toMatch(/\b(?:bg|text|border)-(?:maroon|gold|neutral)-\d/);
    expect(src).toContain("focus-visible:outline-solid");
  });

  it("keeps the Mark all read row in the source with a fixed height (UX-D-16)", () => {
    const src = readFileSync("src/components/patterns/top-bar/index.tsx", "utf8");
    expect(src).toMatch(/data-slot="mark-all" className="[^"]*h-9/);
  });

  it("renders the user menu trigger with the user name", () => {
    const html = renderToStaticMarkup(
      createElement(UserMenu, {
        userName: "Ana Cruz",
        roleLabel: "Student",
        preferences: [],
        account: { profile: { name: "Ana Cruz", email: "ana@example.test", roleLabel: "Student" }, changePassword: async () => ({}) },
        actions: { savePreferences: noop, signOut: noop },
      }),
    );
    expect(html).toContain("Ana Cruz");
    expect(html).toMatch(/aria-haspopup="menu"/);
  });

  it("truncates a long name at 128 px below 640 px, so the bar fits a 390 px phone (UX-042)", () => {
    const html = renderToStaticMarkup(
      createElement(UserMenu, {
        userName: "Fake panel_member 3",
        roleLabel: "Panel Member",
        preferences: [],
        account: { profile: { name: "Fake panel_member 3", email: "p@example.test", roleLabel: "Panel Member" }, changePassword: async () => ({}) },
        actions: { savePreferences: noop, signOut: noop },
      }),
    );
    const trigger = /<button[^>]*aria-haspopup="menu"[^>]*class="([^"]*)"|<button[^>]*class="([^"]*)"[^>]*aria-haspopup="menu"/.exec(html)!;
    const cls = trigger[1] ?? trigger[2]!;
    expect(cls).toContain("max-sm:max-w-32");
    expect(cls).toContain("max-w-[200px]");
    expect(html).toMatch(/<span class="truncate">Fake panel_member 3<\/span>/);
  });
});

describe("failed email message (issue #91, FR-NTF-07, BR-18)", () => {
  const body = (problem: { email: string; at: Date; service?: boolean } | null) =>
    renderToStaticMarkup(createElement(PreferencesBody, { rows: [], save: noop, problem }));

  it("shows the address and the time in the preferences sheet", () => {
    expect(body({ email: "ana@example.test", at: new Date("2027-01-12T01:00:00Z") })).toContain(
      "The last email to ana@example.test did not send (Tue 12 Jan 2027, 09:00 PHT). If this address is wrong, ask the Coordinator to change it.",
    );
  });

  it("does not blame the address when the email service refused the email (issue #91)", () => {
    const html = body({ email: "ana@example.test", at: new Date("2027-01-12T01:00:00Z"), service: true });
    expect(html).toContain("The email service refused it. Your address is likely correct.");
    expect(html).not.toContain("If this address is wrong");
  });

  it("shows nothing without a problem", () => {
    expect(body(null)).not.toContain("did not send");
  });
});

// Issue 8: the failed email shows a cue on the account menu, so the user sees it without opening the
// preferences. It is a flag only: every menu item stays open (BR-17).
describe("failed email cue on the user menu (issue #91, issue 8, FR-NTF-07, BR-17)", () => {
  const menu = (emailProblem: { email: string; at: Date; service?: boolean } | null, defaultOpen = false) =>
    renderToStaticMarkup(
      createElement(UserMenu, {
        userName: "Ana Cruz",
        roleLabel: "Student",
        preferences: [],
        emailProblem,
        defaultOpen,
        account: { profile: { name: "Ana Cruz", email: "ana@example.test", roleLabel: "Student" }, changePassword: async () => ({}) },
        actions: { savePreferences: noop, signOut: noop },
      }),
    );
  const trigger = (html: string) => html.match(/<button[^>]*aria-haspopup="menu"[^>]*>[\s\S]*?<\/button>/)?.[0] ?? "";
  const problem = { email: "ana@example.test", at: new Date("2027-01-12T01:00:00Z") };

  it("marks the trigger and names the problem for screen readers", () => {
    const t = trigger(menu(problem));
    expect(t).toMatch(/data-slot="email-problem-mark"/);
    expect(t).toMatch(/aria-label="Ana Cruz, account menu\. The last email to you did not send\."/);
  });

  // The open menu renders in a portal, which static markup leaves out. So this reads the source.
  it("marks the Email preferences item in the open menu, with the fact as text", () => {
    const src = readFileSync("src/components/patterns/top-bar/index.tsx", "utf8");
    expect(src).toMatch(/Email preferences\s*\{emailProblem \? \([\s\S]{0,200}The last email to you did not send\.[\s\S]{0,120}<ProblemMark/);
  });

  it("shows no mark without a problem", () => {
    const html = menu(null, true);
    expect(html).not.toContain("email-problem-mark");
    expect(trigger(html)).not.toMatch(/aria-label=/);
  });
});

// Issue #95 (UX-011, UX-D-16): a mark button holds both labels, so the pending label shows at the click and the
// button keeps its width. The sheet renders in a portal, so this renders the sheet body.
describe("mark read pending state (issue #95)", () => {
  const body = (read: boolean) =>
    renderToStaticMarkup(
      createElement(NotificationsBody, { items: [{ ...items[0]!, read }], unread: read ? 0 : 1, actions: { markRead: noop, markAllRead: noop, openNotification: nowhere } }),
    );
  const button = (html: string, label: string) => (html.match(/<button[^>]*>[\s\S]*?<\/button>/g) ?? []).find((b) => b.includes(`>${label}<`)) ?? "";

  it.each(["Mark read", "Mark all read"])("holds the hidden pending label in the %s button", (label) => {
    const b = button(body(false), label);
    expect(b).toMatch(/type="submit"/);
    expect(b).toMatch(/class="[^"]*invisible[^"]*"[^>]*><svg[\s\S]*<\/svg>Marking…</);
  });

  it("shows no mark button and no Unread text on a read row", () => {
    const html = body(true);
    expect(html).not.toContain("<button");
    expect(html).not.toContain("Unread.");
  });
});

// Issue #82 (FR-NTF-01, UX-011): the event text of a row with a target opens the matter.
describe("a notification opens its matter (issue #82)", () => {
  const body = (targetTable: string | null) =>
    renderToStaticMarkup(
      createElement(NotificationsBody, { items: [{ ...items[0]!, targetTable }], unread: 1, actions: { markRead: noop, markAllRead: noop, openNotification: nowhere } }),
    );
  const opener = (html: string) => (html.match(/<button[^>]*>[\s\S]*?<\/button>/g) ?? []).find((b) => b.includes(items[0]!.event)) ?? "";

  it("makes the event text a button that holds the pending label", () => {
    const b = opener(body("booking"));
    expect(b).toMatch(/type="submit"/);
    expect(b).toContain("Opening…");
    expect(b).toContain("Unread.");
    expect(b).toMatch(/whitespace-normal/);
  });

  it("keeps a row with no target as text", () => {
    expect(opener(body(null))).toBe("");
    expect(body(null)).toContain(items[0]!.event);
  });
});
