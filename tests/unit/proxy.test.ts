import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/auth/neon-auth", () => ({ getAuth: vi.fn() }));

describe("proxy matcher (FR-ACC-01, FR-ACC-02, issues #53 and #91)", () => {
  // The middleware can write cookies. A page render cannot, so an ended session must be
  // cleared here, before a portal page renders, or the page crashes.
  it("covers the Google return and the four portals only", async () => {
    const { config } = await import("@/proxy");
    expect(config.matcher).toEqual([
      "/auth/after-sign-in",
      "/student/:path*",
      "/adviser/:path*",
      "/panel/:path*",
      "/coordinator/:path*",
    ]);
  });
});
