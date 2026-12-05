// The audit insert (NFR-03, INV-08, BR-19, AD-A-014). Server only.
// Pass the transaction of the write as `ctx.db`, so the audit row commits with the change.
import "server-only";
import { and, desc, eq, gte, like, lt, or, sql, type AnyColumn, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { requireActive, type DataContext } from "./access";
import { requireCoordinator } from "./coordinator";
import {
  appUser,
  auditRecord,
  booking,
  committee,
  committeeMember,
  consultationLogEntry,
  critiqueThread,
  defenseAttempt,
  documentRecord,
  emailLog,
  evaluationEntry,
  manuscriptCommit,
  milestoneInstance,
  notification,
  revisionItem,
  submissionPr,
  thesisInstance,
  type UserRole,
} from "./schema";

export const AUDIT_TEXT_MAX = 200;

export type AuditValue = string | number | boolean | null;

export type AuditEntry = {
  action: string;
  targetTable: string;
  targetId?: string | null;
  detail?: Record<string, AuditValue>;
};

export class AuditDetailError extends Error {
  constructor(key: string) {
    super(`Audit detail "${key}" must be a short string, a number, a boolean or null.`);
    this.name = "AuditDetailError";
  }
}

// No long text and no nested values: the audit table never holds manuscript text (AD-A-014).
function checkDetail(detail: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(detail)) {
    const okValue =
      value === null ||
      typeof value === "number" ||
      typeof value === "boolean" ||
      (typeof value === "string" && value.length <= AUDIT_TEXT_MAX);
    if (!okValue) throw new AuditDetailError(key);
  }
}

export async function recordAudit(ctx: DataContext, entry: AuditEntry): Promise<void> {
  requireActive(ctx.actor);
  if (entry.detail) checkDetail(entry.detail);
  await ctx.db.insert(auditRecord).values({
    actorUserId: ctx.actor.userId,
    actorRole: ctx.actor.role,
    action: entry.action,
    targetTable: entry.targetTable,
    targetId: entry.targetId ?? null,
    detail: entry.detail ?? null,
  });
}

// ---- The read of the audit log (C10, Task R7d.1, FR-RPT-01, FR-RPT-02, FR-NTF-07, NFR-01, BR-19) ----
// Coordinator only, checked before any query. Read only. Each row names its Student when its target leads to a thesis.

/** The action groups of the C10 chips. A group holds the actions that start with one of its prefixes. */
export const AUDIT_GROUPS = {
  gate: ["gate_1b.", "gate_2.", "milestone.return", "data_gathering."],
  manuscript: ["manuscript.", "thread.", "thesis.title"],
  document: ["document.", "outside.", "printed.", "clearance.", "dossier."],
  committee: ["committee.", "committee_member."],
  schedule: ["slot.", "booking.", "log."],
  defense: ["defense.", "sheet.", "minutes.", "revision.", "milestone.status", "milestone.open", "milestone.target_date"],
  account: ["user.", "student."],
  template: ["template."],
  email: [],
} as const satisfies Record<string, readonly string[]>;
export type AuditGroup = keyof typeof AUDIT_GROUPS;

export type AuditFilters = {
  thesisId?: string | null;
  actorId?: string | null;
  group?: AuditGroup | null;
  /** PHT days, `YYYY-MM-DD`, both included. */
  from?: string | null;
  to?: string | null;
  /** The newest rows only. Default 200. */
  limit?: number;
};

