// Issue #130, database part (FR-PRV-05, FR-PRV-06, BR-19, INV-08, NFR-01): an approved deletion.
//
// Free-text columns checked against docs/privacy/DATA_INVENTORY.md §3 (7 Dec 2026). Each is in `PRIVACY_RULES`:
//   defense.ts   room_or_link (clear, unfinished only [CONFIRM]), minutes.body, evaluation_comment.body, revision_item.body (clear)
//   manuscript.ts critique_thread.body, thread_reply.body, document_comment.body (clear)
//   schedule.ts  slot.meeting_link (clear, both), booking.agenda, consultation_log_entry.place_or_platform/topic/recommendations (clear)
//   accounts.ts  thesis_instance.title and comprehensive_exam_date, milestone_instance.return_reason (clear);
//                template_required_item.paper_signers and template_version.change_note hold template text, no person (keep)
//   append-only text stays: manuscript_commit.change_note, document_event.reason, gate_action.reason, email_log.error
import { eq, sql } from "drizzle-orm";
import { vi } from "vitest";
import { beforeEach, describe, expect, it } from "vitest";
import { AccessDeniedError, type Actor } from "@/server/data/access";
import type { Db } from "@/server/data/db";
import { AUTH_NOT_REMOVED, deleteUser, deleteUserData, FILES_NOT_REMOVED, type DeletionPorts } from "@/server/data/privacy-delete";
import { unblockUser, type PrivacyRequestInput } from "@/server/data/privacy";
import * as s from "@/server/data/schema";
import { DELETED_TEXT, PRIVACY_RULES } from "@/server/domain/privacy-rules";
import { makeThesisChain, makeUser } from "../../support/fixtures";
import { makeTestDb } from "../../support/test-db";

const SHA = "a".repeat(64);
const request: PrivacyRequestInput = { receivedOn: "2026-12-01", identityCheck: "id_in_person", approvalRef: "PUP-PO-2026-014" };
const BLOCKED_AT = new Date("2026-11-01T00:00:00Z");
const AFTER_WAIT = new Date("2026-12-05T00:00:00Z"); // 34 days later
const TOO_EARLY = new Date("2026-11-30T23:59:59Z"); // 29 days, 23 h later

let db: Db;
let c: Awaited<ReturnType<typeof makeThesisChain>>;
let coordinator: Actor;
const ctx = () => ({ db, actor: coordinator });
const run = (id = c.student.id, email = c.student.email, now = AFTER_WAIT) => deleteUserData(ctx(), id, request, email, now);
const row = async (id: string) => (await db.select().from(s.appUser).where(eq(s.appUser.id, id)))[0]!;
const block = (id: string, reason: "privacy_block" | "retention" = "privacy_block") =>
  db.update(s.appUser).set({ notInUseAt: BLOCKED_AT, notInUseReason: reason }).where(eq(s.appUser.id, id));

