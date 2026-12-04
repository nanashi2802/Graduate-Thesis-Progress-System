// D-12 (C4, FR-DOC-06, FR-DOC-07, NFR-01): one read of every scan that waits for the Coordinator, oldest first, with
// the Student, the document and the latest file. Only the Coordinator reads it. A refused role makes no query.
import { beforeEach, describe, expect, it } from "vitest";
import { AccessDeniedError, type Actor } from "@/server/data/access";
import type { Db } from "@/server/data/db";
import { scanInbox } from "@/server/data/documents";
import * as s from "@/server/data/schema";
import { makeThesisChain, makeUser } from "../../support/fixtures";
import { makeTestDb } from "../../support/test-db";

let db: Db;
let chain: Awaited<ReturnType<typeof makeThesisChain>>;
let coordinator: Actor;

beforeEach(async () => {
  ({ db } = await makeTestDb());
  chain = await makeThesisChain(db);
  coordinator = { userId: chain.coordinator.id, role: "coordinator", isActive: true };
});

let n = 0;
async function doc(formCode: s.FormCode, state: s.LiveDocumentState, uploads: string[], over: { optional?: boolean; by?: string } = {}) {
  const [d] = await db
    .insert(s.documentRecord)
    .values({ milestoneInstanceId: chain.milestone.id, formCode, state, optional: over.optional ?? false })
    .returning();
  const ids: string[] = [];
  for (const [i, at] of uploads.entries()) {
    const [f] = await db
      .insert(s.documentFile)
      .values({
        documentRecordId: d!.id,
        versionNo: i + 1,
        fileKey: `t/scan/${++n}.pdf`,
        sha256: String(i + 1).repeat(64),
        sizeBytes: 10,
        mimeType: "application/pdf",
        uploadedByUserId: over.by ?? chain.student.id,
        uploadedAt: new Date(at),
      })
      .returning();
    ids.push(f!.id);
  }
  return { id: d!.id, fileIds: ids };
}

describe("scanInbox (D-12)", () => {
  it("refuses every role except an active Coordinator, and makes no query", async () => {
    let queried = false;
    const spy = new Proxy(db, { get: (t, k) => ((queried = true), Reflect.get(t, k)) }) as Db;
    for (const role of ["student", "adviser", "panel_member"] as const) {
      await expect(scanInbox({ db: spy, actor: { userId: chain.student.id, role, isActive: true } })).rejects.toThrow(AccessDeniedError);
    }
    await expect(scanInbox({ db: spy, actor: { ...coordinator, isActive: false } })).rejects.toThrow(AccessDeniedError);
    expect(queried).toBe(false);
  });

  it("lists only the waiting scans, oldest first by the newest file, with the Student and the uploader", async () => {
    const panel = await makeUser(db, "panel_member");
    // A corrected scan: the newest file counts, not the first one.
    const corrected = await doc("TDW_03", "locked_as_submitted", ["2027-01-01T00:00:00Z", "2027-01-09T00:00:00Z"]);
    const older = await doc("TDW_07", "scan_uploaded", ["2027-01-05T00:00:00Z"], { by: panel.id });
    await doc("OR", "verified", ["2027-01-02T00:00:00Z"]);
    await doc("TDW_06", "returned", ["2027-01-02T00:00:00Z"]);
    await doc("TDW_12", "prepared", []);
    // D-25: an optional copy stops at Scan uploaded and is never reviewed.
    await doc("TDW_01", "scan_uploaded", ["2027-01-02T00:00:00Z"], { optional: true });

    const rows = await scanInbox({ db, actor: coordinator });
    expect(rows.map((r) => r.documentId)).toEqual([older.id, corrected.id]);
    expect(rows[0]).toMatchObject({
      fileId: older.fileIds[0],
      versionNo: 1,
      formCode: "TDW_07",
      state: "scan_uploaded",
      thesisId: chain.thesis.id,
      studentName: chain.student.fullName,
      milestone: "proposal",
      uploadedAt: new Date("2027-01-05T00:00:00Z"),
      uploadedByName: panel.fullName,
      sha256: "1".repeat(64),
      mimeType: "application/pdf",
    });
    expect(rows[1]).toMatchObject({ fileId: corrected.fileIds[1], versionNo: 2, sha256: "2".repeat(64), uploadedByName: chain.student.fullName });
    // No file key leaves the server.
    expect(JSON.stringify(rows)).not.toContain("t/scan/");
  });

  it("gives the label of the template item, and null with no item", async () => {
    const [item] = await db
      .insert(s.templateRequiredItem)
      .values({ templateVersionId: chain.version.id, formCode: "CERTIFICATION", label: "Certification of the manuscript (fake)", uploaderRole: "student" })
      .returning();
    const [withItem] = await db
      .insert(s.documentRecord)
      .values({ milestoneInstanceId: chain.milestone.id, formCode: "CERTIFICATION", templateRequiredItemId: item!.id, linkedCommitId: chain.commit.id, state: "locked_as_submitted" })
      .returning();
    await db
      .insert(s.documentFile)
      .values({ documentRecordId: withItem!.id, versionNo: 1, fileKey: "t/scan/cert.pdf", sha256: "a".repeat(64), sizeBytes: 10, mimeType: "application/pdf", uploadedByUserId: chain.student.id });
    await doc("OR", "locked_as_submitted", ["2027-01-02T00:00:00Z"]);
    const labels = Object.fromEntries((await scanInbox({ db, actor: coordinator })).map((r) => [r.formCode, r.label]));
    expect(labels).toEqual({ CERTIFICATION: "Certification of the manuscript (fake)", OR: null });
  });
});
