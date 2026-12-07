// FR-PRV-04, FR-PRV-05: the waiting period before a deletion.
import { describe, expect, it } from "vitest";
import { DELETE_WAIT_DAYS, deleteAllowedFrom, isDeleteAllowed } from "@/server/domain/privacy";

const blockedAt = new Date("2026-12-01T08:00:00.000Z");

describe("deleteAllowedFrom", () => {
  it("is 30 days after the block", () => {
    expect(DELETE_WAIT_DAYS).toBe(30);
    expect(deleteAllowedFrom(blockedAt).toISOString()).toBe("2026-12-31T08:00:00.000Z");
  });
  it("refuses one second early and allows at the second", () => {
    expect(isDeleteAllowed(blockedAt, new Date("2026-12-31T07:59:59.000Z"))).toBe(false);
    expect(isDeleteAllowed(blockedAt, new Date("2026-12-31T08:00:00.000Z"))).toBe(true);
    expect(isDeleteAllowed(blockedAt, new Date("2027-02-01T00:00:00.000Z"))).toBe(true);
  });
});