export type AuditRow = {
  key: string;
  source: "audit" | "email";
  at: Date;
  actorName: string;
  actorRole: UserRole | null;
  action: string;
  thesisId: string | null;
  studentName: string | null;
  detail: string;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The thesis of a target row: one subquery for each kind of target (ERD §4). Null for a target with no thesis. */
function thesisOf(table: SQL | AnyColumn, id: SQL | AnyColumn): SQL<string | null> {
  return sql<string | null>`case ${table}
    when 'thesis_instance' then ${id}
    when 'milestone_instance' then (select ${milestoneInstance.thesisInstanceId} from ${milestoneInstance} where ${milestoneInstance.id} = ${id})
    when 'defense_attempt' then (select ${milestoneInstance.thesisInstanceId} from ${defenseAttempt} join ${milestoneInstance} on ${milestoneInstance.id} = ${defenseAttempt.milestoneInstanceId} where ${defenseAttempt.id} = ${id})
    when 'document_record' then (select ${milestoneInstance.thesisInstanceId} from ${documentRecord} join ${milestoneInstance} on ${milestoneInstance.id} = ${documentRecord.milestoneInstanceId} where ${documentRecord.id} = ${id})
    when 'consultation_log_entry' then (select ${milestoneInstance.thesisInstanceId} from ${consultationLogEntry} join ${milestoneInstance} on ${milestoneInstance.id} = ${consultationLogEntry.milestoneInstanceId} where ${consultationLogEntry.id} = ${id})
    when 'committee' then (select ${committee.thesisInstanceId} from ${committee} where ${committee.id} = ${id})
    when 'committee_member' then (select ${committee.thesisInstanceId} from ${committeeMember} join ${committee} on ${committee.id} = ${committeeMember.committeeId} where ${committeeMember.id} = ${id})
    when 'booking' then (select ${booking.thesisInstanceId} from ${booking} where ${booking.id} = ${id})
    when 'manuscript_commit' then (select ${milestoneInstance.thesisInstanceId} from ${manuscriptCommit} join ${submissionPr} on ${submissionPr.id} = ${manuscriptCommit.submissionPrId} join ${milestoneInstance} on ${milestoneInstance.id} = ${submissionPr.milestoneInstanceId} where ${manuscriptCommit.id} = ${id})
    when 'critique_thread' then (select ${milestoneInstance.thesisInstanceId} from ${critiqueThread} join ${manuscriptCommit} on ${manuscriptCommit.id} = ${critiqueThread.commitId} join ${submissionPr} on ${submissionPr.id} = ${manuscriptCommit.submissionPrId} join ${milestoneInstance} on ${milestoneInstance.id} = ${submissionPr.milestoneInstanceId} where ${critiqueThread.id} = ${id})
    when 'revision_item' then (select ${milestoneInstance.thesisInstanceId} from ${revisionItem} join ${defenseAttempt} on ${defenseAttempt.id} = ${revisionItem.defenseAttemptId} join ${milestoneInstance} on ${milestoneInstance.id} = ${defenseAttempt.milestoneInstanceId} where ${revisionItem.id} = ${id})
    when 'evaluation_entry' then (select ${milestoneInstance.thesisInstanceId} from ${evaluationEntry} join ${defenseAttempt} on ${defenseAttempt.id} = ${evaluationEntry.defenseAttemptId} join ${milestoneInstance} on ${milestoneInstance.id} = ${defenseAttempt.milestoneInstanceId} where ${evaluationEntry.id} = ${id})
    else null end`;
}

/** The PHT day bounds as instants (UTC+8, NFR-11). `to` includes the whole day. */
function dayRange(from?: string | null, to?: string | null): { start: Date | null; end: Date | null } {
  const start = from ? new Date(`${from}T00:00:00+08:00`) : null;
  const end = to ? new Date(new Date(`${to}T00:00:00+08:00`).getTime() + 86_400_000) : null;
  return { start: start && !Number.isNaN(start.getTime()) ? start : null, end: end && !Number.isNaN(end.getTime()) ? end : null };
}

/** "formCode" → "form code". */
const words = (key: string) => key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/_/g, " ").toLowerCase();

/** A stored code as words (UX-016): "TDW_07" → "TDW 07", "ADVISER_ENDORSED" → "Adviser endorsed", "locked_as_submitted"
 * → "locked as submitted". Other text stays as it is. */
function valueText(v: unknown): string {
  if (v === null || v === undefined) return "none";
  const s = String(v);
  if (/^TDW_\d+$/.test(s)) return s.replace("_", " ");
  if (/^[A-Z][A-Z0-9]*(_[A-Z0-9]+)+$|^[A-Z]{4,}$/.test(s)) return s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");
  if (/^[a-z0-9]+(_[a-z0-9]+)+$/.test(s)) return s.replace(/_/g, " ");
  return s;
}

