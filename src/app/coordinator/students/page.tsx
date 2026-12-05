// `/coordinator/students` (C2) (R7d.8): the Student accounts (FR-ACC-04, FR-ACC-07, BR-17, D-15 A).
// The R7d loader, live since R7d.11 (gate 1 approved 4 Dec 2026).
// The data calls are the old page's (`listStudents` with D-15 `residency`, `listActiveUsers`). The action is the old
// `createStudentAction`. A refused role makes no data call (`pageContext`, issue #58); the data layer checks again (NFR-01).
import { accountRights } from "@/server/data/accounts";
import { listStudents } from "@/server/data/students";
import { listActiveUsers } from "@/server/data/users";
import type { MilestoneCode } from "@/server/domain/milestone";
import { pageContext } from "../_lib/action";
import { studentFilter } from "../_lib/student-filters";
import { correctTitleAction, createStudentAction } from "./actions";
import { StudentsView } from "./view";

export default async function Page({ searchParams }: PageProps<"/coordinator/students">) {
  const ctx = await pageContext();
  if (!ctx) return null;
  const [students, advisers, rights, sp] = await Promise.all([listStudents(ctx), listActiveUsers(ctx, "adviser"), accountRights(ctx), searchParams]);
  return (
    <StudentsView
      base="/coordinator/students"
      filter={studentFilter(sp)}
      advisers={advisers.map((a) => ({ id: a.id, fullName: a.fullName }))}
      onCreate={createStudentAction}
      onTitle={correctTitleAction}
      blockedReason={rights.canManage ? undefined : rights.reason}
      students={students.map((s) => {
        const current = s.milestones.at(-1);
        return {
          thesisId: s.thesisId,
          student: s.studentName,
          email: s.email,
          isActive: s.isActive,
          degreeLevel: s.degreeLevel,
          adviser: s.adviserName,
          title: s.title,
          titleLocked: s.titleLocked,
          milestone: current ? { id: current.id, code: current.code as MilestoneCode, status: current.status } : null,
          residency: s.residency,
        };
      })}
    />
  );
}
