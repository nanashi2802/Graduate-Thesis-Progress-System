// Issue #91, issue 7: a Coordinator without account rights sees the blocked action with its reason
// before any click (BR-18, FR-ACC-05). The server refuses too (email-actions.test.ts).
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/coordinator/users/actions", () => ({ addUserAction: vi.fn(), updateUserAction: vi.fn(), setActiveAction: vi.fn() }));
vi.mock("@/app/coordinator/students/actions", () => ({ createStudentAction: vi.fn() }));

const { ActionForm } = await import("@/app/coordinator/_lib/form-parts");
const { AddUserForm, EditUserForm } = await import("@/app/coordinator/users/user-forms");
const { CreateStudentForm } = await import("@/app/coordinator/students/create-student-form");

const REASON = "Only the account manager can add users or change sign-in addresses. Ask Fake First.";
const user = { id: "u1", fullName: "Fake Adviser", email: "adviser@example.test", role: "adviser" as const, isActive: true, authUserId: "a1" };

// The submit button is blocked, keeps its focus, and names the reason (ActionButton, BR-18).
function expectBlocked(html: string) {
  const button = html.match(/<button[^>]*type="submit"[^>]*>/)?.[0] ?? "";
  expect(button).toMatch(/aria-disabled="true"/);
  const describedBy = button.match(/aria-describedby="([^"]+)"/)?.[1];
  expect(html).toMatch(new RegExp(`id="${describedBy}"[^>]*>[\\s\\S]*?${REASON.replace(/\./g, "\\.")}`));
  // The fields are disabled too, so nobody types into a form that cannot send.
  expect(html).toMatch(/<fieldset[^>]*disabled/);
}

describe("ActionForm with a blocked reason", () => {
  it("blocks the submit and shows the reason", () => {
    expectBlocked(renderToStaticMarkup(createElement(ActionForm, { action: async () => ({}), submit: "Save", blockedReason: REASON })));
  });

  it("stays open without a reason", () => {
    const html = renderToStaticMarkup(createElement(ActionForm, { action: async () => ({}), submit: "Save" }));
    expect(html).not.toMatch(/aria-disabled="true"/);
    expect(html).not.toMatch(/<fieldset[^>]*disabled/);
  });
});

describe("C9 and C2 forms (issue 7)", () => {
  it("Add a user shows the reason", () => {
    expectBlocked(renderToStaticMarkup(createElement(AddUserForm, { blockedReason: REASON })));
  });

  it("New Student account shows the reason", () => {
    expectBlocked(
      renderToStaticMarkup(createElement(CreateStudentForm, { advisers: [{ id: "a", fullName: "Fake Adviser" }], blockedReason: REASON })),
    );
  });

  it("the edit form locks only the email address, with the reason under it", () => {
    const html = renderToStaticMarkup(createElement(EditUserForm, { user, self: false, emailBlockedReason: REASON }));
    const email = html.match(/<input[^>]*name="email"[^>]*>/)?.[0] ?? "";
    expect(email).toMatch(/readOnly=""|readonly=""/i);
    const describedBy = email.match(/aria-describedby="([^"]+)"/)?.[1] ?? "";
    expect(describedBy).not.toBe("");
    expect(html).toMatch(new RegExp(`id="${describedBy.split(" ")[0]}"[^>]*>[^<]*${REASON.replace(/\./g, "\\.")}`));
    expect(html.match(/<input[^>]*name="fullName"[^>]*>/)?.[0]).not.toMatch(/readonly/i);
    expect(html).not.toMatch(/aria-disabled="true"/);
  });

  it("the edit form is open for the account manager", () => {
    const html = renderToStaticMarkup(createElement(EditUserForm, { user, self: false }));
    expect(html.match(/<input[^>]*name="email"[^>]*>/)?.[0]).not.toMatch(/readonly/i);
  });
});
