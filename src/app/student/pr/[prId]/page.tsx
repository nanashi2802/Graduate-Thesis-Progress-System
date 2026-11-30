// `/student/pr/[prId]` (S2) (R7a.10): the Student's manuscript workspace (FR-REV-01 to 08, FR-REV-14, BR-05 to BR-07,
// BR-18). R7a-a A: A2 and P2 keep `PrWorkspace`.
// The data calls are the Student path of `PrWorkspace`: `workspaceFor`, `listAttempts` (for the revision panel), and
// `studentTracker` (existing, own checks) for the degree level (data gap D-4 option: no new field). Same server actions.
import { AccessDenied } from "@/app/_components/access-denied";
import { CommitUploader } from "@/app/_components/commit-uploader";
import { PdfPane } from "@/app/_components/pdf-pane";
import { RevisionPanel } from "@/app/_components/revision-panel";
import { listAttempts } from "@/server/data/defense";
import { ReadyButton } from "@/app/_components/workspace-controls";
import { replyAction, resolveAction } from "@/app/_lib/pr-actions";
import { EmptyState } from "@/components/patterns/empty-state";
import { formatPhtDate } from "@/lib/date";
import { getRoleState } from "@/server/auth/session";
import { AccessDeniedError, type DataContext } from "@/server/data/access";
import { InputProblem } from "@/server/data/coordinator";
import { getDb } from "@/server/data/db";
import { workspaceFor } from "@/server/data/manuscript";
import { studentTracker } from "@/server/data/tracker";
import { StudentWorkspaceView } from "./view";

const MILESTONE_NAME = { proposal: "Proposal", pre_final: "Pre-Final", final: "Final" } as const;
const ROLE_WORD = { student: "Student", adviser: "Adviser", panel_member: "Panel Member", coordinator: "Coordinator" } as const;

export default async function Page({ params, searchParams }: { params: Promise<{ prId: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { prId } = await params;
  const { commit, page } = await searchParams;
  const state = await getRoleState("student");
  if (state.status !== "ok") return null; // The portal layout already blocks this case.
  const ctx: DataContext = { db: getDb(), actor: state.actor };
  let ws: Awaited<ReturnType<typeof workspaceFor>>;
  try {
    ws = await workspaceFor(ctx, prId);
  } catch (e) {
    if (e instanceof AccessDeniedError) return <AccessDenied reason="You cannot open this manuscript. It belongs to another thesis." />;
    if (e instanceof InputProblem) return <EmptyState title="This manuscript was not found." body="Go back to your dashboard and open it from there." />;
    throw e;
  }
  const { milestone, commits, pr, locked, threads, identity } = ws;
  const t = await studentTracker(ctx);
  const newest = commits.at(-1) ?? null;
  const selected = commits.find((c) => String(c.ordinal) === commit) ?? newest;
  // FR-REV-04, D-26: `?page=` comes from the page link of a thread. The viewer clamps it to the last page.
  const viewPage = typeof page === "string" && /^\d{1,4}$/.test(page) ? Number(page) : undefined;
  const status = milestone.status;
  let readyBlock: string | undefined;
  if (!newest) readyBlock = "Upload a commit first.";
  else if (locked) readyBlock = "The manuscript is locked.";
  else if (!["DRAFT", "ADVISER_ENDORSED", "COMMITTEE_APPOINTED"].includes(status)) readyBlock = "You cannot mark a commit Ready now.";
  const canUpload = !locked && status !== "READY";
  const open = threads.filter((x) => x.thread.state === "OPEN");
  // FR-REV-13: the revision items of the latest held attempt, at Proposal and Pre-Final (the same rule as `PrWorkspace`).
  const attempts = milestone.milestoneCode === "final" ? [] : await listAttempts(ctx, milestone.id);
  const itemsAttempt = [...attempts].reverse().find((a) => a.attempt.status === "held" || a.attempt.status === "closed");

  return (
    <StudentWorkspaceView
      identity={{ title: identity.title ?? "Your thesis", degreeLevel: t?.identity.degreeLevel ?? "masters", milestone: MILESTONE_NAME[milestone.milestoneCode] }}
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
      revisions={itemsAttempt ? <RevisionPanel ctx={ctx} attemptId={itemsAttempt.attempt.id} commits={commits.map((c) => ({ id: c.id, ordinal: c.ordinal }))} /> : null}
      onReply={replyAction}
      onResolve={resolveAction}
    />
  );
}
