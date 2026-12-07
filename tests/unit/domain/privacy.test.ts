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

import { blockReason, unblockReason, type PrivacyPerson } from "@/server/domain/privacy";

const person = (over: Partial<PrivacyPerson> = {}): PrivacyPerson => ({
  id: "p1", role: "student", isActive: true, notInUseAt: null, notInUseReason: null, anonymizedAt: null, ...over,
});
const blocked = { notInUseAt: new Date("2026-12-01T00:00:00Z"), notInUseReason: "privacy_block" as const };

describe("blockReason and unblockReason (BR-18)", () => {
  it("allows Block for an ordinary account and Unblock for a blocked one", () => {
    expect(blockReason(person(), "me", 1)).toBeNull();
    expect(unblockReason(person(blocked), "me")).toBeNull();
  });
  it("gives a reason for each refusal", () => {
    expect(blockReason(person({ id: "me" }), "me", 2)).toMatch(/own account/);
    expect(blockReason(person(blocked), "me", 2)).toMatch(/already blocked/);
    expect(blockReason(person({ anonymizedAt: new Date() }), "me", 2)).toMatch(/deleted/);
    expect(blockReason(person({ role: "coordinator" }), "me", 1)).toMatch(/last active Coordinator/);
    expect(blockReason(person({ role: "coordinator" }), "me", 2)).toBeNull();
    expect(unblockReason(person(), "me")).toMatch(/not blocked/);
    expect(unblockReason(person({ notInUseAt: new Date(), notInUseReason: "retention" }), "me")).toMatch(/another reason/);
    expect(unblockReason(person({ ...blocked, anonymizedAt: new Date() }), "me")).toMatch(/deleted/);
    expect(unblockReason(person({ ...blocked, id: "me" }), "me")).toMatch(/own account/);
  });
});
