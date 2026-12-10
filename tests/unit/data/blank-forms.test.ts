// Issue #139 (FR-DOC-01, NFR-01, NFR-02, INV-08, INV-09, BR-19): the Coordinator uploads new blank TDW forms.
// Only the Coordinator uploads. The newest row wins. A row is never changed. The active Students get event D1.
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { AccessDeniedError, type Actor } from "@/server/data/access";
import { blankFormLink, confirmBlankFormUpload, listBlankForms, requestBlankFormUpload } from "@/server/data/blank-forms";
import { InputProblem } from "@/server/data/coordinator";
import type { Db } from "@/server/data/db";
import * as s from "@/server/data/schema";
import { makeUser } from "../../support/fixtures";
import { makeTestDb } from "../../support/test-db";

const SHA = "b".repeat(64);
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
let db: Db;
let coordinator: Actor;
let student: Actor;
let stored: boolean;
let keys: number;
const files = {
  createUploadLink: async () => ({ key: `form/k${++keys}.docx`, url: "https://store.test/put", headers: {} }),
  checkStoredFile: async () => stored,
  createReadLink: async (key: string, fileName?: string) => `https://store.test/${key}?name=${fileName}`,
};
const meta = { sha256: SHA, size: 10, contentType: DOCX };

beforeEach(async () => {
  ({ db } = await makeTestDb());
  const c = await makeUser(db, "coordinator");
  const st = await makeUser(db, "student");
  coordinator = { userId: c.id, role: "coordinator", isActive: true };
  student = { userId: st.id, role: "student", isActive: true };
  stored = true;
  keys = 0;
});

async function upload(formCode: string) {
  const link = await requestBlankFormUpload({ db, actor: coordinator }, { ...meta, formCode }, files);
  await confirmBlankFormUpload({ db, actor: coordinator }, { ...meta, formCode, key: link.key }, files);
  return link.key;
}

describe("blank form uploads (issue #139)", () => {
  it("refuses every role except an active Coordinator", async () => {
    const refused: Actor[] = [
      student,
      { ...student, role: "adviser" },
      { ...student, role: "panel_member" },
      { ...coordinator, isActive: false },
    ];
    for (const actor of refused) {
      await expect(requestBlankFormUpload({ db, actor }, { ...meta, formCode: "TDW_07" }, files)).rejects.toThrow(AccessDeniedError);
      await expect(confirmBlankFormUpload({ db, actor }, { ...meta, formCode: "TDW_07", key: "form/x.docx" }, files)).rejects.toThrow(AccessDeniedError);
      await expect(listBlankForms({ db, actor })).rejects.toThrow(AccessDeniedError);
    }
    expect(await db.select().from(s.blankForm)).toHaveLength(0);
  });

  it("refuses a form with no blank file, a PDF, a bad key and a hash mismatch", async () => {
    const ctx = { db, actor: coordinator };
    await expect(requestBlankFormUpload(ctx, { ...meta, formCode: "OR" }, files)).rejects.toThrow(InputProblem);
    await expect(requestBlankFormUpload(ctx, { ...meta, contentType: "application/pdf", formCode: "TDW_07" }, files)).rejects.toThrow(/\.docx/);
    await expect(confirmBlankFormUpload(ctx, { ...meta, formCode: "TDW_07", key: "scan/x.pdf" }, files)).rejects.toThrow(/key/);
    // A .docx key with the .doc type would download under the wrong name.
    await expect(confirmBlankFormUpload(ctx, { ...meta, contentType: "application/msword", formCode: "TDW_07", key: "form/x.docx" }, files)).rejects.toThrow(/key/);
    stored = false;
    await expect(confirmBlankFormUpload(ctx, { ...meta, formCode: "TDW_07", key: "form/x.docx" }, files)).rejects.toThrow(/does not match/);
    expect(await db.select().from(s.blankForm)).toHaveLength(0);
  });

  it("gives null (the original) before an upload, then the newest upload with the form name", async () => {
    expect(await blankFormLink({ db, actor: student }, "TDW_07", files)).toBeNull();
    await upload("TDW_07");
    const newest = await upload("TDW_07");
    expect(await blankFormLink({ db, actor: student }, "TDW_07", files)).toBe(`https://store.test/${newest}?name=TDW-07.docx`);
    expect(await blankFormLink({ db, actor: student }, "TDW_08", files)).toBeNull();
    const rows = await listBlankForms({ db, actor: coordinator });
    expect(rows).toHaveLength(13);
    expect(rows.find((r) => r.formCode === "TDW_07")?.ext).toBe("docx");
    expect(rows.find((r) => r.formCode === "TDW_08")?.uploadedAt).toBeNull();
  });

  it("keeps each row: no update and no delete (INV-08, BR-19)", async () => {
    await upload("TDW_03");
    await expect(db.update(s.blankForm).set({ mimeType: "x" })).rejects.toThrow();
    await expect(db.delete(s.blankForm)).rejects.toThrow();
    expect(await db.select().from(s.blankForm)).toHaveLength(1);
  });

  it("tells each active Student in-app (D1) and writes an audit record", async () => {
    const off = await makeUser(db, "student");
    await db.update(s.appUser).set({ isActive: false }).where(eq(s.appUser.id, off.id));
    const blocked = await makeUser(db, "student"); // FR-PRV-04: a blocked Student gets no notice.
    await db.update(s.appUser).set({ notInUseAt: new Date(), notInUseReason: "privacy_block" }).where(eq(s.appUser.id, blocked.id));
    await upload("TDW_07");
    const notes = await db.select().from(s.notification).where(eq(s.notification.eventCode, "D1"));
    expect(notes.map((n) => n.recipientUserId)).toEqual([student.userId]);
    const audit = await db.select().from(s.auditRecord).where(eq(s.auditRecord.action, "template.blank_form"));
    expect(audit).toHaveLength(1);
  });
});
