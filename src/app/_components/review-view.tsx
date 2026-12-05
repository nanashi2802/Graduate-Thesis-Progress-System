// The markup of the reviewer screens: the Adviser review (A2, design/screens/A2.md, Task R7b.2) and the Panel Member
// reader (P2, design/screens/P2.md, Task R7c.2). R7c-b A (UX-P-07c): one view for both, with the role as a prop, so the
// two cannot drift. Each `page.tsx` loads the data through the shared workspace loader (R7b-b A) and passes it here,
// with the server actions (bound in the page). The PDF pane and the revision items come in as slots. /lab renders this
// view with mock slots and mock actions. This file composes patterns only and imports nothing from src/server except types.
// Rules: a reviewer resolves only own threads (BR-05); Return is the Adviser's only, an outline button, never disabled
// while Gate 1a is open (F3, FR-WFL-05; no Return on P2, issue #84); locked after Gate 1b (BR-07); a blocked gate shows
// its reason (BR-18). P2 adds Gate 2 at Milestone 3 (FR-WFL-07) and the Final Panel banner (FR-REV-15).
import type { ReactNode } from "react";
import { CommitSelector, type CommitEntry } from "@/components/patterns/commit-selector";
import { confirmCopy, GATE1B_LABEL } from "@/components/patterns/dialog/copy";
import { Glyph } from "@/components/patterns/glyphs";
import { EmptyState } from "@/components/patterns/empty-state";
import { GateBox, type GateCheck } from "@/components/patterns/gate-box";
import { IdentityLine } from "@/components/patterns/identity-line";
import { MilestoneStatusPill } from "@/components/patterns/status";
import { ThreadFeed, type FeedThread } from "@/components/patterns/thread-feed";
import { Workspace } from "@/components/patterns/workspace";
import type { MilestoneCode, MilestoneStatus } from "@/server/domain/milestone";

type Result = Promise<{ ok?: true; error?: string }>;

/** The opener label of Gate 2 (as the old `EndorseButton`, until the owner decides UX-X-05). */
const GATE2_LABEL = "Approve the final manuscript (Gate 2)";

export const REVIEW_TEXT = {
  waitReady: "Waiting for the Student to mark a version Ready.",
  noVersion: { title: "No version yet.", body: "The Student has not uploaded a commit." },
  threads: "You have open threads. Resolve them first.",
  ipmo: "The IPMO check has not passed.",
  revisions: "Accept the Pre-Final revisions first.",
  later: "Checked after the item above passes.",
  noGate: "No gate is open for you now.",
  finalPanelBefore: "The Final Panel reads only until the defense starts.",
  windowClosed: "The comment window is closed.",
} as const;

/**
 * The gate of the screen. `none`: no gate is open. `waiting`: a sentence in place of the checks (already endorsed,
 * locked). `gate1a` (Adviser), `gate1b` and `gate2` (Panel Member, Milestone 3): the data layer's first refusal
 * (`reason`), or undefined.
 */
export type ReviewGate =
  | { kind: "none" }
  | { kind: "waiting"; text: string }
  | { kind: "gate1a"; reason: string | undefined }
  | { kind: "gate1b"; reason: string | undefined; locks: boolean }
  | { kind: "gate2"; reason: string | undefined };

export type ReviewViewProps = {
  role: "adviser" | "panel_member";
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
  gate: ReviewGate;
  /** The PDF pane, or null when there is no commit. */
  viewer: ReactNode;
  /** Why a new thread cannot be posted now (SITEMAP §9), or undefined. */
  postBlockedReason: string | undefined;
  /** P2, the Final Panel before the defense starts: a `locked` banner (FR-REV-15). */
  banner?: string;
  /** The revision items of the latest held attempt (FR-REV-13, `RevisionPanel`), or nothing. */
  revisions?: ReactNode;
  /** The lab keeps its own query on the commit and page links. */
  hrefFor?: (ordinal: number) => string;
  pageHref?: (page: number, ordinal: number) => string;
  /** The Adviser's gate and Return. */
  onGate1a?: () => Result;
  onReturn?: (reason: string) => Result;
  onGate1b: () => Result;
  /** The Panel Member's Gate 2 at Milestone 3. */
  onGate2?: () => Result;
  onPost: (body: string, page: number | null) => Result;
  onReply: (threadId: string, body: string) => Result;
  onResolve: (threadId: string) => Result;
};

/**
 * The gate rows of the gate box. The data layer gives one reason for each gate, in its own order (threads first),
 * so a row after the failing one is not shown as passed (`later`). Milestone 2 Gate 1a adds IPMO PASSED; Milestone 3
 * Gate 1b adds "Pre-Final revisions accepted" (A2 regions 2 and 5).
 */
