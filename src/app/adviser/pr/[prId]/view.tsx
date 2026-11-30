// The markup of the Adviser review screen (A2, design/screens/A2.md, FR-REV-04, FR-WFL-03, FR-WFL-04, FR-WFL-05,
// Task R7b.2). `page.tsx` loads the data through the shared workspace loader (R7b-b A) and passes it here, with the
// server actions (bound in the page). The PDF pane and the revision items come in as slots. /lab renders this view
// with mock slots and mock actions. This file composes patterns only and imports nothing from src/server except types.
// Rules: the Adviser resolves only own threads (BR-05); Return is an outline button, never disabled while the gate is
// open (F3, FR-WFL-05); locked after Gate 1b (BR-07); a blocked gate shows its reason (BR-18).
import type { ReactNode } from "react";
import { CommitSelector, type CommitEntry } from "@/components/patterns/commit-selector";
import { confirmCopy, GATE1B_LABEL } from "@/components/patterns/dialog/copy";
import { EmptyState } from "@/components/patterns/empty-state";
import { GateBox, type GateCheck } from "@/components/patterns/gate-box";
import { IdentityLine } from "@/components/patterns/identity-line";
import { MilestoneStatusPill } from "@/components/patterns/status";
import { ThreadFeed, type FeedThread } from "@/components/patterns/thread-feed";
import { Workspace } from "@/components/patterns/workspace";
import type { MilestoneCode, MilestoneStatus } from "@/server/domain/milestone";

type Result = Promise<{ ok?: true; error?: string }>;

export const A2_TEXT = {
  waitReady: "Waiting for the Student to mark a version Ready.",
  noVersion: { title: "No version yet.", body: "The Student has not uploaded a commit." },
  threads: "You have open threads. Resolve them first.",
  ipmo: "The IPMO check has not passed.",
  revisions: "Accept the Pre-Final revisions first.",
  later: "Checked after the item above passes.",
} as const;

/**
 * The gate of the screen. `none`: no gate is open (no Ready commit). `waiting`: a sentence in place of the checks
 * (already endorsed, locked). `gate1a` and `gate1b`: the data layer's first refusal (`reason`), or undefined.
 */
export type A2Gate =
  | { kind: "none" }
  | { kind: "waiting"; text: string }
  | { kind: "gate1a"; reason: string | undefined }
  | { kind: "gate1b"; reason: string | undefined; locks: boolean };

export type AdviserReviewViewProps = {
  identity: { title: string; student: string; degreeLevel: "masters" | "doctoral"; committee: string[]; milestone: string };
  status: MilestoneStatus;
  milestoneCode: MilestoneCode;
  /** The Return reason while the milestone is back in Draft. */
  returnReason: string | null;
  /** Locked since Gate 1b (BR-07). */
  locked: boolean;
  commits: CommitEntry[];
  selectedId: string | null;
  readyId: string | null;
  /** `own` and `canResolve` come from the page: the thread author is the viewer (BR-05). */
  threads: FeedThread[];
  gate: A2Gate;
  /** The PDF pane, or null when there is no commit. */
  viewer: ReactNode;
  /** Why a new thread cannot be posted now (SITEMAP §9), or undefined. */
  postBlockedReason: string | undefined;
  /** The revision items of the latest held attempt (FR-REV-13, `RevisionPanel`), or nothing. */
  revisions?: ReactNode;
  /** The lab keeps its own query on the commit and page links. */
  hrefFor?: (ordinal: number) => string;
  pageHref?: (page: number, ordinal: number) => string;
  onGate1a: () => Result;
  onGate1b: () => Result;
  onReturn: (reason: string) => Result;
  onPost: (body: string, page: number | null) => Result;
  onReply: (threadId: string, body: string) => Result;
  onResolve: (threadId: string) => Result;
};

/**
 * The gate rows of the A2 gate box. The data layer gives one reason for each gate, in its own order (threads first),
 * so a row after the failing one is not shown as passed (`later`). Milestone 2 Gate 1a adds IPMO PASSED; Milestone 3
 * Gate 1b adds "Pre-Final revisions accepted" (A2 regions 2 and 5).
 */
