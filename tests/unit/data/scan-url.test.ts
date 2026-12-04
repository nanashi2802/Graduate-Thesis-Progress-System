// D-18 (C4, C6, C7; FR-DOC-06, NFR-01, NFR-12): a short-lived read link for one scan. Only the Coordinator gets one.
// A refused role makes no query. One call signs one key.
import { beforeEach, describe, expect, it } from "vitest";
import { AccessDeniedError, type Actor } from "@/server/data/access";
import { InputProblem } from "@/server/data/coordinator";
import type { Db } from "@/server/data/db";
import { scanUrl } from "@/server/data/documents";
import * as s from "@/server/data/schema";
import { makeThesisChain } from "../../support/fixtures";
import { makeTestDb } from "../../support/test-db";

const SHA = "a".repeat(64);
const NONE = "00000000-0000-4000-8000-000000000000";
let db: Db;
let chain: Awaited<ReturnType<typeof makeThesisChain>>;
let coordinator: Actor;
let signed: string[];
const files = { createReadLink: async (key: string) => (signed.push(key), `https://store.test/${key}?sig=1`) };

beforeEach(async () => {
  ({ db } = await makeTestDb());
  chain = await makeThesisChain(db);
  coordinator = { userId: chain.coordinator.id, role: "coordinator", isActive: true };
  signed = [];
});

async function documentScan(key: string, mimeType: string) {
  const [doc] = await db
    .insert(s.documentRecord)
    .values({ milestoneInstanceId: chain.milestone.id, formCode: "TDW_12", state: "locked_as_submitted" })
    .returning();
  const [file] = await db
    .insert(s.documentFile)
    .values({ documentRecordId: doc!.id, versionNo: 1, fileKey: key, sha256: SHA, sizeBytes: 10, mimeType, uploadedByUserId: chain.student.id })
    .returning();
  return file!.id;
}

async function sheet(sheetFileKey: string | null) {
  const [attempt] = await db.insert(s.defenseAttempt).values({ milestoneInstanceId: chain.milestone.id, attemptNo: 1 }).returning();
  const [entry] = await db
    .insert(s.evaluationEntry)
    .values({ defenseAttemptId: attempt!.id, memberUserId: chain.adviser.id, form: "TDW_08", sheetFileKey })
    .returning();
  return entry!.id;
}

describe("scanUrl (D-18)", () => {
  it("refuses every role except an active Coordinator, makes no query and signs nothing", async () => {
    let queried = false;
    const spy = new Proxy(db, { get: (t, k) => ((queried = true), Reflect.get(t, k)) }) as Db;
    const refused: Actor[] = [
      ...(["student", "adviser", "panel_member"] as const).map((role) => ({ userId: chain.student.id, role, isActive: true })),
      { ...coordinator, isActive: false },
    ];
    for (const actor of refused) {
      for (const target of [{ documentFileId: NONE }, { evaluationEntryId: NONE }]) {
        await expect(scanUrl({ db: spy, actor }, target, files)).rejects.toThrow(AccessDeniedError);
      }
    }
    expect(queried).toBe(false);
    expect(signed).toEqual([]);
  });

  it("signs the one key of a document file, with its type", async () => {
    await documentScan("t/scan/other.pdf", "application/pdf");
    const [doc] = await db.insert(s.documentRecord).values({ milestoneInstanceId: chain.milestone.id, formCode: "OR" }).returning();
    const [file] = await db
      .insert(s.documentFile)
      .values({ documentRecordId: doc!.id, versionNo: 1, fileKey: "t/scan/or.jpg", sha256: SHA, sizeBytes: 10, mimeType: "image/jpeg", uploadedByUserId: chain.student.id })
      .returning();
    await expect(scanUrl({ db, actor: coordinator }, { documentFileId: file!.id }, files)).resolves.toEqual({
      url: "https://store.test/t/scan/or.jpg?sig=1",
      mimeType: "image/jpeg",
    });
    expect(signed).toEqual(["t/scan/or.jpg"]);
  });

  it("signs the sheet of an evaluation entry, with the type from the key", async () => {
    const id = await sheet("t/scan/sheet.png");
    await expect(scanUrl({ db, actor: coordinator }, { evaluationEntryId: id }, files)).resolves.toEqual({
      url: "https://store.test/t/scan/sheet.png?sig=1",
      mimeType: "image/png",
    });
    expect(signed).toEqual(["t/scan/sheet.png"]);
  });

  it("says that there is no scan for an unknown id or a sheet with no upload", async () => {
    const empty = await sheet(null);
    for (const target of [{ documentFileId: NONE }, { evaluationEntryId: NONE }, { evaluationEntryId: empty }]) {
      await expect(scanUrl({ db, actor: coordinator }, target, files)).rejects.toThrow(InputProblem);
    }
    expect(signed).toEqual([]);
  });
});
