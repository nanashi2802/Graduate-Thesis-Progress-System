// R7d.2 with issue #93 (FR-ACC-01, FR-ACC-02, NFR-01, D-23): after a sign-in the app goes back to the link the user
// opened, only when it is a safe path in the user's own portal (OWASP open redirect). Every other value gives null.
import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/safe-next";

describe("safeNext (issue #93)", () => {
  it.each(["/student/dashboard", "/student/pr/abc?commit=2&page=4", "/student/submission/m1#gates", "/student"])("accepts %s in the own portal", (v) => {
    expect(safeNext(v, "/student")).toBe(v);
  });

  it.each([
    ["another role's portal", "/adviser/dashboard"],
    ["a prefix that is not a segment", "/students-list"],
    ["a public page", "/login"],
    ["protocol-relative", "//evil.example/student"],
    ["backslash host", "/\\evil.example/student"],
    ["a backslash anywhere", "/student\\..\\adviser"],
    // Only the backslash rule refuses this one: the URL parser keeps a backslash in a query as it is.
    ["a backslash in the query", "/student/dashboard?x=a\\b"],
    ["a scheme", "javascript:alert(1)"],
    ["an absolute URL", "https://evil.example/student/dashboard"],
    ["no leading slash", "student/dashboard"],
    ["encoded slashes", "/%2F%2Fevil.example"],
    ["encoded backslash", "/student/%5C%5Cevil.example"],
    ["a dot segment out of the portal", "/student/../adviser/dashboard"],
    ["a control character", "/student/dash\nboard"],
    ["a tab", "/student\t/dashboard"],
    ["empty", ""],
    ["too long", "/student/" + "a".repeat(2100)],
  ])("refuses %s", (_name, v) => {
    expect(safeNext(v, "/student")).toBeNull();
  });

  it.each([undefined, null, 42, ["/student/dashboard"]])("refuses a value that is not one string: %s", (v) => {
    expect(safeNext(v, "/student")).toBeNull();
  });
});
