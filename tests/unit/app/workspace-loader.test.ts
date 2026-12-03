// Task R7b.2, decision R7b-b A (UX-P-07b): one shared workspace loader for S2, A2 (now) and P2 (R7c), so the gate
// reads cannot drift between the roles. It calls the existing data functions only, with their access checks (NFR-01).
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadWorkspace } from "@/app/_lib/workspace-loader";
import type { Actor, DataContext } from "@/server/data/access";
import type { Db } from "@/server/data/db";
import * as s from "@/server/data/schema";
import { makeThesisChain } from "../../support/fixtures";
import { makeTestDb } from "../../support/test-db";

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  ({ db, close } = await makeTestDb());
});
afterAll(() => close());

const as = (u: { id: string; role: s.UserRole }): DataContext => ({ db, actor: { userId: u.id, role: u.role, isActive: true } satisfies Actor });

async function ready() {
  const t = await makeThesisChain(db);
  await db.update(s.submissionPr).set({ readyCommitId: t.commit.id }).where(eq(s.submissionPr.id, t.pr.id));
  await db.update(s.milestoneInstance).set({ status: "READY" }).where(eq(s.milestoneInstance.id, t.milestone.id));
  return t;
}

describe("loadWorkspace (R7b-b A)", () => {
  it("refuses another thesis's Adviser with a 'denied' result, and an unknown manuscript with 'missing'", async () => {
    const t = await ready();
    const other = await makeThesisChain(db);
    expect((await loadWorkspace(as(other.adviser), t.pr.id, {})).kind).toBe("denied");
    expect((await loadWorkspace(as(t.adviser), crypto.randomUUID(), {})).kind).toBe("missing");
  });

  it("gives the Adviser the Gate 1a reason from the data layer: own open threads block it (FR-WFL-03, BR-05)", async () => {
    const t = await ready();
    const open = await loadWorkspace(as(t.adviser), t.pr.id, {});
    if (open.kind !== "ok") throw new Error("expected ok");
    expect(open.gate1a).toEqual({ open: true, reason: undefined });
    await db.insert(s.critiqueThread).values({ commitId: t.commit.id, authorUserId: t.adviser.id, authorRole: "adviser", context: "iteration", body: "Fix Table 4." });
    const blocked = await loadWorkspace(as(t.adviser), t.pr.id, {});
    if (blocked.kind !== "ok") throw new Error("expected ok");
    expect(blocked.gate1a).toEqual({ open: true, reason: "You have open threads. Resolve them first." });
    expect(blocked.ws.threads[0]!.thread.authorUserId).toBe(t.adviser.id);
  });

  it("makes no gate read for the Student, and picks the commit and the page from the query", async () => {
    const t = await ready();
    const out = await loadWorkspace(as(t.student), t.pr.id, { commit: "1", page: "14" });
    if (out.kind !== "ok") throw new Error("expected ok");
    expect(out.gate1a.open).toBe(false);
    expect(out.gate1b.open).toBe(false);
    // S2 (R7b.7): no reviewer reason for the Student, and the identity line has the degree level (D-4b).
    expect(out.gate2.open).toBe(false);
    expect(out.postBlock).toBeUndefined();
    expect(out.ws.identity.degreeLevel).toBe("masters");
    expect(out.selected?.id).toBe(t.commit.id);
    expect(out.viewPage).toBe(14);
    expect((await loadWorkspace(as(t.student), t.pr.id, { page: "abc" })).kind === "ok").toBe(true);
  });
});
