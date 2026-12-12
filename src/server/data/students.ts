// Student accounts with their Thesis Instance and Milestone 1 (FR-ACC-04, FR-ACC-07, C2). Server only.
import "server-only";
import { randomBytes } from "node:crypto";
import { and, asc, eq, isNotNull } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { notBlocked } from "./privacy-filter";
import { AccessDeniedError, requireActive, type DataContext } from "./access";
import { afterAccountCreated, DuplicateEmailError, removeStrayAuthUser, type AfterCreate, type CreateAuthUser } from "./accounts";
import { recordAudit } from "./audit";
import { InputProblem, requireCoordinator } from "./coordinator";
import {
  appUser,
  submissionPr,
  milestoneInstance,
  thesisInstance,
  type DegreeLevelValue,
  type MilestoneStatusValue,
  type Writing1CourseValue,
} from "./schema";
import { latestVersionId } from "./templates";
import { residency, type Residency } from "@/server/domain/residency";
import { pstDate } from "@/server/notify/time";

export type NewStudent = {
  fullName: string;
  email: string;
  degreeLevel: DegreeLevelValue;
  programStartTerm: string;
  comprehensiveExamDate: string | null;
  writing1Course: Writing1CourseValue;
  adviserUserId: string;
  /** FR-ACC-04, D-24: the working thesis title. The Student can edit it while the manuscript is unlocked (FR-ACC-09). */
  title: string;
};

export type CreatedStudent = { userId: string; thesisId: string; milestoneId: string };

const TITLE_MAX = 300;
const TITLE_PROBLEM = `Write a thesis title of 1 to ${TITLE_MAX} characters.`;
const titleOk = (title: string) => title.trim().length > 0 && title.trim().length <= TITLE_MAX;

function inputProblem(input: NewStudent): string | null {
  if (!input.fullName.trim()) return "Enter the Student's name.";
  if (!titleOk(input.title)) return TITLE_PROBLEM;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(input.email.trim())) return "Enter a valid email address.";
  if (!input.programStartTerm.trim()) return "Enter the program start term.";
  if (input.comprehensiveExamDate !== null && !/^\d{4}-\d{2}-\d{2}$/.test(input.comprehensiveExamDate)) {
    return "Enter the comprehensive exam date as YYYY-MM-DD.";
  }
  return null;
}

// FR-ACC-04: one action makes the account, the Thesis Instance and Milestone 1.
export async function createStudent(
  ctx: DataContext,
  input: NewStudent,
  createAuthUser: CreateAuthUser,
  password: string = randomBytes(24).toString("base64url"),
  after: AfterCreate = {},
): Promise<CreatedStudent> {
  requireCoordinator(ctx, "makes accounts");
  const problem = inputProblem(input);
  if (problem) throw new InputProblem(problem);
  const email = input.email.trim().toLowerCase();

  // Check first, so a refusal leaves no Neon Auth user without an account.
  const [adviser] = await ctx.db.select().from(appUser).where(eq(appUser.id, input.adviserUserId));
  if (!adviser || adviser.role !== "adviser") throw new InputProblem("Pick an Adviser account (FR-ACC-07).");
  if (adviser.notInUseAt || adviser.anonymizedAt) throw new InputProblem("This Adviser account is blocked. Pick another Adviser.");
  if (!adviser.isActive) throw new InputProblem("This Adviser account is deactivated. Pick an active Adviser.");
  const [taken] = await ctx.db.select({ id: appUser.id }).from(appUser).where(eq(appUser.email, email));
  if (taken) throw new DuplicateEmailError();

  await removeStrayAuthUser(ctx, email);
  const { authUserId } = await createAuthUser({ name: input.fullName.trim(), email, password });
  const versionId = await latestVersionId(ctx.db, "proposal");
  const created = await ctx.db.transaction(async (tx) => {
    const [user] = await tx
      .insert(appUser)
      .values({ fullName: input.fullName.trim(), email, role: "student", authUserId })
      .returning();
    const [thesis] = await tx
      .insert(thesisInstance)
      .values({
        studentUserId: user!.id,
        adviserUserId: adviser.id,
        degreeLevel: input.degreeLevel,
        programStartTerm: input.programStartTerm.trim(),
        comprehensiveExamDate: input.comprehensiveExamDate,
        writing1Course: input.writing1Course,
        title: input.title.trim(),
        createdByUserId: ctx.actor.userId,
      })
      .returning();
    const [milestone] = await tx
      .insert(milestoneInstance)
      .values({ thesisInstanceId: thesis!.id, templateVersionId: versionId, milestoneCode: "proposal" })
      .returning();
    await recordAudit(
      { db: tx, actor: ctx.actor },
      {
        action: "student.create",
        targetTable: "thesis_instance",
        targetId: thesis!.id,
        detail: { studentUserId: user!.id, adviserUserId: adviser.id, degreeLevel: input.degreeLevel },
      },
    );
    return { userId: user!.id, thesisId: thesis!.id, milestoneId: milestone!.id };
  });
  await afterAccountCreated(ctx, created.userId, email, after);
  return created;
}

