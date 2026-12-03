// R7d.3 (PR #100 review note, FR-DEF-05, BR-21): the A5 page takes its identity line from `defensePage().identity`
// (D-11), as P4 does. The test renders the page with a mocked data layer: a defense with no Submission PR still shows
// the title, the Student and the degree level, and the page never reads the manuscript workspace.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const workspaceFor = vi.fn(async () => {
  throw new Error("A5 must not read the manuscript workspace");
});

vi.mock("@/server/auth/session", () => ({ getRoleState: async () => ({ status: "ok", actor: { userId: "adv1", role: "adviser", isActive: true } }) }));
vi.mock("@/server/auth/neon-auth", () => ({ getAuth: () => ({}) }));
vi.mock("@/server/data/db", () => ({ getDb: () => ({}) }));
vi.mock("@/server/data/manuscript", () => ({ workspaceFor }));
vi.mock("@/app/_lib/defense-actions", () => ({ saveSheetAction: async () => ({ ok: true }) }));
vi.mock("@/server/data/defense", () => ({
  defensePage: async () => ({
    identity: { title: "Edge scheduling for rural clinics", student: "Dino Aquino", degreeLevel: "doctoral" },
    isSubstitute: false,
    attempt: { id: "att1", scheduledStartAt: new Date("2027-02-01T01:00:00Z"), roomOrLink: "Room 301", verdict: null },
    milestone: { id: "m1", code: "proposal", status: "DEFENSE_SCHEDULED" },
    prId: null,
    form: "TDW_08",
    rubric: [],
    own: null,
    isEvaluator: true,
    editBlock: "The sheet opens at the scheduled start of the defense.",
    sheetsSaved: 0,
    sheetsExpected: 3,
  }),
}));

describe("A5 page identity (R7d.3)", () => {
  it("shows the title, the Student and the degree level from defensePage, with no Submission PR", async () => {
    const { default: Page } = await import("@/app/adviser/defense/[defenseId]/page");
    const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ defenseId: "att1" }) }));
    expect(html).toContain("Edge scheduling for rural clinics");
    expect(html).toContain("Dino Aquino");
    expect(html).toMatch(/Doctoral/);
    expect(html).not.toContain("Thesis title not set");
    expect(workspaceFor).not.toHaveBeenCalled();
  });
});
