// Deliverables, scan upload and Coordinator review (S3, C4): FR-DOC-01, FR-DOC-03,
// FR-DOC-06, FR-DOC-07, FR-DOC-11, BR-12, BR-13, BR-19, NFR-01, NFR-02, NFR-03, AD-B-019.
// Server only. Each change calls `decideDocumentChange`, then writes the new state, one
// `document_event` history row for each step and one audit record, in one transaction.
// The browser sends the bytes straight to storage (NFR-12). The server never gets them.
import "server-only";
import { and, asc, desc, eq, inArray, isNull, max, ne } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { committeeKindFor } from "@/server/domain/committee";
import { canUploadScan, decideDocumentChange, type DocumentActor, type DocumentState } from "@/server/domain/documents";
import { uploadProblem, type UploadRequest } from "@/server/files/rules";
import type { UploadLink } from "@/server/files/storage";
import { AccessDeniedError, requireActive, type DataContext } from "./access";
import { recordAudit } from "./audit";
import { linkAppointmentForm, linkNda } from "./committees";
import { InputProblem, requireCoordinator } from "./coordinator";
import { emitSafely } from "./recipients";
import {
  appUser,
  committee,
  committeeMember,
  documentEvent,
  documentFile,
  documentRecord,
  evaluationEntry,
  manuscriptCommit,
  milestoneInstance,
  submissionPr,
  templateRequiredItem,
  thesisInstance,
  type UserRole,
} from "./schema";
import { readableTheses, requireThesisRead } from "./scope";
import { appLink } from "@/server/notify/link";

/** The two storage calls this module needs. The app passes `src/server/files/storage.ts`; tests pass a fake. */
export type FilePort = {
  createUploadLink(req: UploadRequest): Promise<UploadLink>;
  checkStoredFile(key: string, sha256: string, size: number): Promise<boolean>;
};

export type DocBlockCode =
  | "not_found"
  | "wrong_actor"
  | "not_allowed"
  | "reason_required"
  | "locked"
  | "bad_file"
  | "bad_key"
  | "hash_mismatch"
  | "subject_required"
  | "subject_not_seat"
  | "no_commit"
  | "optional_copy"
  | "not_advising_form"
  | "confirm_required"
  | "no_committee";

export type DocResult<T> = { ok: true; value: T } | { ok: false; code: DocBlockCode; reason: string };

const MESSAGES: Record<DocBlockCode, string> = {
  not_found: "The record does not exist.",
  wrong_actor: "Your role cannot make this change.",
  not_allowed: "This document change is not allowed.",
  reason_required: "Write a reason.",
  locked: "The scan is locked. A new file needs a Return first.",
  bad_file: "The file is not allowed.",
  bad_key: "The upload is not valid. Start the upload again.",
  hash_mismatch: "The stored file does not match the hash from your browser. No record is made.",
  subject_required: "Choose the member for this NDA.",
  subject_not_seat: "This person has no seat on the committee of this thesis.",
  no_commit: "Upload a manuscript commit first. This form is signed for one commit.",
  optional_copy: "An optional copy is not reviewed.",
  not_advising_form: "Only TDW 01, TDW 02 and TDW 04 have an optional copy.",
  confirm_required: "Confirm that the scan matches the signed paper.",
  no_committee: "Propose the committee seats first.",
};

/** FR-DOC-12, D-25: the advising forms with an optional copy, in the order of Guidelines A.1 to A.4. */
export const ADVISING_FORMS = ["TDW_01", "TDW_04", "TDW_02"] as const;
export type AdvisingForm = (typeof ADVISING_FORMS)[number];
const ADVISING_LABEL: Record<AdvisingForm, string> = {
  TDW_01: "TDW 01 copy",
  TDW_04: "TDW 04 copy",
  TDW_02: "TDW 02 copy",
};

const refuse = <T>(code: DocBlockCode, reason?: string): DocResult<T> => ({ ok: false, code, reason: reason ?? MESSAGES[code] });

