// The shared loader of the manuscript workspace (decision R7b-b A, UX-P-07b): S2, A2 (R7b) and P2 (R7c) call it, and
// each role keeps its own `view.tsx`. One place for the gate reads (`checkTransition`, `gate1bBlock`, `gate2Block`),
// so the roles cannot drift (FR-REV-01 to 08, FR-WFL-03, FR-WFL-04, FR-WFL-07, BR-05 to BR-07, BR-18, NFR-01).
// It calls the existing data functions only. Each one checks the access itself. The reads are the reads of the old
// `PrWorkspace` (src/app/_components/pr-workspace.tsx), with the same role rules. Server only.
import "server-only";
import { AccessDeniedError, type DataContext } from "@/server/data/access";
import { InputProblem } from "@/server/data/coordinator";
import { listAttempts } from "@/server/data/defense";
import { threadPostBlock, workspaceFor } from "@/server/data/manuscript";
import { checkTransition, gate1bBlock, gate1bLocksOnEndorse, gate2Block } from "@/server/data/milestones";

type Ws = Awaited<ReturnType<typeof workspaceFor>>;

export type WorkspaceLoad =
  | { kind: "denied" }
  | { kind: "missing" }
  | {
      kind: "ok";
      ws: Ws;
      newest: Ws["commits"][number] | null;
      /** The commit of `?commit=n`, else the newest. */
      selected: Ws["commits"][number] | null;
      /** FR-REV-04, D-26: `?page=n` from a thread page link. The viewer clamps it to the last page. */
      viewPage: number | undefined;
      /** Gate 1a: the Adviser at READY. `reason` is the data layer's refusal (BR-18), or undefined when it can go. */
      gate1a: { open: boolean; reason: string | undefined };
      /** Gate 1b: the Adviser or a Panel Member while Gate 1b is open. `locks`: this endorsement locks (BR-07). */
      gate1b: { open: boolean; reason: string | undefined; locks: boolean };
      /** Gate 2: a Final Panel member at Milestone 3 after the close (FR-WFL-07). */
      gate2: { open: boolean; reason: string | undefined };
      /** Why a reviewer cannot post a thread now, or undefined (SITEMAP §9). */
      postBlock: string | undefined;
      /** FR-REV-13: the latest held attempt with revision items (Proposal and Pre-Final), or null. */
      itemsAttemptId: string | null;
    };

export async function loadWorkspace(ctx: DataContext, prId: string, query: { commit?: string; page?: string }): Promise<WorkspaceLoad> {
  let ws: Ws;
  try {
    ws = await workspaceFor(ctx, prId);
  } catch (e) {
    if (e instanceof AccessDeniedError) return { kind: "denied" };
    if (e instanceof InputProblem) return { kind: "missing" };
    throw e;
  }
  const role = ctx.actor.role;
  const reviewer = role === "adviser" || role === "panel_member";
  const { milestone, commits } = ws;
  const status = milestone.status;
  const newest = commits.at(-1) ?? null;
  const selected = commits.find((c) => String(c.ordinal) === query.commit) ?? newest;
  const viewPage = query.page && /^\d{1,4}$/.test(query.page) ? Number(query.page) : undefined;

  const gate1aOpen = role === "adviser" && status === "READY";
  const gate1aReason = gate1aOpen ? await checkTransition(ctx, milestone.id, "ADVISER_ENDORSED").then((d) => (d.ok ? undefined : d.reason)) : undefined;
  const gate1bOpen = reviewer && (milestone.milestoneCode === "pre_final" ? status === "ADVISER_ENDORSED" : status === "COMMITTEE_APPOINTED");
  const gate1bReason = gate1bOpen ? ((await gate1bBlock(ctx, milestone.id)) ?? undefined) : undefined;
  // R3.10: the Gate 1b dialog says the lock happens now only when this endorsement is the last one (BR-07).
  const gate1bLocks = gate1bOpen && !gate1bReason ? await gate1bLocksOnEndorse(ctx, milestone.id) : false;
  const gate2Open = milestone.milestoneCode === "final" && status === "CLOSED" && role === "panel_member";
  const gate2Reason = gate2Open ? ((await gate2Block(ctx, milestone.id)) ?? undefined) : undefined;
  const postBlock = reviewer ? ((await threadPostBlock(ctx, milestone.id)) ?? undefined) : undefined;
  const attempts = milestone.milestoneCode === "final" ? [] : await listAttempts(ctx, milestone.id);
  const itemsAttempt = [...attempts].reverse().find((a) => a.attempt.status === "held" || a.attempt.status === "closed");

  return {
    kind: "ok",
    ws,
    newest,
    selected,
    viewPage,
    gate1a: { open: gate1aOpen, reason: gate1aReason },
    gate1b: { open: gate1bOpen, reason: gate1bReason, locks: gate1bLocks },
    gate2: { open: gate2Open, reason: gate2Reason },
    postBlock,
    itemsAttemptId: itemsAttempt?.attempt.id ?? null,
  };
}
