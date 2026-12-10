// Blank TDW forms that the Coordinator uploads (issue #139, FR-DOC-01, FR-TPL-02, NFR-01, NFR-02, INV-08, INV-09,
// BR-19). Server only. The browser sends the bytes to storage. The server never gets them.
// No race with a download: each upload has a new write-once key, and the row is added only after the hash check.
// A download gets the whole old file or the whole new file.
import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { blankFormName } from "@/lib/forms";
import { EXT, uploadProblem, type UploadRequest } from "@/server/files/rules";
import type { UploadLink } from "@/server/files/storage";
import { appLink } from "@/server/notify/link";
import { requireActive, type DataContext } from "./access";
import { recordAudit } from "./audit";
import { InputProblem, requireCoordinator } from "./coordinator";
import type { FilePort } from "./documents";
import { notifyEvent } from "./notifications";
import { notBlocked } from "./privacy-filter";
import { appUser, blankForm, formCode, type FormCode } from "./schema";

/** The 13 forms with a blank file: TDW_01 to TDW_13. */
export const BLANK_FORMS = formCode.enumValues.filter((c) => blankFormName(c) !== null);

const FORM_KEY = /(^|\/)form\/[^/]+$/;

function checkForm(code: string): FormCode {
  if (!(BLANK_FORMS as readonly string[]).includes(code)) throw new InputProblem("This form has no blank file.");
  return code as FormCode;
}

export type BlankFormRow = { formCode: FormCode; ext: string | null; uploadedAt: Date | null; uploadedBy: string | null };

/** C8 Blank forms tab: the newest upload of each form, or nulls for the original. Coordinator only. */
export async function listBlankForms(ctx: DataContext): Promise<BlankFormRow[]> {
  requireCoordinator(ctx, "lists the blank forms");
  const rows = await ctx.db
    .selectDistinctOn([blankForm.formCode], { formCode: blankForm.formCode, mimeType: blankForm.mimeType, uploadedAt: blankForm.createdAt, uploadedBy: appUser.fullName })
    .from(blankForm)
    .innerJoin(appUser, eq(appUser.id, blankForm.uploadedByUserId))
    .orderBy(asc(blankForm.formCode), desc(blankForm.createdAt), desc(blankForm.id));
  return BLANK_FORMS.map((code) => {
    const r = rows.find((x) => x.formCode === code);
    return { formCode: code, ext: r ? (EXT[r.mimeType] ?? null) : null, uploadedAt: r?.uploadedAt ?? null, uploadedBy: r?.uploadedBy ?? null };
  });
}

type Meta = { sha256: string; size: number; contentType: string };

/** A signed, write-once upload link for a new version of one form. Coordinator only. */
export async function requestBlankFormUpload(ctx: DataContext, input: Meta & { formCode: string }, files: Pick<FilePort, "createUploadLink">): Promise<UploadLink> {
  requireCoordinator(ctx, "uploads a blank form");
  checkForm(input.formCode);
  const req: UploadRequest = { kind: "form", sha256: input.sha256, size: input.size, contentType: input.contentType };
  const problem = uploadProblem(req);
  if (problem) throw new InputProblem(problem);
  return files.createUploadLink(req);
}

/** After the browser upload: check the stored hash and size, add the row, and tell the active Students (D1). */
export async function confirmBlankFormUpload(ctx: DataContext, input: Meta & { formCode: string; key: string }, files: Pick<FilePort, "checkStoredFile">): Promise<void> {
  requireCoordinator(ctx, "uploads a blank form");
  const code = checkForm(input.formCode);
  const problem = uploadProblem({ kind: "form", sha256: input.sha256, size: input.size, contentType: input.contentType });
  if (problem) throw new InputProblem(problem);
  // The key extension must match the type, so the download gets the right name.
  if (!FORM_KEY.test(input.key) || !input.key.endsWith(`.${EXT[input.contentType]}`)) throw new InputProblem("The file key is not valid.");
  if (!(await files.checkStoredFile(input.key, input.sha256, input.size))) throw new InputProblem("The stored file does not match. Upload it again.");

  const row = await ctx.db.transaction(async (tx) => {
    const [r] = await tx
      .insert(blankForm)
      .values({ formCode: code, fileKey: input.key, sha256: input.sha256, sizeBytes: input.size, mimeType: input.contentType, uploadedByUserId: ctx.actor.userId })
      .returning();
    await recordAudit({ db: tx, actor: ctx.actor }, { action: "template.blank_form", targetTable: "blank_form", targetId: r!.id, detail: { formCode: code } });
    return r!;
  });

  // After the commit (INV-30). In-app only: no email port. A failed notice never undoes the upload (NFR-05).
  try {
    const students = await ctx.db.select({ id: appUser.id }).from(appUser).where(and(eq(appUser.role, "student"), eq(appUser.isActive, true), notBlocked()));
    await notifyEvent(ctx, { code: "D1", recipientUserIds: students.map((s) => s.id), targetTable: "blank_form", targetId: row.id, link: appLink("/student/documents") }, null);
  } catch (e) {
    console.error("Notice for event D1 failed:", e instanceof Error ? e.name : "error");
  }
}

/** The download link of one form: a short read link of the newest upload, or null for the original. Any active user. */
export async function blankFormLink(ctx: DataContext, code: string, files: { createReadLink(key: string, fileName?: string): Promise<string> }): Promise<string | null> {
  requireActive(ctx.actor);
  const form = checkForm(code);
  const [newest] = await ctx.db
    .select({ key: blankForm.fileKey, mimeType: blankForm.mimeType })
    .from(blankForm)
    .where(eq(blankForm.formCode, form))
    .orderBy(desc(blankForm.createdAt), desc(blankForm.id))
    .limit(1);
  return newest ? files.createReadLink(newest.key, `${blankFormName(form)}.${EXT[newest.mimeType] ?? "doc"}`) : null;
}