// One thesis with typed text in every table that the rules name.
async function fill() {
  const [thread] = await db.insert(s.critiqueThread).values({ commitId: c.commit.id, authorUserId: c.adviser.id, authorRole: "adviser", context: "iteration", body: "SECRET thread" }).returning();
  await db.insert(s.threadReply).values({ critiqueThreadId: thread!.id, authorUserId: c.student.id, ordinal: 1, body: "SECRET reply" });
  const [rec] = await db.insert(s.documentRecord).values({ milestoneInstanceId: c.milestone.id, formCode: "SUPPORTING" }).returning();
  const [file] = await db.insert(s.documentFile).values({ documentRecordId: rec!.id, versionNo: 1, fileKey: `test/doc/${crypto.randomUUID()}.pdf`, sha256: SHA, sizeBytes: 10, mimeType: "application/pdf", uploadedByUserId: c.student.id }).returning();
  await db.insert(s.documentComment).values({ authorUserId: c.adviser.id, documentFileId: file!.id, body: "SECRET document comment" });
  const [attempt] = await db.insert(s.defenseAttempt).values({ milestoneInstanceId: c.milestone.id, attemptNo: 1, roomOrLink: "https://meet.example.test/SECRET" }).returning();
  await db.insert(s.minutes).values({ defenseAttemptId: attempt!.id, body: "SECRET minutes" });
  await db.insert(s.revisionItem).values({ defenseAttemptId: attempt!.id, ordinal: 1, body: "SECRET revision" });
  const panel = await makeUser(db, "panel_member");
  const [entry] = await db.insert(s.evaluationEntry).values({ defenseAttemptId: attempt!.id, memberUserId: panel.id, form: "TDW_08" as never, sheetFileKey: `test/sheet/${crypto.randomUUID()}.pdf` }).returning();
  await db.insert(s.evaluationComment).values({ evaluationEntryId: entry!.id, section: Object.values(s.tdw10Section.enumValues)[0]!, body: "SECRET eval comment" });
  const [sl] = await db.insert(s.slot).values({ ownerUserId: c.adviser.id, slotType: "consultation", mode: "online", meetingLink: "https://meet.example.test/SLOT", startsAt: new Date("2026-12-20T01:00:00Z"), endsAt: new Date("2026-12-20T02:00:00Z") }).returning();
  const [bk] = await db.insert(s.booking).values({ slotId: sl!.id, thesisInstanceId: c.thesis.id, agenda: "SECRET agenda" }).returning();
  await db.insert(s.consultationLogEntry).values({ milestoneInstanceId: c.milestone.id, bookingId: bk!.id, heldAt: new Date("2026-12-20T01:00:00Z"), placeOrPlatform: "SECRET place", topic: "SECRET topic", recommendations: "SECRET recs" });
  await db.update(s.milestoneInstance).set({ status: "RETURNED", returnReason: "SECRET return" }).where(eq(s.milestoneInstance.id, c.milestone.id));
  await db.update(s.thesisInstance).set({ title: "SECRET title", comprehensiveExamDate: "2026-05-05" }).where(eq(s.thesisInstance.id, c.thesis.id));
  await db.insert(s.notificationPreference).values({ userId: c.student.id, eventCode: "A4", enabled: false });
  await db.insert(s.gateAction).values({ milestoneInstanceId: c.milestone.id, gate: "gate_1a", result: "returned", actorUserId: c.adviser.id, actorRole: "adviser", reason: "reason text" });
  return { file: file!, entry: entry!, attempt: attempt! };
}

async function snapshot() {
  const out: Record<string, unknown[]> = {};
  for (const t of ["audit_record", "gate_action", "document_event", "manuscript_commit", "document_file", "clearance_item", "outside_status_event", "email_log"]) {
    out[t] = ((await db.execute(sql.raw(`select * from app.${t} order by 1`))) as unknown as { rows: unknown[] }).rows;
  }
  return out;
}

beforeEach(async () => {
  ({ db } = await makeTestDb());
  c = await makeThesisChain(db);
  coordinator = { userId: c.coordinator.id, role: "coordinator", isActive: true };
  await db.update(s.appUser).set({ authUserId: "auth-student" }).where(eq(s.appUser.id, c.student.id));
  await block(c.student.id);
});

describe("the record rules (inventory §3)", () => {
  it("has one rule for every table in the app schema, and no rule for a table that does not exist", async () => {
    const res = (await db.execute(sql`select table_name from information_schema.tables where table_schema = 'app' and table_type = 'BASE TABLE'`)) as unknown as { rows: { table_name: string }[] };
    expect(res.rows.map((r) => r.table_name).sort()).toEqual(Object.keys(PRIVACY_RULES).sort());
  });

  it("names only real columns, and the append-only tables match the triggers", async () => {
    const cols = (await db.execute(sql`select table_name, column_name from information_schema.columns where table_schema = 'app'`)) as unknown as { rows: { table_name: string; column_name: string }[] };
    const have = new Set(cols.rows.map((r) => `${r.table_name}.${r.column_name}`));
    for (const [table, rule] of Object.entries(PRIVACY_RULES)) {
      for (const col of [...(rule.columns ?? []), ...(rule.fileKey ? [rule.fileKey] : [])]) expect(have, `${table}.${col}`).toContain(`${table}.${col}`);
      if (rule.unfinished === "clear" || rule.cleared === "clear" || rule.unfinished === "anonymize") expect(rule.columns?.length, table).toBeGreaterThan(0);
      if (rule.appendOnly) expect(rule.unfinished === "keep" && rule.cleared === "keep", `${table} is append-only`).toBe(true);
    }
    const triggers = (await db.execute(sql`select distinct event_object_table as t from information_schema.triggers where trigger_name like '%append_only'`)) as unknown as { rows: { t: string }[] };
    expect(triggers.rows.map((r) => r.t).sort()).toEqual(Object.entries(PRIVACY_RULES).filter(([, r]) => r.appendOnly).map(([t]) => t).sort());
  });
});