export function a2Checks(gate: A2Gate, code: MilestoneCode, readyOrdinal: number, ownOpen: number): GateCheck[] {
  if (gate.kind !== "gate1a" && gate.kind !== "gate1b") return [];
  const { reason } = gate;
  const threadsOk = reason !== A2_TEXT.threads && ownOpen === 0;
  const rows: GateCheck[] = [
    gate.kind === "gate1a"
      ? { id: "ready", label: `The Student marked v${readyOrdinal} Ready`, ok: true }
      : { id: "gate1a", label: `The Adviser endorsed v${readyOrdinal} (Gate 1a)`, ok: true },
    { id: "threads", label: "Your threads are resolved", ok: threadsOk, reason: threadsOk ? undefined : A2_TEXT.threads },
  ];
  const known = [A2_TEXT.threads, A2_TEXT.ipmo, A2_TEXT.revisions] as string[];
  const extra = gate.kind === "gate1a" && code === "pre_final" ? { id: "ipmo", label: "IPMO check passed", text: A2_TEXT.ipmo } : gate.kind === "gate1b" && code === "final" ? { id: "revisions", label: "Pre-Final revisions accepted", text: A2_TEXT.revisions } : null;
  if (extra) {
    const fails = reason === extra.text;
    const unknown = !fails && !threadsOk;
    rows.push({ id: extra.id, label: extra.label, ok: !fails && !unknown, reason: fails ? extra.text : unknown ? A2_TEXT.later : undefined });
  }
  if (reason && !known.includes(reason)) rows.push({ id: "other", label: reason, ok: false });
  return rows;
}

export function AdviserReviewView(p: AdviserReviewViewProps) {
  const readyOrdinal = p.commits.find((c) => c.id === p.readyId)?.ordinal ?? p.commits.at(-1)?.ordinal ?? 1;
  const ownOpen = p.threads.filter((t) => t.own && t.state === "OPEN").length;
  const selected = p.commits.find((c) => c.id === p.selectedId) ?? null;
  // BR-05: only the author resolves, whatever the data says.
  const threads = p.threads.map((t) => ({ ...t, canResolve: t.own && t.canResolve }));

  let box: ReactNode;
  if (p.gate.kind === "gate1a" || p.gate.kind === "gate1b") {
    const g = p.gate;
    box = (
      <GateBox
        checks={a2Checks(g, p.milestoneCode, readyOrdinal, ownOpen)}
        gateLabel={g.kind === "gate1a" ? "Endorse (Gate 1a)" : GATE1B_LABEL}
        confirm={g.kind === "gate1a" ? confirmCopy({ kind: "endorse1a", student: p.identity.student }) : confirmCopy({ kind: "endorse1b", locks: g.locks, student: p.identity.student })}
        onGate={g.kind === "gate1a" ? p.onGate1a : p.onGate1b}
        // FR-WFL-05: the Adviser returns a Ready commit (ERD §7.1: READY to RETURNED only).
        onReturn={g.kind === "gate1a" ? p.onReturn : undefined}
      />
    );
  } else {
    box = (
      <GateBox
        checks={[]}
        gateLabel={p.locked ? GATE1B_LABEL : "Endorse (Gate 1a)"}
        confirm={confirmCopy({ kind: "endorse1a", student: p.identity.student })}
        onGate={p.onGate1a}
        waiting={p.gate.kind === "waiting" ? p.gate.text : A2_TEXT.waitReady}
      />
    );
  }

  const workspace = (
    <Workspace
      header={
        <>
          <IdentityLine title={p.identity.title} degreeLevel={p.identity.degreeLevel} student={p.identity.student} committee={p.identity.committee} />
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold text-foreground">{p.identity.milestone} manuscript</h1>
            <MilestoneStatusPill status={p.status} milestone={p.milestoneCode} />
          </div>
          {p.status === "DRAFT" && p.returnReason ? <p className="max-w-[72ch] text-sm text-muted-foreground">Returned: {p.returnReason}</p> : null}
        </>
      }
      box={box}
      commits={p.commits.length > 0 ? <CommitSelector commits={p.commits} selectedId={p.selectedId} readyId={p.readyId} hrefFor={p.hrefFor} /> : null}
      viewer={p.commits.length === 0 ? <EmptyState title={A2_TEXT.noVersion.title} body={A2_TEXT.noVersion.body} /> : p.viewer}
      feed={
        <ThreadFeed
          threads={threads}
          viewerRole="adviser"
          onReply={p.onReply}
          onResolve={p.onResolve}
          onPost={p.onPost}
          postOrdinal={selected?.ordinal}
          postBlockedReason={p.postBlockedReason}
          pageHref={p.pageHref}
        />
      }
      threadCount={threads.filter((t) => t.state === "OPEN").length}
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
