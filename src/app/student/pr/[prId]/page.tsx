// `/student/pr/[prId]` (S2) (R7a.10): the Student's manuscript workspace (FR-REV-01 to 08, FR-REV-14, BR-05 to BR-07,
// BR-18). R7b-b A (R7b.7): the reads come from the shared workspace loader, as on A2. The degree level comes from
// `workspaceFor().identity` (D-4b). Same server actions.
import { signOut } from "@/app/(auth)/login/actions";
import { AccessDeniedPage, RECORD_REASON } from "@/components/patterns/access-denied";
import { CommitUploader } from "@/app/_components/commit-uploader";
import { PdfPane } from "@/app/_components/pdf-pane";
import { RevisionPanel } from "@/app/_components/revision-panel";
import { ReadyButton } from "@/app/_components/workspace-controls";
import { replyAction, resolveAction } from "@/app/_lib/pr-actions";
import { loadWorkspace } from "@/app/_lib/workspace-loader";
import { EmptyState } from "@/components/patterns/empty-state";
import { formatPhtDate } from "@/lib/date";
import { getRoleState, PORTAL } from "@/server/auth/session";
import type { DataContext } from "@/server/data/access";
import { getDb } from "@/server/data/db";
import { StudentWorkspaceView } from "./view";

const MILESTONE_NAME = { proposal: "Proposal", pre_final: "Pre-Final", final: "Final" } as const;
const ROLE_WORD = { student: "Student", adviser: "Adviser", panel_member: "Panel Member", coordinator: "Coordinator" } as const;

export default async function Page({ params, searchParams }: { params: Promise<{ prId: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { prId } = await params;
  const { commit, page } = await searchParams;
  const state = await getRoleState("student");
  if (state.status !== "ok") return null; // The portal layout already blocks this case.
  const ctx: DataContext = { db: getDb(), actor: state.actor };
  const load = await loadWorkspace(ctx, prId, { commit: typeof commit === "string" ? commit : undefined, page: typeof page === "string" ? page : undefined });
  if (load.kind === "denied") return <AccessDeniedPage homeHref={PORTAL.student} signOutAction={signOut} reason={RECORD_REASON.manuscript} />;
  if (load.kind === "missing") return <EmptyState title="This manuscript was not found." body="Go back to your dashboard and open it from there." />;
  const { ws, newest, selected, viewPage } = load;
  const { milestone, commits, pr, locked, threads, identity } = ws;
  const status = milestone.status;
  let readyBlock: string | undefined;
  if (!newest) readyBlock = "Upload a commit first.";
  else if (locked) readyBlock = "The manuscript is locked.";
  else if (!["DRAFT", "ADVISER_ENDORSED", "COMMITTEE_APPOINTED"].includes(status)) readyBlock = "You cannot mark a commit Ready now.";
  // Issue #134 (BR-18). Not in DRAFT: there the click also moves the milestone to READY, and a refused move can be tried again.
  else if (status !== "DRAFT" && pr.readyCommitId === newest.id) readyBlock = `v${newest.ordinal} is already marked Ready.`;
  const canUpload = !locked && status !== "READY";
  const open = threads.filter((x) => x.thread.state === "OPEN");

  return (
    <StudentWorkspaceView
      identity={{ title: identity.title ?? "Your thesis", degreeLevel: identity.degreeLevel, milestone: MILESTONE_NAME[milestone.milestoneCode] }}
      status={status}
      returnReason={status === "DRAFT" ? milestone.returnReason : null}
      locked={locked}
      commits={commits.map((c) => ({ id: c.id, ordinal: c.ordinal, sha256: c.sha256, uploadedAt: c.uploadedAt, uploader: "You", changeNote: c.changeNote }))}
      selectedId={selected?.id ?? null}
      readyId={pr.readyCommitId}
      threads={threads.map((x) => ({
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
        own: false,
        canResolve: false,
      }))}
      ready={<ReadyButton milestoneId={milestone.id} commitId={newest?.id ?? null} moveToReady={status === "DRAFT"} blockedReason={readyBlock} />}
      viewer={
        selected ? (
          <PdfPane
            key={selected.id}
            commitId={selected.id}
            page={viewPage}
            role="student"
            locked={locked && pr.lockedAt ? `Locked at Gate 1b on ${formatPhtDate(pr.lockedAt)}. Unlocks when the defense closes.` : undefined}
          />
        ) : null
      }
      upload={canUpload ? <CommitUploader milestoneId={milestone.id} openThreads={open.map((x) => ({ id: x.thread.id, label: `v${x.commitOrdinal}: ${x.thread.body.slice(0, 80)}` }))} /> : null}
      revisions={load.itemsAttemptId ? <RevisionPanel ctx={ctx} attemptId={load.itemsAttemptId} commits={commits.map((c) => ({ id: c.id, ordinal: c.ordinal }))} /> : null}
      onReply={replyAction}
      onResolve={resolveAction}
    />
  );
}
