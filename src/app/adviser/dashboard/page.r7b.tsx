// `/adviser/dashboard` (A1) (R7b.1): the action queue and the advisees (FR-TRK-02, FR-TRK-06, FR-REV-09, FR-WFL-11,
// NFR-04, BR-17, BR-18). Not a route yet: R7b.7 renames this file to `page.tsx` after gate UX-P-07b.
// The data calls are the old page's (`adviserDashboard`), with the D-7 fields, plus `listBookings` (existing, the
// Adviser's own bookings) for the next consultation of each advisee. The same server action. The layout checks the role.
import { ScanUploader } from "@/app/student/documents/scan-uploader";
import { getRoleState } from "@/server/auth/session";
import { listBookings } from "@/server/data/consultations";
import { getDb } from "@/server/data/db";
import { adviserDashboard } from "@/server/data/queues";
import { approveDataGatheringAction } from "./actions";
import { AdviserDashboardView } from "./view";

export default async function Page() {
  const state = await getRoleState("adviser");
  if (state.status !== "ok") return null; // The portal layout already blocks this case.
  const ctx = { db: getDb(), actor: state.actor };
  const now = new Date();
  const [d, bookings] = await Promise.all([adviserDashboard(ctx, now), listBookings(ctx)]);
  // D-7: the next confirmed consultation of each advisee (no new data).
  const next = new Map<string, Date>();
  for (const b of bookings) {
    if (b.booking.status !== "confirmed" || b.slot.startsAt <= now) continue;
    const at = next.get(b.booking.thesisInstanceId);
    if (!at || b.slot.startsAt < at) next.set(b.booking.thesisInstanceId, b.slot.startsAt);
  }

  return (
    <AdviserDashboardView
      queue={d.queue.map((q, i) => ({
        id: `${q.kind}-${q.milestoneId ?? q.thesisId}-${i}`,
        kind: q.kind,
        student: q.studentName,
        milestone: q.milestone,
        daysWaiting: q.daysWaiting,
        prId: q.prId,
        milestoneId: q.milestoneId,
        upload: q.kind === "tdw03" && q.milestoneId && q.requiredItemId ? <ScanUploader milestoneId={q.milestoneId} requiredItemId={q.requiredItemId} label="the signed TDW 03" /> : undefined,
      }))}
      advisees={d.advisees.map((a) => ({
        thesisId: a.thesisId,
        student: a.studentName,
        milestone: a.milestone,
        status: a.status,
        prId: a.prId,
        attemptId: a.attemptId,
        pacingFlag: a.pacingFlag,
        openComments: a.openComments,
        defenseDate: a.defenseDate,
        nextConsultation: next.get(a.thesisId) ?? null,
      }))}
      adviseeLimitFlag={d.adviseeLimitFlag}
      onApprove={approveDataGatheringAction}
    />
  );
}