// The forms that INV-34 ties to one manuscript commit.
const SIGNED_FORMS: readonly string[] = ["CERTIFICATION", "SIGNED_FINAL_MANUSCRIPT"];

// A scan key from `newFileKey(prefix, "scan", ...)`.
const SCAN_KEY = /(^|\/)scan\/[^/]+\.(pdf|jpg|png)$/;

async function loadMilestone(ctx: DataContext, milestoneId: string) {
  const [m] = await ctx.db.select().from(milestoneInstance).where(eq(milestoneInstance.id, milestoneId));
  if (!m) throw new AccessDeniedError("no access to this milestone");
  await requireThesisRead(ctx, m.thesisInstanceId);
  return m;
}

async function loadDocument(ctx: DataContext, documentId: string) {
  const [row] = await ctx.db
    .select({ doc: documentRecord, uploaderRole: templateRequiredItem.uploaderRole })
    .from(documentRecord)
    .leftJoin(templateRequiredItem, eq(templateRequiredItem.id, documentRecord.templateRequiredItemId))
    .where(eq(documentRecord.id, documentId));
  if (!row) throw new AccessDeniedError("no access to this document");
  await loadMilestone(ctx, row.doc.milestoneInstanceId);
  return row;
}

// The committee paper (FR-CMT-04). Owner, 7 Dec 2026 (issue #132): the Coordinator scans the signed paper, so the
// upload is the Verify (FR-DOC-06) and it links the record to its seat or committee. No Link step, no C4 check.
const COMMITTEE_FORMS: readonly string[] = ["TDW_05", "TDW_06", "TDW_11"];

class LinkRefused extends Error {
  constructor(readonly result: DocResult<null>) {
    super(result.ok ? "" : result.reason);
  }
}

/** Link a committee form to its committee, or an NDA to its member's seat, with the checks of the C3 link functions. */
async function linkCommitteePaper(ctx: DataContext, doc: typeof documentRecord.$inferSelect): Promise<DocResult<null>> {
  const [m] = await ctx.db.select().from(milestoneInstance).where(eq(milestoneInstance.id, doc.milestoneInstanceId));
  const kind = m ? committeeKindFor(m.milestoneCode) : null;
  const [c] = kind
    ? await ctx.db.select().from(committee).where(and(eq(committee.thesisInstanceId, m!.thesisInstanceId), eq(committee.kind, kind)))
    : [];
  if (!c) return refuse("no_committee");
  if (doc.formCode !== "TDW_05") {
    const r = await linkAppointmentForm(ctx, { committeeId: c.id, documentId: doc.id });
    return r.ok ? r : refuse("not_allowed", r.reason);
  }
  const [seat] = await ctx.db
    .select({ id: committeeMember.id })
    .from(committeeMember)
    .where(and(eq(committeeMember.committeeId, c.id), eq(committeeMember.memberUserId, doc.subjectUserId ?? ""), ne(committeeMember.status, "declined")));
  if (!seat) return refuse("subject_not_seat");
  const r = await linkNda(ctx, { seatId: seat.id, documentId: doc.id });
  return r.ok ? r : refuse("not_allowed", r.reason);
}

// TDW 05, 06 and 11 come from the Coordinator (FR-CMT-04). Other items name their uploader.
function uploaderRoleOf(formCode: string, itemRole: UserRole | null): UserRole {
  if (itemRole) return itemRole;
  return ["TDW_05", "TDW_06", "TDW_11"].includes(formCode) ? "coordinator" : "student";
}

type Tx = Parameters<Parameters<DataContext["db"]["transaction"]>[0]>[0];

async function step(tx: Tx, ctx: DataContext, documentId: string, from: DocumentState, to: DocumentState, reason: string | null) {
  await tx.insert(documentEvent).values({ documentRecordId: documentId, fromState: from, toState: to, reason, actorUserId: ctx.actor.userId });
}