describe("refusals", () => {
  it("refuses before the waiting period ends, by the second", async () => {
    await expect(run(c.student.id, c.student.email, TOO_EARLY)).rejects.toThrow(/waiting period/);
    expect((await row(c.student.id)).anonymizedAt).toBeNull();
  });
  it("refuses each other role, before any data call", async () => {
    for (const role of ["student", "adviser", "panel_member"] as const) {
      await expect(deleteUserData({ db, actor: { userId: c.adviser.id, role, isActive: true } }, c.student.id, request, c.student.email, AFTER_WAIT)).rejects.toThrow(AccessDeniedError);
    }
  });
  it("refuses a wrong or missing typed email", async () => {
    await expect(run(c.student.id, "")).rejects.toThrow(/does not match/);
    await expect(run(c.student.id, "other@example.test")).rejects.toThrow(/does not match/);
  });
  it("accepts the email in another case, with spaces", async () => {
    await run(c.student.id, `  ${c.student.email.toUpperCase()} `);
    expect((await row(c.student.id)).anonymizedAt).not.toBeNull();
  });
  it("refuses an active account, and a retention mark", async () => {
    await db.update(s.appUser).set({ notInUseAt: null, notInUseReason: null }).where(eq(s.appUser.id, c.student.id));
    await expect(run()).rejects.toThrow(/Block this account first/);
    await block(c.student.id, "retention");
    await expect(run()).rejects.toThrow(/Block this account first/);
  });
  it("refuses the actor's own account and the last active Coordinator", async () => {
    await expect(run(c.coordinator.id, c.coordinator.email)).rejects.toThrow(/own account/);
    const lone = await makeUser(db, "coordinator");
    await block(lone.id);
    // The session says active. The database row of the actor says not: the database decides who remains.
    await db.update(s.appUser).set({ isActive: false }).where(eq(s.appUser.id, c.coordinator.id));
    await expect(deleteUserData(ctx(), lone.id, request, lone.email, AFTER_WAIT)).rejects.toThrow(/last active Coordinator/);
  });
});