/** `key: value` pairs of the detail, in words. Ids are left out: the row already names the Student and the actor. */
function detailText(detail: unknown): string {
  if (!detail || typeof detail !== "object") return "";
  return Object.entries(detail as Record<string, unknown>)
    .filter(([, v]) => !(typeof v === "string" && UUID.test(v)))
    .map(([k, v]) => `${words(k)}: ${valueText(v)}`)
    .join(", ");
}

export async function listAudit(ctx: DataContext, filters: AuditFilters): Promise<AuditRow[]> {
  requireCoordinator(ctx, "reads the audit log");
  const limit = Math.min(Math.max(filters.limit ?? 200, 1), 10_000);
  const { start, end } = dayRange(filters.from, filters.to);
  const group = filters.group ?? null;
  // A plain subquery: an aliased table renders as its bare alias inside `sql`, so the join names app_user directly.
  const studentOf = (thesis: SQL<string | null>) =>
    sql<string | null>`(select ${appUser.fullName} from ${thesisInstance} join ${appUser} on ${appUser.id} = ${thesisInstance.studentUserId} where ${thesisInstance.id} = ${thesis})`;

  const auditThesis = thesisOf(auditRecord.targetTable, auditRecord.targetId);
  const auditRows =
    group === "email"
      ? []
      : await ctx.db
          .select({
            id: auditRecord.id,
            at: auditRecord.createdAt,
            actorName: appUser.fullName,
            actorRole: auditRecord.actorRole,
            action: auditRecord.action,
            detail: auditRecord.detail,
            thesisId: auditThesis,
            studentName: studentOf(auditThesis),
          })
          .from(auditRecord)
          .innerJoin(appUser, eq(appUser.id, auditRecord.actorUserId))
          .where(
            and(
              filters.thesisId ? sql`${auditThesis} = ${filters.thesisId}` : undefined,
              filters.actorId ? eq(auditRecord.actorUserId, filters.actorId) : undefined,
              group ? or(...AUDIT_GROUPS[group].map((p) => (p.endsWith(".") ? like(auditRecord.action, `${p}%`) : eq(auditRecord.action, p)))) : undefined,
              start ? gte(auditRecord.createdAt, start) : undefined,
              end ? lt(auditRecord.createdAt, end) : undefined,
            ),
          )
          .orderBy(desc(auditRecord.createdAt), desc(auditRecord.id))
          .limit(limit);

  // Email events (FR-NTF-07): the system sends them, so an actor filter leaves them out.
  const emailThesis = thesisOf(notification.targetTable, notification.targetId);
  const recipient = alias(appUser, "recipient");
  const emailRows =
    (group && group !== "email") || filters.actorId
      ? []
      : await ctx.db
          .select({
            id: emailLog.id,
            at: emailLog.createdAt,
            eventCode: emailLog.eventCode,
            result: emailLog.result,
            error: emailLog.error,
            recipientName: recipient.fullName,
            thesisId: emailThesis,
            studentName: studentOf(emailThesis),
          })
          .from(emailLog)
          .innerJoin(recipient, eq(recipient.id, emailLog.recipientUserId))
          .leftJoin(notification, eq(notification.id, emailLog.notificationId))
          .where(
            and(
              filters.thesisId ? sql`${emailThesis} = ${filters.thesisId}` : undefined,
              start ? gte(emailLog.createdAt, start) : undefined,
              end ? lt(emailLog.createdAt, end) : undefined,
            ),
          )
          .orderBy(desc(emailLog.createdAt), desc(emailLog.id))
          .limit(limit);

  const rows: AuditRow[] = [
    ...auditRows.map((r) => ({
      key: `a-${r.id}`,
      source: "audit" as const,
      at: r.at,
      actorName: r.actorName,
      actorRole: r.actorRole,
      action: r.action,
      thesisId: r.thesisId,
      studentName: r.studentName,
      detail: detailText(r.detail),
    })),
    ...emailRows.map((r) => ({
      key: `e-${r.id}`,
      source: "email" as const,
      at: r.at,
      actorName: "System",
      actorRole: null,
      action: `email.${r.result}`,
      thesisId: r.thesisId,
      studentName: r.studentName,
      detail: [`Event ${r.eventCode} to ${r.recipientName}`, r.error ? `error: ${r.error}` : null].filter(Boolean).join(", "),
    })),
  ];
  return rows.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, limit);
}