/** The milestones of the theses the actor can read, oldest first. For a Student: their own thesis only (ERD §8). */
export async function readableMilestones(ctx: DataContext) {
  requireActive(ctx.actor);
  const theses = await readableTheses(ctx);
  if (theses.length === 0) return [];
  return ctx.db
    .select({ id: milestoneInstance.id, thesisId: milestoneInstance.thesisInstanceId, code: milestoneInstance.milestoneCode, status: milestoneInstance.status })
    .from(milestoneInstance)
    .where(inArray(milestoneInstance.thesisInstanceId, theses.map((x) => x.id)))
    .orderBy(asc(milestoneInstance.openedAt));
}

export type Deliverable = {
  requiredItemId: string;
  formCode: string;
  label: string;
  paperSigners: string | null;
  uploaderRole: UserRole;
  neededForDateConfirmation: boolean;
  records: { id: string; subjectUserId: string | null; state: DocumentState }[];
};

/** FR-DOC-01: the template items of the milestone, with the signers and the state of each record. */
export async function deliverables(ctx: DataContext, milestoneId: string): Promise<Deliverable[]> {
  const m = await loadMilestone(ctx, milestoneId);
  const items = await ctx.db
    .select()
    .from(templateRequiredItem)
    .where(eq(templateRequiredItem.templateVersionId, m.templateVersionId));
  // D-25: an optional copy has no template item, so it never shows here (FR-DOC-08).
  const docs = await ctx.db
    .select()
    .from(documentRecord)
    .where(and(eq(documentRecord.milestoneInstanceId, milestoneId), eq(documentRecord.optional, false)));
  return items.map((i) => ({
    requiredItemId: i.id,
    formCode: i.formCode,
    label: i.label,
    paperSigners: i.paperSigners,
    uploaderRole: i.uploaderRole,
    neededForDateConfirmation: i.neededForDateConfirmation,
    records: docs
      .filter((d) => d.templateRequiredItemId === i.id)
      .map((d) => ({ id: d.id, subjectUserId: d.subjectUserId, state: d.state })),
  }));
}

export type AdvisingCopy = { formCode: AdvisingForm; label: string; documentId: string | null; state: DocumentState };

/** FR-DOC-12, D-25: the optional copies of the advising forms on a Milestone 1 (Proposal). Empty for other milestones. */
export async function advisingCopies(ctx: DataContext, milestoneId: string): Promise<AdvisingCopy[]> {
  const m = await loadMilestone(ctx, milestoneId);
  if (m.milestoneCode !== "proposal") return [];
  const docs = await ctx.db
    .select()
    .from(documentRecord)
    .where(and(eq(documentRecord.milestoneInstanceId, m.id), eq(documentRecord.optional, true)));
  return ADVISING_FORMS.map((formCode) => {
    const d = docs.find((x) => x.formCode === formCode);
    return { formCode, label: ADVISING_LABEL[formCode], documentId: d?.id ?? null, state: d?.state ?? "not_started" };
  });
}

/**
 * FR-DOC-12, D-25: the Student asks for an upload link for one optional copy of an advising form.
 * The record lives on the Milestone 1 of the Student's own thesis. It is write-once: after the upload,
 * `canUploadScan` is false, and no Return exists for a copy.
 */
