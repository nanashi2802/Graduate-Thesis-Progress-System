// `/adviser/pr/[prId]` (A2) (R7b.2): the Adviser's review and gates (FR-REV-01 to 08, FR-WFL-03, FR-WFL-04,
// FR-WFL-05, BR-05 to BR-07, BR-18).
// R7c-b A: the shared review view with the Adviser role. R7b-b A: the reads come from the shared workspace loader
// (the reads of the old shared workspace, deleted at R7c.6). D-4b: the degree level and the committee come from
// `workspaceFor().identity`. The same server actions, bound to the milestone or the commit here.
import { signOut } from "@/app/(auth)/login/actions";
import { AccessDeniedPage, RECORD_REASON } from "@/components/patterns/access-denied";
import { PdfPane } from "@/app/_components/pdf-pane";
import { RevisionPanel } from "@/app/_components/revision-panel";
import { endorseCommit, endorseGate1a, postThreadAction, replyAction, resolveAction, returnToStudent } from "@/app/_lib/pr-actions";
import { loadWorkspace } from "@/app/_lib/workspace-loader";
import { EmptyState } from "@/components/patterns/empty-state";
import { formatPhtDate } from "@/lib/date";
import { getRoleState, PORTAL } from "@/server/auth/session";
import type { DataContext } from "@/server/data/access";
import { getDb } from "@/server/data/db";
import { ReviewView, type ReviewGate } from "@/app/_components/review-view";

const MILESTONE_NAME = { proposal: "Proposal", pre_final: "Pre-Final", final: "Final" } as const;
const ROLE_WORD = { student: "Student", adviser: "Adviser", panel_member: "Panel Member", coordinator: "Coordinator" } as const;
const DESIGNATION = { none: null, lead_panel_member: "Lead Panel Member", panel_chair: "Panel Chair" } as const;
const ALREADY = "You already endorsed this commit.";

export default async function Page({ params, searchParams }: { params: Promise<{ prId: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { prId } = await params;
  const { commit, page } = await searchParams;
  const state = await getRoleState("adviser");
  if (state.status !== "ok") return null; // The portal layout already blocks this case.
  const ctx: DataContext = { db: getDb(), actor: state.actor };
  const load = await loadWorkspace(ctx, prId, { commit: typeof commit === "string" ? commit : undefined, page: typeof page === "string" ? page : undefined });
  if (load.kind === "denied") return <AccessDeniedPage homeHref={PORTAL.adviser} signOutAction={signOut} reason={RECORD_REASON.manuscript} />;
  if (load.kind === "missing") return <EmptyState title="This manuscript was not found." body="Go back to your dashboard and open it from there." />;
  const { ws, selected, viewPage } = load;
  const { milestone, commits, pr, locked, threads, identity } = ws;
  const status = milestone.status;
  const readyOrdinal = commits.find((c) => c.id === pr.readyCommitId)?.ordinal ?? commits.at(-1)?.ordinal ?? 1;

  let gate: ReviewGate = { kind: "none" };
  if (load.gate1a.open) gate = { kind: "gate1a", reason: load.gate1a.reason };
  else if (load.gate1b.open && load.gate1b.reason === ALREADY) gate = { kind: "waiting", text: `You endorsed v${readyOrdinal}. The manuscript locks after the last endorsement.` };
  else if (load.gate1b.open) gate = { kind: "gate1b", reason: load.gate1b.reason, locks: load.gate1b.locks };
  else if (locked) gate = { kind: "waiting", text: `Your Evaluation Committee endorsed v${readyOrdinal}. The manuscript is locked until the defense closes.` };
  else if (status !== "DRAFT" && status !== "RETURNED" && commits.length > 0) gate = { kind: "waiting", text: "No gate is open for you now." };

  return (
    <ReviewView
      role="adviser"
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
            role="adviser"
            locked={locked && pr.lockedAt ? `Locked at Gate 1b on ${formatPhtDate(pr.lockedAt)}. Unlocks when the defense closes.` : undefined}
          />
        ) : null
      }
      postBlockedReason={load.postBlock ?? (selected ? undefined : "Upload a commit first.")}
      revisions={load.itemsAttemptId ? <RevisionPanel ctx={ctx} attemptId={load.itemsAttemptId} commits={commits.map((c) => ({ id: c.id, ordinal: c.ordinal }))} /> : null}
      onGate1a={endorseGate1a.bind(null, milestone.id)}
      onGate1b={endorseCommit.bind(null, milestone.id)}
      onReturn={returnToStudent.bind(null, milestone.id)}
      onPost={postThreadAction.bind(null, selected?.id ?? "")}
      onReply={replyAction}
      onResolve={resolveAction}
    />
  );
}