describe("an unfinished Student", () => {
  it("has no name, no email and no typed text left, and the log holds counts only", async () => {
    const f = await fill();
    const before = await snapshot();
    const res = await run();
    const u = await row(c.student.id);
    expect(u.fullName).toMatch(/^Deleted user /);
    expect(u.email).toBe(`deleted-${c.student.id}@invalid.example`);
    expect(u.anonymizedAt).toBeInstanceOf(Date);
    const [thesis] = await db.select().from(s.thesisInstance);
    expect(thesis).toMatchObject({ title: null, comprehensiveExamDate: null });
    expect((await db.select().from(s.milestoneInstance))[0]!.returnReason).toBe(DELETED_TEXT); // INV-18: a Return keeps a reason
    expect((await db.select().from(s.critiqueThread))[0]!.body).toBe(DELETED_TEXT);
    expect((await db.select().from(s.threadReply))[0]!.body).toBe(DELETED_TEXT);
    expect((await db.select().from(s.documentComment))[0]!.body).toBe(DELETED_TEXT);
    expect((await db.select().from(s.minutes))[0]!.body).toBe(DELETED_TEXT);
    expect((await db.select().from(s.revisionItem))[0]!.body).toBe(DELETED_TEXT);
    expect((await db.select().from(s.evaluationComment))[0]!.body).toBe(DELETED_TEXT);
    expect((await db.select().from(s.booking))[0]!.agenda).toBeNull();
    expect(await db.select().from(s.consultationLogEntry)).toMatchObject([{ placeOrPlatform: null, topic: null, recommendations: null }]);
    expect((await db.select().from(s.defenseAttempt))[0]!.roomOrLink).toBeNull();
    expect((await db.select().from(s.slot))[0]!.meetingLink).toContain("SLOT"); // the Adviser owns the slot: a Student delete leaves it
    expect(await db.select().from(s.notificationPreference)).toEqual([]);
    expect(res.rowsChanged).toBeGreaterThan(8);
    // Append-only rows: same count and content, plus the new audit row.
    const after = await snapshot();
    for (const t of Object.keys(before)) {
      if (t === "audit_record") expect(after[t]).toHaveLength(before[t]!.length + 1);
      else expect(after[t]).toEqual(before[t]);
    }
    expect(f.file.fileKey).toBeTruthy();
    // The request log: ids, codes and counts. No name, no email.
    const [log] = await db.select().from(s.privacyRequest);
    expect(log).toMatchObject({ kind: "delete", subjectUserId: c.student.id, outcome: "files_pending", itemCount: res.rowsChanged });
    const text = JSON.stringify(log);
    for (const secret of [c.student.fullName, c.student.email, "SECRET"]) expect(text).not.toContain(secret);
    expect((await db.select().from(s.auditRecord)).map((a) => a.action)).toContain("privacy.delete");
  });

  it("lists the stored files to remove, and keeps their rows, keys and hashes", async () => {
    await fill();
    const res = await run();
    expect(res.pendingFiles).toHaveLength(3); // commit, document file, evaluation sheet
    expect(await db.select().from(s.manuscriptCommit)).toHaveLength(1);
    expect((await db.select().from(s.documentFile))[0]).toMatchObject({ sha256: SHA });
    expect(res.authUserId).toBe("auth-student");
  });

  it("keeps the names of staff who acted (they are not the subject)", async () => {
    await fill();
    const adviserName = (await row(c.adviser.id)).fullName;
    await run();
    expect((await row(c.adviser.id)).fullName).toBe(adviserName);
    expect((await row(c.adviser.id)).anonymizedAt).toBeNull();
  });

  it("clears the meeting links of the slots that a deleted Adviser owns, and keeps the rest of their records", async () => {
    await fill();
    await block(c.adviser.id);
    await run(c.adviser.id, c.adviser.email);
    expect((await db.select().from(s.slot))[0]!.meetingLink).toBeNull();
    expect((await db.select().from(s.critiqueThread))[0]!.body).toBe("SECRET thread"); // the Student's record keeps its text
    expect((await row(c.adviser.id)).fullName).toMatch(/^Deleted user /);
  });

  it("a second run changes nothing and adds no log row", async () => {
    await fill();
    const first = await run();
    const logs = (await db.select().from(s.privacyRequest)).length;
    const audits = (await db.select().from(s.auditRecord)).length;
    const second = await run(c.student.id, "anything@example.test");
    expect(second).toMatchObject({ alreadyDeleted: true, rowsChanged: 0, pendingFiles: first.pendingFiles, authUserId: "auth-student" });
    expect((await db.select().from(s.privacyRequest)).length).toBe(logs);
    expect((await db.select().from(s.auditRecord)).length).toBe(audits);
  });

  it("rolls everything back when the log fails", async () => {
    await fill();
    await expect(deleteUserData(ctx(), c.student.id, { ...request, approvalRef: "bad/ref" }, c.student.email, AFTER_WAIT)).rejects.toThrow();
    expect((await row(c.student.id)).anonymizedAt).toBeNull();
    expect((await db.select().from(s.critiqueThread))[0]!.body).toBe("SECRET thread");
  });

  it("the outcome is auth_pending for a staff account with a sign-in, and done without one", async () => {
    const a = await makeUser(db, "adviser");
    const b = await makeUser(db, "adviser");
    await db.update(s.appUser).set({ authUserId: "auth-a" }).where(eq(s.appUser.id, a.id));
    await block(a.id);
    await block(b.id);
    expect(await run(a.id, a.email)).toMatchObject({ pendingFiles: [], authUserId: "auth-a" });
    expect(await run(b.id, b.email)).toMatchObject({ pendingFiles: [], authUserId: null });
    const outcomes = (await db.select().from(s.privacyRequest)).map((r) => r.outcome);
    expect(outcomes).toEqual(["auth_pending", "done"]);
  });
});

describe("a cleared Student", () => {
  async function clear() {
    const [tpl] = await db.select().from(s.milestoneTemplate).where(eq(s.milestoneTemplate.code, "final"));
    const [v] = await db.select().from(s.templateVersion).where(eq(s.templateVersion.milestoneTemplateId, tpl!.id));
    await db.insert(s.milestoneInstance).values({ thesisInstanceId: c.thesis.id, templateVersionId: v!.id, milestoneCode: "final", status: "CLEARED" });
  }

  it("keeps the thesis record complete and makes the account anonymous", async () => {
    await fill();
    await clear();
    const res = await run();
    expect((await row(c.student.id)).anonymizedAt).toBeInstanceOf(Date);
    expect(await db.select().from(s.thesisInstance)).toMatchObject([{ title: "SECRET title", comprehensiveExamDate: "2026-05-05" }]);
    expect((await db.select().from(s.critiqueThread))[0]!.body).toBe("SECRET thread");
    expect((await db.select().from(s.minutes))[0]!.body).toBe("SECRET minutes");
    expect((await db.select().from(s.defenseAttempt))[0]!.roomOrLink).toContain("SECRET");
    expect(await db.select().from(s.notificationPreference)).toEqual([]);
    expect(res.pendingFiles).toEqual([]);
    expect((await db.select().from(s.privacyRequest))[0]).toMatchObject({ outcome: "auth_pending" });
  });
});