export async function requestAdvisingCopyUpload(
  ctx: DataContext,
  input: { formCode: AdvisingForm; sha256: string; size: number; contentType: string },
  files: FilePort,
): Promise<DocResult<{ documentId: string; link: UploadLink }>> {
  requireActive(ctx.actor);
  if (ctx.actor.role !== "student") throw new AccessDeniedError("only the Student uploads an optional copy");
  const theses = await readableTheses(ctx);
  const thesis = theses[0];
  if (!thesis) throw new AccessDeniedError("the Student has no thesis");
  if (!(ADVISING_FORMS as readonly string[]).includes(input.formCode)) return refuse("not_advising_form");
  const req: UploadRequest = { kind: "scan", sha256: input.sha256, size: input.size, contentType: input.contentType };
  const problem = uploadProblem(req);
  if (problem) return refuse("bad_file", problem);
  const [m] = await ctx.db
    .select()
    .from(milestoneInstance)
    .where(and(eq(milestoneInstance.thesisInstanceId, thesis.id), eq(milestoneInstance.milestoneCode, "proposal")));
  if (!m) return refuse("not_found");
  const record = await ctx.db.transaction(async (tx) => {
    const [found] = await tx
      .select()
      .from(documentRecord)
      .where(and(eq(documentRecord.milestoneInstanceId, m.id), eq(documentRecord.formCode, input.formCode), eq(documentRecord.optional, true)));
    if (found) return found;
    const [doc] = await tx
      .insert(documentRecord)
      .values({ milestoneInstanceId: m.id, formCode: input.formCode, optional: true, state: "prepared" })
      .returning();
    await step(tx, ctx, doc!.id, "not_started", "prepared", null);
    await recordAudit({ db: tx, actor: ctx.actor }, {
      action: "document.prepared",
      targetTable: "document_record",
      targetId: doc!.id,
      detail: { formCode: input.formCode, optional: true },
    });
    return doc!;
  });
  if (!canUploadScan(record.state)) return refuse("locked");
  return { ok: true, value: { documentId: record.id, link: await files.createUploadLink(req) } };
}

/**
 * FR-DOC-03: check the uploader and the file, find or make the record (state Prepared),
 * and sign a write-once upload link (INV-09). Nothing locks until `confirmScanUpload`.
 */
export async function requestScanUpload(
  ctx: DataContext,
  input: { milestoneId: string; requiredItemId: string; subjectUserId: string | null; sha256: string; size: number; contentType: string },
  files: FilePort,
): Promise<DocResult<{ documentId: string; link: UploadLink }>> {
  requireActive(ctx.actor);
  const m = await loadMilestone(ctx, input.milestoneId);
  const [item] = await ctx.db
    .select()
    .from(templateRequiredItem)
    .where(and(eq(templateRequiredItem.id, input.requiredItemId), eq(templateRequiredItem.templateVersionId, m.templateVersionId)));
  if (!item) return refuse("not_found");
  if (ctx.actor.role !== uploaderRoleOf(item.formCode, item.uploaderRole)) return refuse("wrong_actor");
  if (item.formCode === "TDW_05" && !input.subjectUserId) return refuse("subject_required");
  const req: UploadRequest = { kind: "scan", sha256: input.sha256, size: input.size, contentType: input.contentType };
  const problem = uploadProblem(req);
  if (problem) return refuse("bad_file", problem);

  const subject = item.formCode === "TDW_05" ? input.subjectUserId : null;
  // INV-34: the certification and the signed final manuscript are signed for one commit. Link the newest one.
  let linkedCommitId: string | null = null;
  if (SIGNED_FORMS.includes(item.formCode)) {
    const [newest] = await ctx.db
      .select({ id: manuscriptCommit.id })
      .from(manuscriptCommit)
      .innerJoin(submissionPr, eq(submissionPr.id, manuscriptCommit.submissionPrId))
      .where(eq(submissionPr.milestoneInstanceId, m.id))
      .orderBy(desc(manuscriptCommit.ordinal))
      .limit(1);
    if (!newest) return refuse("no_commit");
    linkedCommitId = newest.id;
  }
  if (subject) {
    // An NDA belongs to a Panel Member with a seat that is not declined (FR-CMT-03).
    const [seat] = await ctx.db
      .select({ id: committeeMember.id })
      .from(committeeMember)
      .innerJoin(committee, eq(committee.id, committeeMember.committeeId))
      .where(and(eq(committee.thesisInstanceId, m.thesisInstanceId), eq(committeeMember.memberUserId, subject), ne(committeeMember.status, "declined")));
    if (!seat) return refuse("subject_not_seat");
  }
  const record = await ctx.db.transaction(async (tx) => {
    const [found] = await tx
      .select()
      .from(documentRecord)
      .where(
        and(
          eq(documentRecord.milestoneInstanceId, m.id),
          eq(documentRecord.templateRequiredItemId, item.id),
          subject ? eq(documentRecord.subjectUserId, subject) : isNull(documentRecord.subjectUserId),
        ),
      );
    if (found) return found;
    // FR-DOC-04: the app sets Prepared. The prefilled PDF comes with the form pack (FR-DOC-05, Phase 4).
    const [doc] = await tx
      .insert(documentRecord)
      .values({ milestoneInstanceId: m.id, templateRequiredItemId: item.id, formCode: item.formCode, subjectUserId: subject, linkedCommitId, state: "prepared" })
      .returning();
    await step(tx, ctx, doc!.id, "not_started", "prepared", null);
    await recordAudit({ db: tx, actor: ctx.actor }, {
      action: "document.prepared",
      targetTable: "document_record",
      targetId: doc!.id,
      detail: { formCode: item.formCode },
    });
    return doc!;
  });
  if (!canUploadScan(record.state)) return refuse("locked");
  return { ok: true, value: { documentId: record.id, link: await files.createUploadLink(req) } };
}

