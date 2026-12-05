// `/coordinator/defense/[defenseId]` (C6) (R7d.15): sheets, signed scans, verdict, Minutes, close and Certification
// (FR-DEF-08 to FR-DEF-10, FR-WFL-06, BR-02, BR-11, BR-12, BR-15). The id is the defense attempt. The R7d loader. It
// is live since R7d.21 (gate 2 approved 5 Dec 2026).
// `defenseDetail` is the old page's call. `defensePage` gives the identity line (D-11, the same access check). The 6
// actions are the old page's, and `scanUrl` signs the sheet (D-18). A refused role makes no data call (issue #58).
import { notFound } from "next/navigation";
import { RevisionItemsForm } from "@/app/_components/revision-panel";
import { scanUrlAction } from "@/app/_lib/scan-actions";
import { formLabel } from "@/components/patterns/status/labels";
import { InputProblem } from "@/server/data/coordinator";
import { defensePage } from "@/server/data/defense";
import { defenseDetail } from "@/server/data/defense-view";
import { evaluationFormFor } from "@/server/domain/evaluation";
import { pageContext } from "../../_lib/action";
import { MILESTONE_LABEL } from "../../documents/inbox";
import { certifyAction, closeDefenseAction, confirmSheetScan, issueMinutesAction, requestSheetScan, verifySheetAction } from "./actions";
import { DefenseView } from "./view";

export default async function Page({ params, searchParams }: PageProps<"/coordinator/defense/[defenseId]">) {
  const ctx = await pageContext();
  if (!ctx) return null;
  const [{ defenseId }, sp] = await Promise.all([params, searchParams]);
  const d = await defenseDetail(ctx, defenseId).catch((e) => {
    if (e instanceof InputProblem) notFound();
    throw e;
  });
  const { identity } = await defensePage(ctx, defenseId);
  const closed = d.attemptStatus === "closed";
  const selected = Array.isArray(sp.sheet) ? sp.sheet[0] : sp.sheet;
  return (
    <DefenseView
      base={`/coordinator/defense/${d.attemptId}`}
      scheduleHref="/coordinator/schedule"
      identity={identity}
      milestone={MILESTONE_LABEL[d.milestone]}
      attemptId={d.attemptId}
      attemptNo={d.attemptNo}
      milestoneId={d.milestoneId}
      when={d.scheduledStartAt}
      room={d.roomOrLink}
      form={formLabel(evaluationFormFor(d.milestone))}
      verdict={d.verdict}
      sheets={d.sheets.map((s) => ({
        entryId: s.entryId,
        memberId: s.memberUserId,
        name: s.name,
        actionTaken: s.actionTaken,
        total: s.total,
        hasScan: s.hasScan,
        match: s.verified ? "matched" : s.sheetMatch,
        verifyBlocked: s.verifyBlockedReason,
        comments: s.comments,
        // A scan can go up for a saved sheet that is not verified, while its attempt is open.
        uploadBlocked: !s.entryId
          ? "The member has not saved the sheet yet."
          : s.verified
            ? "This sheet is verified. It cannot change."
            : closed
              ? "The defense of this sheet is closed."
              : null,
      }))}
      selected={selected ?? null}
      minutes={d.minutes}
      minutesBlocked={d.minutesBlockedReason}
      closed={closed}
      closeBlocked={d.closeBlockedReason}
      certify={d.showCertify ? { blocked: d.certifyBlockedReason } : null}
      revisions={d.verdict === "approved_with_revisions" ? <RevisionItemsForm attemptId={d.attemptId} /> : undefined}
      onVerifySheet={verifySheetAction}
      onMinutes={issueMinutesAction}
      onClose={closeDefenseAction}
      onCertify={certifyAction}
      onScanUrl={scanUrlAction}
      onRequestScan={requestSheetScan}
      onConfirmScan={confirmSheetScan}
    />
  );
}