describe("deleteUser: files, then Neon Auth (issue #130)", () => {
  let ports: { deleteFile: ReturnType<typeof vi.fn<(k: string) => Promise<void>>>; removeAuthUser: ReturnType<typeof vi.fn<(id: string) => Promise<void>>> };
  const full = () => deleteUser(ctx(), c.student.id, request, c.student.email, ports as DeletionPorts, AFTER_WAIT);
  const again = () => deleteUser(ctx(), c.student.id, request, "", ports as DeletionPorts, AFTER_WAIT);
  const outcomes = async () => (await db.select().from(s.privacyRequest)).map((r) => r.outcome);

  beforeEach(async () => {
    ports = { deleteFile: vi.fn(async () => {}), removeAuthUser: vi.fn(async () => {}) };
    await fill();
  });

  it("runs every step in order and logs files_pending, auth_pending, done", async () => {
    await full();
    expect(ports.deleteFile).toHaveBeenCalledTimes(3);
    expect(ports.removeAuthUser).toHaveBeenCalledWith("auth-student");
    expect(ports.deleteFile.mock.invocationCallOrder.at(-1)!).toBeLessThan(ports.removeAuthUser.mock.invocationCallOrder[0]!);
    expect(await outcomes()).toEqual(["files_pending", "auth_pending", "done"]);
    expect((await row(c.student.id)).authUserId).toBeNull();
    expect((await db.select().from(s.privacyRequest)).map((r) => JSON.stringify(r)).join()).not.toContain("SECRET");
  });

  // agent-r note 2 on #141: each log row has its audit row, also for the steps outside the database.
  it("writes one audit row for each log row: delete, then a delete_finish for each finished step", async () => {
    await full();
    const audit = (await db.select().from(s.auditRecord).where(eq(s.auditRecord.targetId, c.student.id)).orderBy(s.auditRecord.createdAt)).map((a) => a.action);
    expect(audit.filter((a) => a.startsWith("privacy."))).toEqual(["privacy.delete", "privacy.delete_finish", "privacy.delete_finish"]);
  });

  // agent-r note 1 on #141: two Delete presses at the same moment. One makes the account anonymous, the other is refused.
  it("a double Delete makes the account anonymous once and writes one database delete row", async () => {
    const results = await Promise.allSettled([
      deleteUserData(ctx(), c.student.id, request, c.student.email, AFTER_WAIT),
      deleteUserData(ctx(), c.student.id, request, c.student.email, AFTER_WAIT),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(await outcomes()).toEqual(["files_pending"]);
  });

  it("files fail: the database part stays, Neon Auth is not touched, and a re-run finishes", async () => {
    ports.deleteFile.mockRejectedValueOnce(new Error("s3 down"));
    await expect(full()).rejects.toThrow(FILES_NOT_REMOVED(1));
    expect((await row(c.student.id)).anonymizedAt).not.toBeNull();
    expect(ports.removeAuthUser).not.toHaveBeenCalled();
    expect(await outcomes()).toEqual(["files_pending"]);
    await again();
    expect(await outcomes()).toEqual(["files_pending", "auth_pending", "done"]);
    expect(ports.removeAuthUser).toHaveBeenCalledTimes(1);
  });

  it("Neon Auth fails after the files: a re-run removes only the sign-in", async () => {
    ports.removeAuthUser.mockRejectedValueOnce(new Error("neon down"));
    await expect(full()).rejects.toThrow(AUTH_NOT_REMOVED);
    expect(await outcomes()).toEqual(["files_pending", "auth_pending"]);
    expect((await row(c.student.id)).authUserId).toBe("auth-student");
    ports.deleteFile.mockClear();
    await again();
    expect(ports.deleteFile).not.toHaveBeenCalled();
    expect(await outcomes()).toEqual(["files_pending", "auth_pending", "done"]);
  });

  it("a call after done changes nothing", async () => {
    await full();
    ports.deleteFile.mockClear();
    ports.removeAuthUser.mockClear();
    await again();
    expect(ports.deleteFile).not.toHaveBeenCalled();
    expect(ports.removeAuthUser).not.toHaveBeenCalled();
    expect(await outcomes()).toHaveLength(3);
  });

  it("a refusal makes no port call", async () => {
    await expect(deleteUser(ctx(), c.student.id, request, "wrong@example.test", ports as DeletionPorts, AFTER_WAIT)).rejects.toThrow(/does not match/);
    expect(ports.deleteFile).not.toHaveBeenCalled();
    expect(ports.removeAuthUser).not.toHaveBeenCalled();
  });
});

describe("INV-08 and INV-09 exception: the run updates only the tables that the rules name", () => {
  it("changes no other table, and no append-only table", async () => {
    const queries: string[] = [];
    let on = false;
    ({ db } = await makeTestDb((q) => {
      if (on) queries.push(q);
    }));
    c = await makeThesisChain(db);
    coordinator = { userId: c.coordinator.id, role: "coordinator", isActive: true };
    await db.update(s.appUser).set({ authUserId: "auth-student" }).where(eq(s.appUser.id, c.student.id));
    await block(c.student.id);
    await fill();
    on = true;
    await deleteUser(ctx(), c.student.id, request, c.student.email, { deleteFile: async () => {}, removeAuthUser: async () => {} }, AFTER_WAIT);
    on = false;
    const touched = (verb: RegExp) => new Set(queries.map((q) => verb.exec(q.trim())?.[1]).filter((t): t is string => !!t));
    const updated = touched(/^update "app"\."(\w+)"/i);
    const removed = touched(/^delete from "app"\."(\w+)"/i);
    const allowed = new Set(Object.entries(PRIVACY_RULES).filter(([, r]) => [r.unfinished, r.cleared].some((a) => a !== "keep")).map(([t]) => t));
    expect(updated.size, "the run must update something").toBeGreaterThan(5);
    for (const t of [...updated, ...removed]) {
      expect(allowed.has(t), `${t} is not named by a rule`).toBe(true);
      expect(PRIVACY_RULES[t]!.appendOnly, `${t} is append-only`).toBeUndefined();
    }
    expect([...removed]).toEqual(["notification_preference"]);
  });
});

// agent-r note 1 on 3282da5 (FR-PRV-04, FR-PRV-05, INV-36): an Unblock and a Delete at the same moment, in each order.
// Both guards read the account as blocked. Only one may win, and a deleted account must never be in use again:
// `privacy-filter.ts` hides by `not_in_use_at` only, so a deleted account that is not blocked shows in every list.
describe("an Unblock and a Delete at the same moment", () => {
  const settle = async (first: "unblock" | "delete") => {
    const del = () => deleteUserData(ctx(), c.student.id, request, c.student.email, AFTER_WAIT);
    const unb = () => unblockUser(ctx(), c.student.id, request);
    const results = await Promise.allSettled(first === "delete" ? [del(), unb()] : [unb(), del()]);
    expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
    const u = await row(c.student.id);
    // Either deleted and still blocked, or unblocked and not deleted. Never deleted and in use.
    expect(u.anonymizedAt === null || u.notInUseAt !== null).toBe(true);
  };

  it("Delete pressed first", () => settle("delete"));
  it("Unblock pressed first", () => settle("unblock"));

  // The random order above lets Unblock commit first. This forces the other order: the guard of Unblock reads the
  // account as blocked, then a Delete commits, then the Unblock transaction runs. Unblock must refuse.
  it("a Delete that commits between the Unblock guard and its write: Unblock refuses, the account stays blocked", async () => {
    const racing = new Proxy(db, {
      get(target, key, receiver) {
        if (key !== "transaction") return Reflect.get(target, key, receiver);
        return async (...args: Parameters<Db["transaction"]>) => {
          await target.update(s.appUser).set({ anonymizedAt: AFTER_WAIT }).where(eq(s.appUser.id, c.student.id));
          return target.transaction(...args);
        };
      },
    });
    await expect(unblockUser({ db: racing, actor: coordinator }, c.student.id, request)).rejects.toThrow(/deleted/);
    expect((await row(c.student.id)).notInUseAt).not.toBeNull();
  });
});