/**
 * FR-DOC-03, NFR-02, BR-19: after the browser upload, check the stored hash and size,
 * then write the file row and lock the scan. A corrected scan after a Return locks the same way (BR-12).
 */
export async function confirmScanUpload(
  ctx: DataContext,
  input: { documentId: string; key: string; sha256: string; size: number; contentType: string; matchesPaper?: boolean },
  files: FilePort,
): Promise<DocResult<null>> {
  requireActive(ctx.actor);
  const { doc, uploaderRole } = await loadDocument(ctx, input.documentId);
  if (ctx.actor.role !== uploaderRoleOf(doc.formCode, uploaderRole)) return refuse("wrong_actor");
  const committeePaper = !doc.optional && COMMITTEE_FORMS.includes(doc.formCode);
  // The upload is the Verify, so it needs the same confirmation (FR-DOC-06, BR-19).
  if (committeePaper && !input.matchesPaper) return refuse("confirm_required");
  if (!canUploadScan(doc.state)) return refuse("locked");
  if (uploadProblem({ kind: "scan", sha256: input.sha256, size: input.size, contentType: input.contentType })) return refuse("bad_file");
  if (!SCAN_KEY.test(input.key)) return refuse("bad_key");
  const [used] = await ctx.db.select({ id: documentFile.id }).from(documentFile).where(eq(documentFile.fileKey, input.key));
  if (used) return refuse("bad_key");
  if (!(await files.checkStoredFile(input.key, input.sha256, input.size))) return refuse("hash_mismatch");

  const actor: DocumentActor = "uploader";
  // D-25: an optional copy stops at Scan uploaded. It is never locked as submitted, so it never waits for a review.
  const path: [DocumentState, DocumentState, DocumentActor][] = doc.optional
    ? [[doc.state, "scan_uploaded", actor]]
    : [
        [doc.state, "scan_uploaded", actor],
        ["scan_uploaded", "locked_as_submitted", "system"],
        ...(committeePaper ? [["locked_as_submitted", "verified", "coordinator"] as [DocumentState, DocumentState, DocumentActor]] : []),
      ];
  const finalState = path.at(-1)![1];
  for (const [from, to, who] of path) {
    const d = decideDocumentChange(from, to, who);
    if (!d.ok) return refuse(d.code, d.reason);
  }

  try {
    return await ctx.db.transaction(async (tx) => {
      const [last] = await tx
        .select({ n: max(documentFile.versionNo) })
        .from(documentFile)
        .where(eq(documentFile.documentRecordId, doc.id));
      const versionNo = (last?.n ?? 0) + 1;
      await tx.insert(documentFile).values({
        documentRecordId: doc.id,
        versionNo,
        fileKey: input.key,
        sha256: input.sha256,
        sizeBytes: input.size,
        mimeType: input.contentType,
        uploadedByUserId: ctx.actor.userId,
      });
      for (const [from, to] of path) await step(tx, ctx, doc.id, from, to, null);
      await tx.update(documentRecord).set({ state: finalState }).where(eq(documentRecord.id, doc.id));
      await recordAudit({ db: tx, actor: ctx.actor }, {
        action: "document.upload_scan",
        targetTable: "document_record",
        targetId: doc.id,
        detail: { formCode: doc.formCode, versionNo, ...(doc.optional ? { optional: true } : {}) },
      });
      if (committeePaper) {
        await recordAudit({ db: tx, actor: ctx.actor }, { action: "document.verified", targetTable: "document_record", targetId: doc.id, detail: { formCode: doc.formCode, from: "locked_as_submitted", onUpload: true } });
        // A refused link rolls back the whole upload, so no scan is left locked with no seat (BR-19).
        const linked = await linkCommitteePaper({ db: tx, actor: ctx.actor }, { ...doc, state: finalState });
        if (!linked.ok) throw new LinkRefused(linked);
      }
      return { ok: true, value: null } as const;
    });
  } catch (e) {
    if (e instanceof LinkRefused) return e.result;
    throw e;
  }
}

