// `/panel/pr/[prId]` (P2) (R7c.2): the Panel Member's manuscript reader and gates (FR-REV-04, FR-REV-11, FR-REV-15,
// FR-WFL-04, FR-WFL-07, BR-05, BR-07, BR-08, BR-18, BR-20). Not a route yet: R7c.6 renames this file to `page.tsx`
// after gate UX-P-07c. R7c-b A: the shared review view with the Panel Member role. R7b-b A: the reads come from the
// shared workspace loader (the reads of the old `PrWorkspace`). The same server actions: Gate 1b, Gate 2 and the
// thread actions. No Return (issue #84).
import { AccessDenied } from "@/app/_components/access-denied";
import { PdfPane } from "@/app/_components/pdf-pane";
import { RevisionPanel } from "@/app/_components/revision-panel";
import { approveFinalAction, endorseCommit, postThreadAction, replyAction, resolveAction } from "@/app/_lib/pr-actions";
import { loadWorkspace } from "@/app/_lib/workspace-loader";
import { EmptyState } from "@/components/patterns/empty-state";
import { formatPhtDate } from "@/lib/date";
import { getRoleState } from "@/server/auth/session";
import type { DataContext } from "@/server/data/access";
import { getDb } from "@/server/data/db";
import { REVIEW_TEXT, ReviewView, type ReviewGate } from "@/app/_components/review-view";

const MILESTONE_NAME = { proposal: "Proposal", pre_final: "Pre-Final", final: "Final" } as const;
const ROLE_WORD = { student: "Student", adviser: "Adviser", panel_member: "Panel Member", coordinator: "Coordinator" } as const;
const DESIGNATION = { none: null, lead_panel_member: "Lead Panel Member", panel_chair: "Panel Chair" } as const;
const ALREADY = "You already endorsed this commit.";
/** FR-REV-15: before the Final Defense starts, the data layer refuses a Final Panel thread with this reason. */
const BEFORE_START = "The comment window opens at the scheduled start of the Final Defense.";

export default async function Page({ params, searchParams }: { params: Promise<{ prId: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { prId } = await params;
  const { commit, page } = await searchParams;
  const state = await getRoleState("panel_member");
  if (state.status !== "ok") return null; // The portal layout already blocks this case.
  const ctx: DataContext = { db: getDb(), actor: state.actor };
  const load = await loadWorkspace(ctx, prId, { commit: typeof commit === "string" ? commit : undefined, page: typeof page === "string" ? page : undefined });
  // BR-08: the old P2 text names what opens the manuscript (P2 states: P1 shows the reason).
  if (load.kind === "denied") return <AccessDenied reason="You cannot open this manuscript. Panel Members need the verified appointment form and their own verified NDA." />;
  if (load.kind === "missing") return <EmptyState title="This manuscript was not found." body="Go back to your dashboard and open it from there." />;
  const { ws, selected, viewPage } = load;
  const { milestone, commits, pr, locked, threads, identity } = ws;
  const status = milestone.status;
  const readyOrdinal = commits.find((c) => c.id === pr.readyCommitId)?.ordinal ?? commits.at(-1)?.ordinal ?? 1;

  let gate: ReviewGate = { kind: "none" };
  if (load.gate2.open) gate = { kind: "gate2", reason: load.gate2.reason };
  else if (load.gate1b.open && load.gate1b.reason === ALREADY) gate = { kind: "waiting", text: `You endorsed v${readyOrdinal}. The manuscript locks after the last endorsement.` };
  else if (load.gate1b.open) gate = { kind: "gate1b", reason: load.gate1b.reason, locks: load.gate1b.locks };
  else if (locked) gate = { kind: "waiting", text: `The committee endorsed v${readyOrdinal}. The manuscript is locked until the defense closes.` };

  return (
    <ReviewView
      role="panel_member"
      identity={{
        title: identity.title ?? "Thesis title not set",
        student: identity.studentName,
        degreeLevel: identity.degreeLevel,
        committee: identity.committee.map((m) => (DESIGNATION[m.designation] ? `${m.name} (${DESIGNATION[m.designation]})` : m.name)),
        milestone: MILESTONE_NAME[milestone.milestoneCode],
      }}
      status={status}
      milestoneCode={milestone.milestoneCode}
      returnReason={status === "DRAFT" ? milestone.returnReason : null}
      locked={locked}
      commits={commits.map((c) => ({ id: c.id, ordinal: c.ordinal, sha256: c.sha256, uploadedAt: c.uploadedAt, uploader: identity.studentName, changeNote: c.changeNote }))}
      selectedId={selected?.id ?? null}
      readyId={pr.readyCommitId}
      threads={threads.map((x) => {
        const own = x.thread.authorUserId === ctx.actor.userId;
        return {
          id: x.thread.id,
          commitOrdinal: x.commitOrdinal,
          author: ROLE_WORD[x.thread.authorRole],
          context: x.thread.context,
          state: x.thread.state,
          page: x.thread.page,
          body: x.thread.body,
          outdated: x.outdated,
          addressedBy: x.addressedByOrdinals,
          replies: x.replies.map((r) => ({ id: r.id, author: ROLE_WORD[r.authorRole], body: r.body })),
          own,
          canResolve: own,
        };
      })}
      gate={gate}
      viewer={
        selected ? (
          <PdfPane
            key={selected.id}
            commitId={selected.id}
            page={viewPage}
            role="panel_member"
            locked={locked && pr.lockedAt ? `Locked at Gate 1b on ${formatPhtDate(pr.lockedAt)}. Unlocks when the defense closes.` : undefined}
          />
        ) : null
      }
      banner={milestone.milestoneCode === "final" && load.postBlock === BEFORE_START ? REVIEW_TEXT.finalPanelBefore : undefined}
      postBlockedReason={load.postBlock ?? (selected ? undefined : "The Student has not uploaded a commit.")}
      revisions={load.itemsAttemptId ? <RevisionPanel ctx={ctx} attemptId={load.itemsAttemptId} commits={commits.map((c) => ({ id: c.id, ordinal: c.ordinal }))} /> : null}
      onGate1b={endorseCommit.bind(null, milestone.id)}
      onGate2={approveFinalAction.bind(null, milestone.id)}
      onPost={postThreadAction.bind(null, selected?.id ?? "")}
      onReply={replyAction}
      onResolve={resolveAction}
    />
  );
}
