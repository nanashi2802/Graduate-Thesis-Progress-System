// The Account settings panel (issue #91, FR-ACC-01, FR-NTF-09, BR-18).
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
    expect(html).toContain("To change your email address, ask the Coordinator.");
    expect(html).toContain("If you do not know your password, sign out and use Forgot password.");
  });

  it("links the email preferences", () => {
    expect(html).toMatch(/<button[^>]*type="button"[^>]*>[^<]*Email preferences<\/button>/);
  });
});