/** FR-DOC-06, FR-DOC-07: the Coordinator verifies a document or returns it with a reason (D-28). */
export async function reviewDocument(
  ctx: DataContext,
  input: { documentId: string; to: "verified" | "returned"; reason?: string | null },
): Promise<DocResult<null>> {
  requireActive(ctx.actor);
  if (ctx.actor.role !== "coordinator") throw new AccessDeniedError("only the Coordinator reviews documents");
  const { doc } = await loadDocument(ctx, input.documentId);
  // D-25: an optional copy is never reviewed.
  if (doc.optional) return refuse("optional_copy");
  const reason = input.reason?.trim() ? input.reason.trim() : null;
  // BR-13: a Return needs a reason.
  if (input.to === "returned" && !reason) return refuse("reason_required");
  const d = decideDocumentChange(doc.state, input.to, "coordinator", reason);
  if (!d.ok) return refuse(d.code, d.reason);
  const result = await ctx.db.transaction(async (tx) => {
    await step(tx, ctx, doc.id, doc.state, input.to, reason);
    await tx.update(documentRecord).set({ state: input.to }).where(eq(documentRecord.id, doc.id));
    await recordAudit({ db: tx, actor: ctx.actor }, {
      action: `document.${input.to}`,
      targetTable: "document_record",
      targetId: doc.id,
      detail: { formCode: doc.formCode, from: doc.state },
    });
    return { ok: true, value: null } as const;
  });
  // B3 (FR-NTF-01): the Student learns of a Return. It runs after the commit and never throws (INV-30).
  if (input.to === "returned") {
    const m = await loadMilestone(ctx, doc.milestoneInstanceId);
    await emitSafely(ctx, "B3", { thesisId: m.thesisInstanceId, milestone: m.milestoneCode }, { link: appLink("/student/documents"), targetTable: "document_record", targetId: doc.id });
  }
  return result;
}

/** FR-DOC-11: the state history and the file versions of one document. No file keys leave the server. */
export async function documentHistory(ctx: DataContext, documentId: string) {
  requireActive(ctx.actor);
  const { doc } = await loadDocument(ctx, documentId);
  const events = await ctx.db
    .select({
      fromState: documentEvent.fromState,
      toState: documentEvent.toState,
      reason: documentEvent.reason,
      actorUserId: documentEvent.actorUserId,
      createdAt: documentEvent.createdAt,
    })
    .from(documentEvent)
    .where(eq(documentEvent.documentRecordId, doc.id))
    .orderBy(asc(documentEvent.id));
  const fileRows = await ctx.db
    .select({
      // D-18 (C7): `scanUrl` takes the id. The key stays on the server.
      id: documentFile.id,
      versionNo: documentFile.versionNo,
      sha256: documentFile.sha256,
      sizeBytes: documentFile.sizeBytes,
      mimeType: documentFile.mimeType,
      uploadedByUserId: documentFile.uploadedByUserId,
      uploadedAt: documentFile.uploadedAt,
    })
    .from(documentFile)
    .where(eq(documentFile.documentRecordId, doc.id))
    .orderBy(asc(documentFile.versionNo));
  return { state: doc.state, events, files: fileRows };
}

