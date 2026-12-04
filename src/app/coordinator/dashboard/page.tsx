// `/coordinator/dashboard` (C1) (R7d.7): the Coordinator overview (FR-TRK-04, FR-TRK-05, FR-TRK-06, BR-17, NFR-04).
// The R7d loader, live since R7d.11 (gate 1 approved 4 Dec 2026).
// The data call is the old page's (`coordinatorOverview`). No server action. A refused role makes no data call
// (`pageContext`, issue #58); the portal layout shows Access Denied, and the data layer checks the role again (NFR-01).
import { coordinatorOverview } from "@/server/data/overview";
import { listActiveUsers } from "@/server/data/users";
import { pageContext } from "../_lib/action";
import { c1Filters } from "./filters";
import { CoordinatorDashboardView } from "./view";

export default async function Page({ searchParams }: PageProps<"/coordinator/dashboard">) {
  const ctx = await pageContext();
  if (!ctx) return null;
  // Faculty decide the empty queue: the first day names "Add faculty"; later, nothing (R7d.11 live check).
  const [o, sp, advisers, panel] = await Promise.all([coordinatorOverview(ctx), searchParams, listActiveUsers(ctx, "adviser"), listActiveUsers(ctx, "panel_member")]);
  return (
    <CoordinatorDashboardView
      base="/coordinator/dashboard"
      hasFaculty={advisers.length + panel.length > 0}
      {...c1Filters(sp)}
      queue={o.queue.map((i) => ({
        kind: i.kind,
        thesisId: i.thesisId,
        milestoneId: i.milestoneId,
        student: i.studentName,
        milestone: i.milestone,
        count: i.count,
        form: i.form,
        attemptId: i.attemptId,
        daysWaiting: i.daysWaiting,
      }))}
      students={o.students.map((st) => ({
        thesisId: st.thesisId,
        student: st.studentName,
        adviser: st.adviserName,
        milestone: st.milestone,
        title: st.title,
        status: st.status,
        targetDate: st.targetDate,
        pacingFlag: st.pacingFlag,
        residency: st.residency,
      }))}
    />
  );
}
