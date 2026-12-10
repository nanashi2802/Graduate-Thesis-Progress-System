// The page that a notification is about (issue #82, FR-NTF-01, NFR-01). Server only.
// The server builds each address from a fixed pattern. The client sends the notification ID only.
// The target page checks the access again and shows its own reason.
import "server-only";
import { desc, eq } from "drizzle-orm";
import type { EventCode } from "@/server/notify/events";
import { requireActive, type DataContext } from "./access";
import { markNotificationRead } from "./notifications";
import { critiqueThread, defenseAttempt, manuscriptCommit, notification, revisionItem, type UserRole } from "./schema";

const BASE: Record<UserRole, string> = { student: "/student", adviser: "/adviser", panel_member: "/panel", coordinator: "/coordinator" };

// Events that have one page for one role.
const PAGES: Partial<Record<EventCode, [UserRole, string]>> = {
  A1: ["coordinator", "schedule"],
  A3: ["student", "schedule"],
  B3: ["student", "documents"],
  B5: ["student", "clearance"],
  D1: ["student", "documents"],
  E3: ["coordinator", "committees"],
  F1: ["adviser", "consultations"],
  F2: ["student", "schedule"],
};

const PR_EVENTS: readonly EventCode[] = ["C1", "C2", "C3", "C4"];
const DEFENSE_EVENTS: readonly EventCode[] = ["A2", "A6", "B4"];

/** The submission PR of a commit or of a critique thread. */
async function prId({ db }: DataContext, table: string, id: string): Promise<string | undefined> {
  if (table === "manuscript_commit") {
    const [row] = await db.select({ id: manuscriptCommit.submissionPrId }).from(manuscriptCommit).where(eq(manuscriptCommit.id, id));
    return row?.id;
  }
  if (table === "critique_thread") {
    const [row] = await db
      .select({ id: manuscriptCommit.submissionPrId })
      .from(critiqueThread)
      .innerJoin(manuscriptCommit, eq(manuscriptCommit.id, critiqueThread.commitId))
      .where(eq(critiqueThread.id, id));
    return row?.id;
  }
}

/** The defense attempt of an attempt, of a revision item, or the latest one of a milestone. */
async function attemptId({ db }: DataContext, table: string, id: string): Promise<string | undefined> {
  if (table === "defense_attempt") {
    const [row] = await db.select({ id: defenseAttempt.id }).from(defenseAttempt).where(eq(defenseAttempt.id, id));
    return row?.id;
  }
  if (table === "revision_item") {
    const [row] = await db.select({ id: revisionItem.defenseAttemptId }).from(revisionItem).where(eq(revisionItem.id, id));
    return row?.id;
  }
  if (table === "milestone_instance") {
    const [row] = await db
      .select({ id: defenseAttempt.id })
      .from(defenseAttempt)
      .where(eq(defenseAttempt.milestoneInstanceId, id))
      .orderBy(desc(defenseAttempt.attemptNo))
      .limit(1);
    return row?.id;
  }
}

/** Marks the user's own notification read and gives its page. `null`: the row has no target record. */
export async function openNotification(ctx: DataContext, notificationId: string): Promise<string | null> {
  requireActive(ctx.actor);
  // First, because it refuses the row of another user.
  await markNotificationRead(ctx, notificationId);
  const [n] = await ctx.db
    .select({ code: notification.eventCode, table: notification.targetTable, id: notification.targetId })
    .from(notification)
    .where(eq(notification.id, notificationId));
  if (!n?.table) return null;

  const code = n.code as EventCode;
  const { role } = ctx.actor;
  const base = BASE[role];
  const page = PAGES[code];
  if (page?.[0] === role) return `${base}/${page[1]}`;
  if (n.id) {
    // The target of C6 is the milestone.
    if (code === "C6" && role === "coordinator") return `${base}/submission/${n.id}`;
    if (role !== "coordinator" && PR_EVENTS.includes(code)) {
      const id = await prId(ctx, n.table, n.id);
      if (id) return `${base}/pr/${id}`;
    }
    if (role !== "coordinator" && DEFENSE_EVENTS.includes(code)) {
      const id = await attemptId(ctx, n.table, n.id);
      if (id) return `${base}/defense/${id}`;
    }
  }
  return `${base}/dashboard`;
}
