// Issue #129 (design/screens C9 patterns, FR-PRV-01, FR-PRV-04, BR-18): the privacy screen.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { IDENTITY_OPTIONS } from "@/app/coordinator/privacy/copy";
import { IDENTITY_CHECKS } from "@/server/data/schema";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
const { PrivacyView } = await import("@/app/coordinator/privacy/view");
type Props = Parameters<typeof PrivacyView>[0];
type Person = Props["people"][number];

const ok = async () => ({});
const person = (over: Partial<Person> = {}): Person => ({
  id: "p1", fullName: "Fake Student One", email: "s1@example.test", role: "student", state: "active",
  blockedSince: null, deleteAllowedFrom: null, blockReason: null, unblockReason: "This account is not blocked.", ...over,
});
const html = (p: Partial<Props>) => renderToStaticMarkup(createElement(PrivacyView, { people: [], log: [], onBlock: ok, onUnblock: ok, ...p }));

describe("C11 view", () => {
  it("shows the empty log text and the people", () => {
    const out = html({ people: [person()] });
    expect(out).toContain("No privacy request yet.");
    expect(out).toContain("Fake Student One");
    expect(out).toContain(">Block<");
  });

  it("shows Unblock, the block date and the delete date for a blocked person", () => {
    const out = html({
      people: [person({ state: "blocked", blockedSince: "2026-12-01T00:00:00Z", deleteAllowedFrom: "2026-12-31T00:00:00Z", blockReason: "This account is already blocked.", unblockReason: null })],
    });
    expect(out).toContain("Blocked");
    expect(out).toContain("Since");
    expect(out).toContain(">Unblock<");
    expect(out).toContain("Dec");
  });

  it("a blocked action keeps its reason in the page (BR-18)", () => {
    const own = "You cannot block your own account. Ask another Coordinator.";
    const out = html({ people: [person({ blockReason: own })] });
    expect(out).toContain(own);
    expect(out).toMatch(/aria-disabled="true"/);
  });

  it("lists the log with codes turned into words", () => {
    const out = html({
      log: [{ id: "l1", kind: "block", subjectName: "Fake Student One", actorName: "Fake Coordinator", receivedOn: "2026-12-01", identityCheck: "id_in_person", approvalRef: "PUP-PO-2026-014", outcome: "done", createdAt: "2026-12-02T00:00:00Z" }],
    });
    expect(out).toContain("PUP-PO-2026-014");
    expect(out).toContain("ID shown in person");
    expect(out).not.toContain("No privacy request yet.");
  });

  it("the identity options match the database codes", () => {
    expect(IDENTITY_OPTIONS.map((o) => o.value)).toEqual([...IDENTITY_CHECKS]);
  });
});
