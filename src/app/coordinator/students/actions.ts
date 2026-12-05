"use server";
// C2 actions (FR-ACC-04, FR-ACC-07, FR-ACC-09). The data layer checks the role (NFR-01).
import { revalidatePath } from "next/cache";
import { accountMailPort, requireAccountRights } from "@/server/data/accounts";
import { neonCreateAuthUser, neonSendSetLink } from "@/server/auth/admin";
import { createStudent, updateThesisTitle } from "@/server/data/students";
import type { DegreeLevelValue, Writing1CourseValue } from "@/server/data/schema";
import { optionalText, runAction, text, type FormState } from "../_lib/action";
import { LINK_FAILED, requireLiveDomain, watchSetLink } from "../_lib/email-checks";

export async function createStudentAction(_prev: FormState, form: FormData): Promise<FormState> {
  const result = await runAction(async (ctx) => {
    await requireAccountRights(ctx); // Issue 7: the reason comes before any Neon Auth call (BR-18).
    await requireLiveDomain(text(form, "email"));
    const link = watchSetLink(neonSendSetLink);
    await createStudent(
      ctx,
      {
        fullName: text(form, "fullName"),
        email: text(form, "email"),
        degreeLevel: text(form, "degreeLevel") as DegreeLevelValue,
        programStartTerm: text(form, "programStartTerm"),
        comprehensiveExamDate: optionalText(form, "comprehensiveExamDate"),
        writing1Course: text(form, "writing1Course") as Writing1CourseValue,
        adviserUserId: text(form, "adviserUserId"),
        title: text(form, "title"),
      },
      neonCreateAuthUser,
      undefined,
      { sendSetLink: link.send, sendMail: accountMailPort() },
    );
    return link.failed() ? LINK_FAILED : "Account made. The Student gets the sign-in email.";
  });
  if (result.ok) revalidatePath("/coordinator/students");
  return result;
}

// Issue #83, decision (a): the Coordinator corrects a title. The data layer checks the role and the lock.
export async function correctTitleAction(_prev: FormState, form: FormData): Promise<FormState> {
  const result = await runAction(async (ctx) => {
    await updateThesisTitle(ctx, { thesisId: text(form, "thesisId"), title: text(form, "title") });
    return "Title saved.";
  });
  if (result.ok) revalidatePath("/coordinator/students");
  return result;
}
