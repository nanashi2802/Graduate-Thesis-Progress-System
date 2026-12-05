// The Account settings panel (issue #91, FR-ACC-01, FR-NTF-09, BR-18).
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AccountBody } from "@/components/patterns/top-bar/account";

const html = renderToStaticMarkup(
  createElement(AccountBody, {
    profile: { name: "Ana Cruz", email: "ana@example.test", roleLabel: "Panel Member" },
    changePassword: async () => ({}),
    onPreferences: () => {},
  }),
);
const input = (name: string) => html.match(new RegExp(`<input[^>]*name="${name}"[^>]*>`))?.[0] ?? "";

describe("AccountBody", () => {
  it("shows the name, email address and role as text", () => {
    expect(html).toMatch(/<dd[^>]*>Ana Cruz<\/dd>/);
    expect(html).toMatch(/<dd[^>]*>ana@example\.test<\/dd>/);
    expect(html).toMatch(/<dd[^>]*>Panel Member<\/dd>/);
    // Three password fields and one checkbox. The profile has no field.
    expect(html.match(/<input /g)).toHaveLength(4);
  });

  it("asks for the current password and the new one twice", () => {
    expect(input("currentPassword")).toMatch(/type="password"/);
    expect(input("currentPassword")).toMatch(/autocomplete="current-password"/i);
    for (const name of ["newPassword", "confirm"]) {
      expect(input(name)).toMatch(/type="password"/);
      expect(input(name)).toMatch(/autocomplete="new-password"/i);
      expect(input(name)).toMatch(/minlength="8"/i);
    }
  });

  it("offers to sign out other devices", () => {
    expect(input("signOutOthers")).toMatch(/type="checkbox"/);
    expect(html).toContain("Sign out other devices");
  });

  it("says how to change the email address and what to do without a password", () => {
    expect(html).toContain("To change your name or email address, ask the Coordinator.");
    expect(html).toContain("If you do not know your password, sign out and use Forgot password.");
  });

  it("links the email preferences", () => {
    expect(html).toMatch(/<button[^>]*type="button"[^>]*>[^<]*Email preferences<\/button>/);
  });
});

// Issue 11: React 19 resets a <form action> after the action, so a wrong password cleared all three
// fields. The form sends with onSubmit instead, keeps the values after an error, clears them after a
// success, and moves the focus to the field that the server names (better-accessibility).
describe("AccountBody keeps the typed passwords after an error (issue 11)", () => {
  it("does not use a React form action", () => {
    expect(html).toMatch(/<form[^>]*>/);
    expect(html.match(/<form[^>]*>/)?.[0]).not.toMatch(/action=/);
    expect(html.match(/<form[^>]*>/)?.[0]).toMatch(/method="post"/);
  });

  it("clears only after a success, and focuses the named field after an error", () => {
    const src = readFileSync("src/components/patterns/top-bar/account.tsx", "utf8");
    expect(src).not.toMatch(/useActionState/);
    expect(src).toMatch(/if \(result\.ok\) form\.reset\(\)/);
    expect(src).toMatch(/\.focus\(\)/);
  });
});