/** D-18: one scan on C4, C6 or C7: a `document_file` row, or the sheet of an `evaluation_entry`. */
export type ScanTarget = { documentFileId: string } | { evaluationEntryId: string };

// A sheet has no type column. Its key ends with the type that the upload signed (`newFileKey`).
const TYPE_OF_EXT: Record<string, string> = { pdf: "application/pdf", jpg: "image/jpeg", png: "image/png" };

/**
 * D-18 (FR-DOC-06, NFR-01, NFR-12): a short-lived read link for one scan. The Coordinator only, checked before any
 * query. One call signs one key. The key never leaves the server on its own.
 */
export async function scanUrl(ctx: DataContext, target: ScanTarget, files: { createReadLink(key: string): Promise<string> }): Promise<{ url: string; mimeType: string }> {
  requireCoordinator(ctx, "opens a scan");
  let scan: { key: string | null; mimeType?: string } | undefined;
  if ("documentFileId" in target) {
    [scan] = await ctx.db.select({ key: documentFile.fileKey, mimeType: documentFile.mimeType }).from(documentFile).where(eq(documentFile.id, target.documentFileId));
  } else {
    [scan] = await ctx.db.select({ key: evaluationEntry.sheetFileKey }).from(evaluationEntry).where(eq(evaluationEntry.id, target.evaluationEntryId));
  }
  if (!scan?.key) throw new InputProblem("There is no scan for this record.");
  const mimeType = scan.mimeType ?? TYPE_OF_EXT[scan.key.slice(scan.key.lastIndexOf(".") + 1)] ?? "application/pdf";
  return { url: await files.createReadLink(scan.key), mimeType };
}

/**
 * D-12 (C4, FR-DOC-06, FR-DOC-07, NFR-01): every scan that waits for the Coordinator, oldest first, each with its newest
 * file. One read. The Coordinator only, checked before any query. An optional copy is never reviewed (D-25).
 * No file key leaves the server: the screen asks `scanUrl` for one link.
 */
export async function scanInbox(ctx: DataContext) {
  requireCoordinator(ctx, "reads the scan inbox");
  const student = alias(appUser, "student");
  const uploader = alias(appUser, "uploader");
  const rows = await ctx.db
    .selectDistinctOn([documentRecord.id], {
      documentId: documentRecord.id,
      fileId: documentFile.id,
      versionNo: documentFile.versionNo,
      formCode: documentRecord.formCode,
      /** The label of the template item. Null for a document with no item. */
      label: templateRequiredItem.label,
      state: documentRecord.state,
      thesisId: thesisInstance.id,
      studentName: student.fullName,
      milestone: milestoneInstance.milestoneCode,
      uploadedAt: documentFile.uploadedAt,
      uploadedByName: uploader.fullName,
      sha256: documentFile.sha256,
      mimeType: documentFile.mimeType,
    })
    .from(documentRecord)
    .innerJoin(documentFile, eq(documentFile.documentRecordId, documentRecord.id))
    .innerJoin(milestoneInstance, eq(milestoneInstance.id, documentRecord.milestoneInstanceId))
    .innerJoin(thesisInstance, eq(thesisInstance.id, milestoneInstance.thesisInstanceId))
    .innerJoin(student, eq(student.id, thesisInstance.studentUserId))
    .innerJoin(uploader, eq(uploader.id, documentFile.uploadedByUserId))
    .leftJoin(templateRequiredItem, eq(templateRequiredItem.id, documentRecord.templateRequiredItemId))
    .where(and(inArray(documentRecord.state, ["scan_uploaded", "locked_as_submitted"]), eq(documentRecord.optional, false)))
    .orderBy(documentRecord.id, desc(documentFile.versionNo));
  return rows.sort((a, b) => a.uploadedAt.getTime() - b.uploadedAt.getTime());
}

export type WaitingScan = Awaited<ReturnType<typeof scanInbox>>[number];
