// P3-E07-T06 (INV-24, NFR-01): the P0-E04 file spike is gone. Its action signed a read link for any key.
// R7d.2: a signed-out request to any portal path now goes to /login (issue #93), so the e2e check of the 404 runs as
// the Coordinator in `portals.spec.ts`. This test keeps the check in CI, which has no Neon secrets.
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("the file spike route", () => {
  it("has no folder under src/app", () => {
    expect(existsSync("src/app/coordinator/spike-files")).toBe(false);
  });
});
