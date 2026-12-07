// The markup of the Student manuscript workspace (S2, design/screens/S2.md, FR-REV-01 to 08, FR-REV-14, Task R7a.3).
// `page.tsx` loads the data and passes it here. The parts that call the server themselves come in as slots: `ready`
// (Mark Ready), `viewer` (the PDF pane with its signed link) and `upload` (the commit uploader). Reply and Resolve are
// server actions passed as props. /lab renders this view with mock slots and mock actions.
// This file composes patterns only and imports nothing from src/server except types (IMPLEMENTATION_PLAN.md §2).
// R7a-a A (UX-P-07a): each role has its own view. A2 and P2 share the review view (R7c-b A).
// Rules: the Student replies and never resolves (BR-05); no edit or delete on a commit (BR-19); locked after Gate 1b (BR-07).
import type { ReactNode } from "react";
import { CommitSelector, type CommitEntry } from "@/components/patterns/commit-selector";
import { EmptyState } from "@/components/patterns/empty-state";
import { IdentityLine } from "@/components/patterns/identity-line";
import { MergeBox, type MergeBoxProps } from "@/components/patterns/merge-box";
import { MilestoneStatusPill } from "@/components/patterns/status";
import { ThreadFeed, type FeedThread, type ThreadFeedProps } from "@/components/patterns/thread-feed";
import { Workspace } from "@/components/patterns/workspace";
import type { MilestoneStatus } from "@/server/domain/milestone";

export const S2_TEXT = {
  noVersion: { title: "No version yet.", body: "Upload your first version below. Your Adviser sees it after you mark it Ready." },
  firstDay: "Upload your first version as a PDF. Then mark it Ready for your Adviser.",
  locked: "Locked until the defense is closed.",
  waitAdviser: "Wait for the Adviser to endorse or return this commit.",
  noAction: "You cannot mark a commit Ready now.",
} as const;

/** The milestone states where the Student can mark a commit Ready (the same rule as the live page). */
const READY_OPEN: readonly MilestoneStatus[] = ["DRAFT", "ADVISER_ENDORSED", "COMMITTEE_APPOINTED"];

export type StudentWorkspaceViewProps = {
  identity: { title: string; degreeLevel: "masters" | "doctoral"; milestone: string };
  status: MilestoneStatus;
  /** The Adviser's or the Coordinator's Return reason, word for word, while the milestone is back in Draft. */
  returnReason: string | null;
  /** Locked since Gate 1b (BR-07). */
  locked: boolean;
  commits: CommitEntry[];
  selectedId: string | null;
  readyId: string | null;
  threads: FeedThread[];
  /** The Mark Ready control (with its own blocked reason). */
  ready: ReactNode;
  /** The PDF pane, or null when there is no commit. */
  viewer: ReactNode;
  /** The commit uploader, or null when the Student cannot upload now. */
  upload: ReactNode;
  /** The revision items of the latest held attempt (FR-REV-13, `RevisionPanel`), or nothing. Shown under the workspace. */
  revisions?: ReactNode;
  onReply: ThreadFeedProps["onReply"];
  onResolve: ThreadFeedProps["onResolve"];
};

function mergeBox(p: StudentWorkspaceViewProps): MergeBoxProps {
  const newest = p.commits.at(-1);
  if (p.locked) {
    return { state: "locked", sentence: `Your Evaluation Committee endorsed v${p.commits.find((c) => c.id === p.readyId)?.ordinal ?? newest?.ordinal ?? 1} for the defense.`, action: null, lockedReason: S2_TEXT.locked };
  }
  if (!newest) return { state: "first-day", sentence: S2_TEXT.firstDay, action: p.ready };
  if (p.status === "READY") {
    return { state: "ready", sentence: `Your Adviser reads v${newest.ordinal} next. You can upload again after the Adviser decides.`, action: null, lockedReason: S2_TEXT.waitAdviser };
  }
  if (p.status === "DRAFT" && p.returnReason) return { state: "returned", sentence: `Returned: ${p.returnReason}`, action: p.ready };
  if (READY_OPEN.includes(p.status)) {
    // Issue #134 (BR-08): before the appointment, the committee cannot open the manuscript yet.
    const sentence =
      p.status === "DRAFT"
        ? `Mark v${newest.ordinal} Ready when you want your Adviser to read it.`
        : p.status === "ADVISER_ENDORSED"
          ? `Mark v${newest.ordinal} Ready for your committee. Your committee reads it after the Coordinator appoints it.`
          : `Mark v${newest.ordinal} Ready when you want your committee to read it.`;
    return { state: "open", sentence, action: p.ready };
  }
  return { state: "open", sentence: "No step on the manuscript is open for you now.", action: null, lockedReason: S2_TEXT.noAction };
}

export function StudentWorkspaceView(p: StudentWorkspaceViewProps) {
  // BR-05: the Student never resolves, whatever the data says.
  const threads = p.threads.map((t) => ({ ...t, own: false, canResolve: false }));
  const workspace = (
    <Workspace
      header={
        <>
          <IdentityLine title={p.identity.title} degreeLevel={p.identity.degreeLevel} ownView />
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold text-foreground">{p.identity.milestone} manuscript</h1>
            <MilestoneStatusPill status={p.status} />
          </div>
        </>
      }
      box={<MergeBox {...mergeBox(p)} />}
      commits={p.commits.length > 0 ? <CommitSelector commits={p.commits} selectedId={p.selectedId} readyId={p.readyId} /> : null}
      viewer={p.commits.length === 0 ? <EmptyState title={S2_TEXT.noVersion.title} body={S2_TEXT.noVersion.body} /> : p.viewer}
      feed={<ThreadFeed threads={threads} viewerRole="student" onReply={p.onReply} onResolve={p.onResolve} />}
      threadCount={threads.filter((t) => t.state === "OPEN").length}
      upload={p.locked ? undefined : (p.upload ?? undefined)}
    />
  );
  if (!p.revisions) return workspace;
  return (
    <div className="flex flex-col gap-6">
      {workspace}
      {p.revisions}
    </div>
  );
}
