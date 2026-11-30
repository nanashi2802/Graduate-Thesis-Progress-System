// No sign-in error is silent on /login (issue #88, FR-ACC-01, D-23, BR-18).
import { describe, expect, it } from "vitest";
import { loginErrorMessage } from "@/app/(auth)/login/errors";

describe("loginErrorMessage", () => {
  it("tells a Google user that the accounts are not linked, and gives the next step", () => {
    const message = loginErrorMessage("account_not_linked");
    expect(message).toMatch(/not linked/);
    expect(message).toMatch(/email address and password/);
  });

  it("keeps the app's own messages", () => {
    expect(loginErrorMessage("no_account")).toMatch(/Only the Coordinator makes accounts/);
    expect(loginErrorMessage("deactivated")).toMatch(/deactivated/);
  });

  it.each(["state_mismatch", "please_restart_the_process", "unable_to_get_user_info", "x"])(
    "gives a general message for the unknown error %s",
    (code) => {
      expect(loginErrorMessage(code)).toBe("Sign-in did not complete. Try again, or ask the Coordinator.");
    },
  );

  it("never echoes the error value into the page", () => {
    expect(loginErrorMessage("<script>alert(1)</script>")).not.toContain("script");
  });

  it.each([undefined, "", ["account_not_linked", "x"]])("shows nothing when there is no single error value (%j)", (value) => {
    expect(loginErrorMessage(value)).toBeNull();
  });
});
