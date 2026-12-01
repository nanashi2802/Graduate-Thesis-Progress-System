// `/panel/availability` (P3) (R7c.3): the Panel Member's defense availability (FR-SCH-07). Not a route yet: R7c.6
// renames this file to `page.tsx` after gate UX-P-07c. R7c-b A: the shared availability view with the Panel Member
// role. The data call is the Panel path of `AvailabilityPage`: `listSlots` (own slots). The same 2 server actions.
import { AvailabilityView } from "@/app/_components/availability";
import { publishDefense, withdrawSlotAction } from "@/app/_lib/schedule-actions";
import { getRoleState } from "@/server/auth/session";
import { listSlots } from "@/server/data/consultations";
import { getDb } from "@/server/data/db";

export default async function Page() {
  const state = await getRoleState("panel_member");
  if (state.status !== "ok") return null; // The portal layout already blocks this case.
  const slots = (await listSlots({ db: getDb(), actor: state.actor })).filter((s) => s.slotType === "defense");

  return (
    <AvailabilityView
      role="panel_member"
      slots={slots.map((s) => ({ id: s.id, kind: s.slotType, startsAt: s.startsAt, endsAt: s.endsAt, mode: s.mode, meetingLink: s.meetingLink, status: s.status, student: s.studentName }))}
      onWithdraw={withdrawSlotAction}
      onPublish={{ defense: publishDefense }}
    />
  );
}