export function reviewChecks(gate: ReviewGate, code: MilestoneCode, readyOrdinal: number, ownOpen: number): GateCheck[] {
  if (gate.kind === "gate2") {
    // Gate 2 opens after the Final Defense closes. The data layer gives its one reason (FR-WFL-07).
    const rows: GateCheck[] = [{ id: "closed", label: "The Final Defense is closed", ok: true }];
    if (gate.reason) rows.push({ id: "other", label: gate.reason, ok: false });
    return rows;
  }
  if (gate.kind !== "gate1a" && gate.kind !== "gate1b") return [];
  const { reason } = gate;
  const threadsOk = reason !== REVIEW_TEXT.threads && ownOpen === 0;
  const rows: GateCheck[] = [
    gate.kind === "gate1a"
      ? { id: "ready", label: `The Student marked v${readyOrdinal} Ready`, ok: true }
      : { id: "gate1a", label: `The Adviser endorsed v${readyOrdinal} (Gate 1a)`, ok: true },
    { id: "threads", label: "Your threads are resolved", ok: threadsOk, reason: threadsOk ? undefined : REVIEW_TEXT.threads },
  ];
  const known = [REVIEW_TEXT.threads, REVIEW_TEXT.ipmo, REVIEW_TEXT.revisions] as string[];
  const extra = gate.kind === "gate1a" && code === "pre_final" ? { id: "ipmo", label: "IPMO check passed", text: REVIEW_TEXT.ipmo } : gate.kind === "gate1b" && code === "final" ? { id: "revisions", label: "Pre-Final revisions accepted", text: REVIEW_TEXT.revisions } : null;
  if (extra) {
    const fails = reason === extra.text;
    const unknown = !fails && !threadsOk;
    rows.push({ id: extra.id, label: extra.label, ok: !fails && !unknown, reason: fails ? extra.text : unknown ? REVIEW_TEXT.later : undefined });
  }
  if (reason && !known.includes(reason)) rows.push({ id: "other", label: reason, ok: false });
  return rows;
}

export function ReviewView(p: ReviewViewProps) {
  const readyOrdinal = p.commits.find((c) => c.id === p.readyId)?.ordinal ?? p.commits.at(-1)?.ordinal ?? 1;
  const ownOpen = p.threads.filter((t) => t.own && t.state === "OPEN").length;
  const selected = p.commits.find((c) => c.id === p.selectedId) ?? null;
  // BR-05: only the author resolves, whatever the data says.
  const threads = p.threads.map((t) => ({ ...t, canResolve: t.own && t.canResolve }));

  const adviser = p.role === "adviser";
  // A server view passes only server actions to the client gate box, never a plain function. A blocked or waiting box
  // never calls its action, so it gets one of the page's own actions.
  const pageAction = p.onGate1a ?? p.onGate1b;
  let box: ReactNode;
  if (p.gate.kind === "gate2") {
    box = (
      <GateBox
        checks={reviewChecks(p.gate, p.milestoneCode, readyOrdinal, ownOpen)}
        gateLabel={GATE2_LABEL}
        confirm={confirmCopy({ kind: "gate2", student: p.identity.student })}
        onGate={p.onGate2 ?? pageAction}
      />
    );
  } else if (p.gate.kind === "gate1a" || p.gate.kind === "gate1b") {
    const g = p.gate;
    box = (
      <GateBox
        checks={reviewChecks(g, p.milestoneCode, readyOrdinal, ownOpen)}
        gateLabel={g.kind === "gate1a" ? "Endorse (Gate 1a)" : GATE1B_LABEL}
        confirm={g.kind === "gate1a" ? confirmCopy({ kind: "endorse1a", student: p.identity.student }) : confirmCopy({ kind: "endorse1b", locks: g.locks, student: p.identity.student })}
        onGate={g.kind === "gate1a" ? pageAction : p.onGate1b}
        // FR-WFL-05: the Adviser returns a Ready commit (ERD §7.1: READY to RETURNED only). No Return on P2 (issue #84).
        onReturn={g.kind === "gate1a" && adviser ? p.onReturn : undefined}
      />
    );
  } else {
    box = (
      <GateBox
        checks={[]}
        gateLabel={p.locked || !adviser ? GATE1B_LABEL : "Endorse (Gate 1a)"}
        confirm={confirmCopy({ kind: "endorse1a", student: p.identity.student })}
        onGate={pageAction}
        waiting={p.gate.kind === "waiting" ? p.gate.text : adviser ? REVIEW_TEXT.waitReady : REVIEW_TEXT.noGate}
      />
    );
  }
  // P2: a Panel Member with a closed comment window sees a sentence in place of the composer (P2 states).
  const closedWindow = !adviser && p.postBlockedReason !== undefined;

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
          {p.banner ? (
            <p role="note" data-slot="read-only-banner" className="inline-flex w-fit items-center gap-2 rounded-control border border-tone-locked-line bg-tone-locked-bg px-3 py-2 text-sm font-medium text-tone-locked-fg">
              <Glyph name="lock" size={16} />
              {p.banner}
            </p>
          ) : null}
        </>
      }
      box={box}
      commits={p.commits.length > 0 ? <CommitSelector commits={p.commits} selectedId={p.selectedId} readyId={p.readyId} hrefFor={p.hrefFor} /> : null}
      viewer={p.commits.length === 0 ? <EmptyState title={REVIEW_TEXT.noVersion.title} body={REVIEW_TEXT.noVersion.body} /> : p.viewer}
      feed={
        <>
          <ThreadFeed
            threads={threads}
            viewerRole={p.role}
            onReply={p.onReply}
            onResolve={p.onResolve}
            onPost={closedWindow ? undefined : p.onPost}
            postOrdinal={selected?.ordinal}
            postBlockedReason={p.postBlockedReason}
            pageHref={p.pageHref}
          />
          {closedWindow ? (
            <div data-slot="window-closed" className="mt-4 flex flex-col gap-1 border-t border-border pt-4 text-sm">
              <p className="font-medium text-foreground">{REVIEW_TEXT.windowClosed}</p>
              <p className="text-muted-foreground">{p.postBlockedReason}</p>
            </div>
          ) : null}
        </>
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
