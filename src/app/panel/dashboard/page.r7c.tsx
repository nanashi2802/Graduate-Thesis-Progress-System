// `/panel/dashboard` (P1) (R7c.1): the Panel Member's action queue and assignments (FR-TRK-03, FR-REV-09, NFR-04,
// BR-08, BR-18, BR-21). Not a route yet: R7c.6 renames this file to `page.tsx` after gate UX-P-07c.
// The data call is the old page's (`panelDashboard`), with the D-10 field (the defense after the close). No server
// action. The portal layout checks the role.
import { getRoleState } from "@/server/auth/session";
import { getDb } from "@/server/data/db";
import { panelDashboard } from "@/server/data/queues";
import { PanelDashboardView } from "./view";

/** BR-21: the data layer's reason when the manuscript access has ended (`memberAccess`, code access_ended). */
const ENDED = "Access to the manuscript has ended.";

export default async function Page() {
  const state = await getRoleState("panel_member");
  if (state.status !== "ok") return null; // The portal layout already blocks this case.
  const { assignments } = await panelDashboard({ db: getDb(), actor: state.actor });

  return (
    <PanelDashboardView
      assignments={assignments.map((a) => ({
        milestoneId: a.milestoneId,
        student: a.studentName,
        milestone: a.milestone,
        status: a.status,
        designation: a.designation,
        isSubstitute: a.isSubstitute,
        prId: a.prId,
        attemptId: a.attemptId,
        access: a.access.open ? { open: true } : { open: false, ended: a.access.reason === ENDED, reason: a.access.reason },
        actionRequired: a.actionRequired,
        defense: a.defense,
      }))}
    />
  );
}
