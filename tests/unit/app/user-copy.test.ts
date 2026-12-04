// C9 text for issue #91 (FR-ACC-05, FR-NTF-07, BR-18): the failed-email line (issue 4) and the
// confirmation before an email change (issue 1).
import { describe, expect, it } from "vitest";
import { emailChangeCopy, emailProblemLine } from "@/app/coordinator/users/copy";

const at = new Date("2027-01-12T01:00:00Z");

describe("emailProblemLine (issue 4)", () => {
  it("does not blame the address when the email service refused the email", () => {
    const line = emailProblemLine({ at, service: true });
    expect(line).toContain("did not send (Tue 12 Jan 2027, 09:00 PHT)");
    expect(line).toContain("The email service refused it. The address is likely correct.");
    expect(line).not.toContain("Check the email address");
  });

  it("asks for a check of the address for any other failure", () => {
    expect(emailProblemLine({ at, service: false })).toContain("Check the email address.");
  });
});

describe("emailChangeCopy (issue 1)", () => {
  it("names every effect of a change for a user with a sign-in account", () => {
    const copy = emailChangeCopy({ self: false, hasSignIn: true });
    expect(copy.title).toBe("Change the email address?");
    expect(copy.body).toContain("signed out on all devices");
    expect(copy.body).toContain("password and Google sign-in stop working");
    expect(copy.body).toContain("password link goes to the new address");
    expect(copy.confirmLabel).toBe("Change address");
  });

  it("keeps the Coordinator's own password", () => {
    expect(emailChangeCopy({ self: true, hasSignIn: true }).body).toContain("Your password stays the same");
  });

  it("names only the emails for a user with no sign-in account yet", () => {
    const body = emailChangeCopy({ self: false, hasSignIn: false }).body;
    expect(body).toContain("emails go to the new address");
    expect(body).not.toContain("signed out");
  });
});
