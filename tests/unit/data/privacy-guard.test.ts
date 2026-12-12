// Issue #127: the privacy guard and the request log (FR-PRV-01, FR-PRV-06, INV-08, INV-35, BR-18).
import { eq, sql } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AccessDeniedError, type Actor } from "@/server/data/access";
import { InputProblem } from "@/server/data/coordinator";
import type { Db } from "@/server/data/db";
import { requirePrivacyActor } from "@/server/data/privacy-guard";
import { recordPrivacyRequest, type PrivacyRequestEntry } from "@/server/data/privacy-log";
import * as s from "@/server/data/schema";
import { makeThesisChain, makeUser } from "../../support/fixtures";
import { makeTestDb } from "../../support/test-db";

// PGlite wraps the Postgres error. The message with the INV ID is in the cause chain.
async function rejects(p: Promise<unknown>, match: RegExp) {
  const err = await p.then(
    () => null,
    (e: unknown) => e,
  );
  expect(err, "the database must refuse this").not.toBeNull();
  const text = [err, (err as { cause?: unknown }).cause].map((e) => String((e as Error)?.message ?? e)).join(" | ");
  expect(text).toMatch(match);
}

let db: Db;
let c: Awaited<ReturnType<typeof makeThesisChain>>;
let coordinator: Actor;

beforeEach(async () => {
  ({ db } = await makeTestDb());
  c = await makeThesisChain(db);
  coordinator = { userId: c.coordinator.id, role: "coordinator", isActive: true };
});

describe("requirePrivacyActor", () => {
  it.each(["student", "adviser", "panel_member"] as const)("refuses a %s before any data call", async (role) => {
    const actor: Actor = { userId: c.student.id, role, isActive: true };
    const spy = vi.spyOn(db, "select");
    await expect(requirePrivacyActor({ db, actor }, c.adviser.id, "block")).rejects.toThrow(AccessDeniedError);
    expect(spy).not.toHaveBeenCalled();
  });

  it("refuses a deactivated Coordinator before any data call", async () => {
    const spy = vi.spyOn(db, "select");
    await expect(
      requirePrivacyActor({ db, actor: { ...coordinator, isActive: false } }, c.student.id, "block"),
    ).rejects.toThrow(AccessDeniedError);
    expect(spy).not.toHaveBeenCalled();
  });

  it("refuses the actor's own account and says why (BR-18)", async () => {
    await expect(requirePrivacyActor({ db, actor: coordinator }, c.coordinator.id, "block")).rejects.toThrow(/own account/);
  });

  it("refuses an unknown subject", async () => {
    await expect(
      requirePrivacyActor({ db, actor: coordinator }, "00000000-0000-0000-0000-000000000000", "block"),
    ).rejects.toThrow(InputProblem);
  });

  it("returns the subject row", async () => {
    const row = await requirePrivacyActor({ db, actor: coordinator }, c.student.id, "block");
    expect(row.id).toBe(c.student.id);
  });

  it("refuses to take the last active Coordinator out of use (block and delete), but allows access and correction", async () => {
    // The session says active, the database says not: the database row decides who remains.
    await db.update(s.appUser).set({ isActive: false }).where(eq(s.appUser.id, c.coordinator.id));
    const other = await makeUser(db, "coordinator");
    for (const kind of ["block", "delete"] as const) {
      await expect(requirePrivacyActor({ db, actor: coordinator }, other.id, kind)).rejects.toThrow(/last active Coordinator/);
    }
    for (const kind of ["access", "correction", "unblock"] as const) {
      await expect(requirePrivacyActor({ db, actor: coordinator }, other.id, kind)).resolves.toMatchObject({ id: other.id });
    }
  });

  it("allows a Coordinator subject while another active Coordinator remains", async () => {
    const other = await makeUser(db, "coordinator");
    await expect(requirePrivacyActor({ db, actor: coordinator }, other.id, "block")).resolves.toMatchObject({ id: other.id });
  });
});

describe("privacy_request log", () => {
  const entry = (over: Partial<PrivacyRequestEntry> = {}): PrivacyRequestEntry => ({
    kind: "block",
    subjectUserId: c.student.id,
    actorUserId: c.coordinator.id,
    receivedOn: "2026-12-01",
    identityCheck: "id_in_person",
    approvalRef: "PUP-PO-2026-014",
    outcome: "done",
    ...over,
  });

  it("stores one row with ids, a date and codes only", async () => {
    const row = await recordPrivacyRequest(db, entry({ itemCount: 3 }));
    expect(row).toMatchObject({ kind: "block", outcome: "done", itemCount: 3, receivedOn: "2026-12-01" });
    expect(Object.keys(row).sort()).toEqual(
      ["actorUserId", "approvalRef", "createdAt", "id", "identityCheck", "itemCount", "kind", "outcome", "receivedOn", "subjectUserId"].sort(),
    );
  });

  it("refuses UPDATE, DELETE and TRUNCATE (INV-08, INV-35)", async () => {
    await recordPrivacyRequest(db, entry());
    await rejects(db.execute(sql`update app.privacy_request set outcome = 'refused'`), /INV-08/);
    await rejects(db.execute(sql`delete from app.privacy_request`), /INV-08/);
    await rejects(db.execute(sql`truncate app.privacy_request`), /INV-08/);
  });

  it("refuses an approval reference outside the pattern (INV-35)", async () => {
    for (const bad of ["", "Juan Dela Cruz <juan@example.test>", "x".repeat(41), "ref/1"]) {
      await expect(recordPrivacyRequest(db, entry({ approvalRef: bad }))).rejects.toThrow();
    }
  });

  it("refuses an unknown identity check or kind (INV-35)", async () => {
    await expect(
      recordPrivacyRequest(db, entry({ identityCheck: "free text" as unknown as PrivacyRequestEntry["identityCheck"] })),
    ).rejects.toThrow();
    await expect(recordPrivacyRequest(db, entry({ kind: "erase" as unknown as PrivacyRequestEntry["kind"] }))).rejects.toThrow();
  });

  it("rolls back with the action when it shares a transaction", async () => {
    await expect(
      db.transaction(async (tx) => {
        await recordPrivacyRequest(tx as unknown as Db, entry());
        throw new Error("action failed");
      }),
    ).rejects.toThrow("action failed");
    expect(await db.select().from(s.privacyRequest)).toHaveLength(0);
  });

  it("has no free-text column (INV-35)", async () => {
    const res = (await db.execute(
      sql`select column_name, data_type from information_schema.columns where table_schema = 'app' and table_name = 'privacy_request' and data_type in ('text', 'character varying', 'jsonb', 'json')`,
    )) as unknown as { rows: { column_name: string }[] };
    expect(res.rows.map((r) => r.column_name)).toEqual(["approval_ref"]);
  });
});
