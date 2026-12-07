// Issue #91 on the R7d screens (C9 and C2): the account rights block (issue 7, BR-18), the failed-email
// line (issue 4, FR-NTF-07, BR-17), the question before an email change (issue 1) and the server's own
// result message (FR-ACC-08). The server refuses too (email-actions.test.ts).
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
const { UsersView, EmailField, emailChange } = await import("@/app/coordinator/users/view");
const { StudentsView } = await import("@/app/coordinator/students/view");
type User = Parameters<typeof UsersView>[0]["users"][number];

const REASON = "Only the account manager can add users or change sign-in addresses. Ask Fake First.";
const LINE = "The last email to this user did not send (Tue 12 Jan 2027, 09:00 PHT). Check the email address.";
const ok = async () => ({});
const user = (over: Partial<User> = {}): User => ({ id: "u1", fullName: "Fake Adviser", email: "adviser@example.test", role: "adviser", isActive: true, hasSignIn: true, ...over });
const users = (p: Partial<Parameters<typeof UsersView>[0]> = {}) =>
  renderToStaticMarkup(createElement(UsersView, { users: [user()], selfId: "me", filter: "all", base: "/coordinator/users", onAdd: ok, onUpdate: ok, onSetActive: ok, onResetPassword: ok, ...p }));
const students = (p: { blockedReason?: string; advisers?: { id: string; fullName: string }[] }) =>
  renderToStaticMarkup(
    createElement(StudentsView, { students: [], advisers: [{ id: "a", fullName: "Fake Adviser" }], filter: "all", base: "/coordinator/students", onCreate: ok, ...p }),
  );

// The button is blocked, keeps its focus, and names the reason (BlockedAction, BR-18).
function expectBlocked(html: string, label: string) {
  const button = html.match(new RegExp(`<button[^>]*aria-disabled="true"[^>]*>${label}</button>`))?.[0] ?? "";
  expect(button).not.toBe("");
  const describedBy = button.match(/aria-describedby="([^"]+)"/)?.[1];
  expect(html).toMatch(new RegExp(`id="${describedBy}"[^>]*>[\\s\\S]*?${REASON.replace(/\./g, "\\.")}`));
}

describe("issue 7: a Coordinator without account rights (BR-18)", () => {
  it("C9 blocks Add faculty with the reason", () => {
    expectBlocked(users({ blockedReason: REASON }), "Add faculty");
    expect(users()).not.toContain('aria-disabled="true"');
  });

  it("C2 blocks Add a Student with the reason, also with no Adviser", () => {
    expectBlocked(students({ blockedReason: REASON }), "Add a Student");
    expectBlocked(students({ blockedReason: REASON, advisers: [] }), "Add a Student");
    expect(students({})).not.toContain(REASON);
  });

  it("the Edit sheet makes the email address read-only, with the reason", () => {
    const html = renderToStaticMarkup(createElement(EmailField, { id: "e", defaultValue: "a@example.test", blockedReason: REASON }));
    const input = html.match(/<input[^>]*name="email"[^>]*>/)?.[0] ?? "";
    expect(input).toMatch(/readonly=""/i);
    expect(input).toMatch(/aria-describedby="e-hint"/);
    expect(html).toContain(REASON);
    const open = renderToStaticMarkup(createElement(EmailField, { id: "e", defaultValue: "a@example.test" }));
    expect(open).not.toMatch(/readonly/i);
    expect(open).toContain("The system sends emails only to this address (FR-NTF-08).");
  });
});

describe("issue 4: the failed-email line on C9 (FR-NTF-07, BR-17)", () => {
  it("flags the user's row, and the flag blocks nothing", () => {
    const html = users({ users: [user({ emailProblem: LINE })] });
    expect(html).toContain('data-slot="flag"');
    expect(html).toContain(LINE);
    expect(html).not.toContain('aria-disabled="true"');
  });

  it("shows no flag without a failed email", () => {
    expect(users()).not.toContain('data-slot="flag"');
  });
});

describe("issue 1: the question before an email change", () => {
  it("asks only for a changed address, compared as the server compares it", () => {
    expect(emailChange(user(), "me", " Adviser@Example.test ")).toBeNull();
    expect(emailChange(user(), "me", "new@example.test")).toMatchObject({ confirmLabel: "Change address" });
  });

  it("says what happens for the user, for yourself and for an account with no sign-in", () => {
    expect(emailChange(user(), "me", "n@example.test")?.body).toContain("signed out on all devices");
    expect(emailChange(user({ id: "me" }), "me", "n@example.test")?.body).toContain("Your password stays the same.");
    expect(emailChange(user({ hasSignIn: false }), "me", "n@example.test")?.body).toBe("The user's emails go to the new address.");
  });
});

// The sheets and the toast render only in a browser, so these read the source.
describe("the screens show the server's result message (FR-ACC-08)", () => {
  it.each([
    ["src/app/coordinator/users/view.tsx", "done(res.ok ?? message)"],
    ["src/app/coordinator/students/view.tsx", "label: res.ok ?? C2_TEXT.created"],
  ])("%s toasts the action's own ok text", (path, call) => {
    expect(readFileSync(path, "utf8")).toContain(call);
  });
});