/**
 * FR-ACC-09, BR-07, D-24: the Student edits the working title of their own thesis. The Coordinator corrects the
 * title of one thesis, `thesisId`, on C2 (issue #83, owner decision (a), 4 Dec 2026).
 * The title follows the manuscript lock for both: it locks at each Gate 1b and opens when that defense closes (`titleLocked`).
 */
export async function updateThesisTitle(ctx: DataContext, input: { title: string; thesisId?: string }): Promise<void> {
  requireActive(ctx.actor);
  const { role, userId } = ctx.actor;
  if (role !== "student" && role !== "coordinator") throw new AccessDeniedError("only the Student and the Coordinator edit the thesis title");
  if (role === "coordinator" && !input.thesisId) throw new InputProblem("Choose a Student.");
  if (!titleOk(input.title)) throw new InputProblem(TITLE_PROBLEM);
  const title = input.title.trim();
  await ctx.db.transaction(async (tx) => {
    // A Student reaches their own thesis only, whatever `thesisId` says (NFR-01).
    const own = role === "student" ? eq(thesisInstance.studentUserId, userId) : eq(thesisInstance.id, input.thesisId!);
    const [thesis] = await tx.select().from(thesisInstance).where(own);
    if (!thesis) throw new AccessDeniedError("there is no thesis to edit");
    if (await titleLocked(tx, thesis.id)) throw new InputProblem(TITLE_LOCKED);
    await tx.update(thesisInstance).set({ title }).where(eq(thesisInstance.id, thesis.id));
    await recordAudit(
      { db: tx, actor: ctx.actor },
      { action: "thesis.title", targetTable: "thesis_instance", targetId: thesis.id, detail: { from: thesis.title, to: title } },
    );
  });
}

export const TITLE_LOCKED = "The title is locked while the manuscript is locked. It opens when the defense closes.";

/**
 * D-24 "locks with the manuscript", title lock option A (UX-P-07a): true while the manuscript of any milestone of the
 * thesis is locked (`submission_pr.locked_at`, BR-07). Gate 1b sets the lock, the defense close or a Return clears it.
 */
export async function titleLocked(db: DataContext["db"], thesisId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: submissionPr.id })
    .from(submissionPr)
    .innerJoin(milestoneInstance, eq(milestoneInstance.id, submissionPr.milestoneInstanceId))
    .where(and(eq(milestoneInstance.thesisInstanceId, thesisId), isNotNull(submissionPr.lockedAt)))
    .limit(1);
  return row !== undefined;
}

export type StudentRow = {
  thesisId: string;
  studentName: string;
  email: string;
  isActive: boolean;
  adviserName: string;
  title: string | null;
  /** True while the manuscript is locked, so the title is too (`titleLocked`). */
  titleLocked: boolean;
  degreeLevel: DegreeLevelValue;
  programStartTerm: string;
  writing1Course: Writing1CourseValue;
  milestones: { id: string; code: string; status: MilestoneStatusValue; targetDate: string | null }[];
  /** D-15 A: the residency end date and warning (FR-WFL-12). Information only (BR-17). Null for a bad start term. */
  residency: Residency | null;
};

// The Student list on C2. The Coordinator reads all rows (ERD §8).
export async function listStudents(ctx: DataContext, now: Date = new Date()): Promise<StudentRow[]> {
  requireCoordinator(ctx, "reads the Student list");
  const student = alias(appUser, "student");
  const adviser = alias(appUser, "adviser");
  // Issue #97: two reads that run together. The second one holds the milestones and their manuscript locks.
  const [rows, milestones] = await Promise.all([
    ctx.db
      .select({
        thesisId: thesisInstance.id,
        studentName: student.fullName,
        email: student.email,
        isActive: student.isActive,
        adviserName: adviser.fullName,
        title: thesisInstance.title,
        degreeLevel: thesisInstance.degreeLevel,
        programStartTerm: thesisInstance.programStartTerm,
        writing1Course: thesisInstance.writing1Course,
      })
      .from(thesisInstance)
      .innerJoin(student, eq(student.id, thesisInstance.studentUserId))
      .innerJoin(adviser, eq(adviser.id, thesisInstance.adviserUserId))
      .where(notBlocked(student))
      .orderBy(asc(student.fullName)),
    ctx.db
      .select({
        id: milestoneInstance.id,
        thesisId: milestoneInstance.thesisInstanceId,
        code: milestoneInstance.milestoneCode,
        status: milestoneInstance.status,
        targetDate: milestoneInstance.targetDate,
        lockedAt: submissionPr.lockedAt,
      })
      .from(milestoneInstance)
      .leftJoin(submissionPr, eq(submissionPr.milestoneInstanceId, milestoneInstance.id))
      .orderBy(asc(milestoneInstance.openedAt)),
  ]);
  const locked = new Set(milestones.filter((m) => m.lockedAt !== null).map((m) => m.thesisId));
  const today = pstDate(now);
  return rows.map((r) => ({
    ...r,
    titleLocked: locked.has(r.thesisId),
    residency: residency(r.degreeLevel, r.programStartTerm, today),
    milestones: milestones
      .filter((m) => m.thesisId === r.thesisId)
      .map((m) => ({ id: m.id, code: m.code, status: m.status, targetDate: m.targetDate })),
  }));
}
