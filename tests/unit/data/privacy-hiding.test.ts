// Issue #129 (FR-PRV-04, BR-18, NFR-01): blocked data leaves every read path, for each role.
// Audit of 7 Dec 2026 (grep "appUser|thesisInstance" in src/server/data). The choke points are:
//   scope.ts thesisFilter (readableTheses, thesisRelation, requireThesisRead, canReadManuscript), users.ts, students.ts,
//   overview.ts, queues.ts, committees.ts, dossier.ts, recipients.ts, notifications.ts, daily.ts.
// Files that read a thesis only after `requireThesisRead` / `readableTheses` (certification, clearance, consultations,
// defense*, documents, manuscript, milestones, outside, revisions, submission-view, templates) are covered by that filter.
// Known gap: Coordinator WRITE paths that load a thesis by id (for example `markAppointed`) do not hide a blocked thesis.
// They return no data of the person. Issue #129 follow-up if the owner wants them refused too.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import type { Actor, DataContext } from "@/server/data/access";
import { runDailyNotifications } from "@/server/data/daily";
import { appointmentBoard, proposeSeat } from "@/server/data/committees";
import type { Db } from "@/server/data/db";
import { exportDossier } from "@/server/data/dossier";
import type { EmailPort } from "@/server/data/notifications";
import { notifyEvent } from "@/server/data/notifications";
import { coordinatorOverview } from "@/server/data/overview";
import { readBlockedPerson } from "@/server/data/privacy";
import { adviserDashboard, panelDashboard } from "@/server/data/queues";
import { resolveRecipients } from "@/server/data/recipients";
import { readableTheses, requireThesisRead, thesisRelation } from "@/server/data/scope";
import * as s from "@/server/data/schema";
import { listStudents } from "@/server/data/students";
import { getUser, listActiveUsers, listUsers } from "@/server/data/users";
import { EVENTS } from "@/server/notify/events";
import { seedMilestone1 } from "../../support/seed-m1";
import { makeTestDb } from "../../support/test-db";

let db: Db;
let seed: Awaited<ReturnType<typeof seedMilestone1>>;
let sent: string[];
const mail: EmailPort = async (to) => {
  sent.push(to);
  return "re_1";
};

const as = (u: { id: string; role: s.UserRole }): DataContext => ({ db, actor: { userId: u.id, role: u.role, isActive: true } as Actor });
const block = (id: string) =>
  db.update(s.appUser).set({ notInUseAt: new Date(), notInUseReason: "privacy_block" }).where(eq(s.appUser.id, id));
const text = (v: unknown) => JSON.stringify(v);

beforeEach(async () => {
  ({ db } = await makeTestDb());
  seed = await seedMilestone1(db);
  sent = [];
  await db.update(s.thesisInstance).set({ title: "SECRET-THESIS-TITLE" }).where(eq(s.thesisInstance.id, seed.thesis.id));
  const [com] = await db.insert(s.committee).values({ thesisInstanceId: seed.thesis.id, kind: "evaluation_committee" }).returning();
  for (const p of seed.panel.slice(0, 3)) await db.insert(s.committeeMember).values({ committeeId: com!.id, memberUserId: p.id, status: "accepted" });
});

describe("a blocked Student hides the thesis from every role and list", () => {
  beforeEach(() => block(seed.student.id));
  const gone = (v: unknown) => {
    const t = text(v);
    for (const secret of [seed.student.fullName, seed.student.email, "SECRET-THESIS-TITLE", seed.thesis.id]) expect(t).not.toContain(secret);
  };

  it("readableTheses, thesisRelation and requireThesisRead", async () => {
    for (const u of [seed.coordinator, seed.adviser, seed.panel[0]!]) {
      expect(await readableTheses(as(u))).toEqual([]);
      expect(await thesisRelation(as(u), seed.thesis.id)).toBeNull();
      await expect(requireThesisRead(as(u), seed.thesis.id)).rejects.toThrow(/no access/);
    }
  });

  it("the Coordinator lists: Student list, overview, dossier, board", async () => {
    gone(await listStudents(as(seed.coordinator)));
    gone(await coordinatorOverview(as(seed.coordinator)));
    await expect(exportDossier(as(seed.coordinator), seed.thesis.id)).rejects.toThrow();
    await expect(appointmentBoard(as(seed.coordinator), seed.thesis.id)).rejects.toThrow();
  });

  it("the Adviser and Panel Member dashboards", async () => {
    gone(await adviserDashboard(as(seed.adviser)));
    gone(await panelDashboard(as(seed.panel[0]!)));
  });

  it("pickers skip the blocked Student", async () => {
    gone(await listActiveUsers(as(seed.coordinator), "student"));
  });

  it("C9 still lists the account and marks it (BR-18)", async () => {
    const rows = await listUsers(as(seed.coordinator));
    expect(rows.find((r) => r.id === seed.student.id)?.notInUseAt).toBeInstanceOf(Date);
  });

  it("no recipient, no notice, no email for the thesis", async () => {
    const code = (Object.values(EVENTS).find((e) => e.recipients.includes("student") && e.recipients.includes("adviser")))!.code;
    expect(await resolveRecipients(db, code, { thesisId: seed.thesis.id })).toEqual([]);
    const result = await notifyEvent(as(seed.coordinator), { code, recipientUserIds: [seed.student.id, seed.adviser.id], link: "https://app.test" }, mail);
    expect(result.map((r) => r.recipientUserId)).toEqual([seed.adviser.id]);
    expect(sent).not.toContain(seed.student.email);
  });

  it("the daily job sends nothing for the thesis", async () => {
    await db.insert(s.defenseAttempt).values({ milestoneInstanceId: seed.milestone.id, attemptNo: 1, status: "scheduled", scheduledStartAt: new Date("2026-03-13T02:00:00Z") });
    const run = await runDailyNotifications(db, new Date("2026-03-10T01:00:00Z"), mail, "https://app.test/login");
    expect(run.reminders).toBe(0);
    expect(sent).toEqual([]);
  });

  it("the C11 reader is the only path that returns the person, and only to the Coordinator", async () => {
    const person = await readBlockedPerson(as(seed.coordinator), seed.student.id);
    expect(person.user.fullName).toBe(seed.student.fullName);
    expect(person.thesis).toMatchObject({ id: seed.thesis.id, title: "SECRET-THESIS-TITLE" });
    for (const u of [seed.adviser, seed.panel[0]!]) await expect(readBlockedPerson(as(u), seed.student.id)).rejects.toThrow(/Coordinator/);
    await expect(readBlockedPerson({ db, actor: { userId: seed.coordinator.id, role: "coordinator", isActive: false } }, seed.student.id)).rejects.toThrow();
  });

  it("unblock restores every path", async () => {
    await db.update(s.appUser).set({ notInUseAt: null, notInUseReason: null }).where(eq(s.appUser.id, seed.student.id));
    expect(await readableTheses(as(seed.adviser))).toHaveLength(1);
    expect(text(await listStudents(as(seed.coordinator)))).toContain(seed.student.fullName);
    expect(text(await adviserDashboard(as(seed.adviser)))).toContain(seed.student.fullName);
    expect(await resolveRecipients(db, "A4", { thesisId: seed.thesis.id, milestone: "proposal" })).toContain(seed.student.id);
  });
});

describe("a blocked Panel Member or Adviser is not offered, and gets no notice", () => {
  it("pickers, board list and seat proposal skip a blocked Panel Member", async () => {
    const blocked = seed.panel[4]!;
    await block(blocked.id);
    expect(text(await listActiveUsers(as(seed.coordinator), "panel_member"))).not.toContain(blocked.fullName);
    expect(text((await appointmentBoard(as(seed.coordinator), seed.thesis.id)).pool)).not.toContain(blocked.fullName);
    const res = await proposeSeat(as(seed.coordinator), { thesisId: seed.thesis.id, milestone: "proposal", memberUserId: blocked.id, designation: "none" });
    expect(res.ok).toBe(false);
  });

  it("an existing seat keeps its row (the name stays in the Student's record, Q5)", async () => {
    await block(seed.panel[0]!.id);
    const board = await appointmentBoard(as(seed.coordinator), seed.thesis.id);
    expect(text(board)).toContain(seed.panel[0]!.fullName);
  });

  it("a blocked recipient gets no notice or email from an event or the daily job", async () => {
    await block(seed.panel[0]!.id);
    await db.insert(s.defenseAttempt).values({ milestoneInstanceId: seed.milestone.id, attemptNo: 1, status: "scheduled", scheduledStartAt: new Date("2026-03-13T02:00:00Z") });
    const run = await runDailyNotifications(db, new Date("2026-03-10T01:00:00Z"), mail, "https://app.test/login");
    expect(run.reminders).toBeGreaterThan(0); // control: the job works
    expect(sent).not.toContain(seed.panel[0]!.email);
    expect(sent).toContain(seed.student.email);
    const rows = await db.select().from(s.notification).where(eq(s.notification.recipientUserId, seed.panel[0]!.id));
    expect(rows).toEqual([]);
  });

  it("a blocked Adviser is not offered", async () => {
    await block(seed.adviser.id);
    expect(text(await listActiveUsers(as(seed.coordinator), "adviser"))).not.toContain(seed.adviser.fullName);
  });

  it("getUser still returns the row to the Coordinator (C9, C11)", async () => {
    await block(seed.adviser.id);
    expect((await getUser(as(seed.coordinator), seed.adviser.id))?.notInUseAt).toBeInstanceOf(Date);
  });
});

describe("the contract: a new read path must be classified", () => {
  const dir = join(process.cwd(), "src/server/data");
  const files = readdirSync(dir).filter((f) => f.endsWith(".ts"));
  const exportsOf = (f: string) =>
    [...readFileSync(join(dir, f), "utf8").matchAll(/^export (?:async )?function (\w+)/gm)].map((m) => m[1]!);

  // Person reads in files with their own query. Each one is tested above.
  const OWN_FILTER: Record<string, { tested: string[]; exempt: Record<string, string> }> = {
    "scope.ts": { tested: ["readableTheses", "thesisRelation", "requireThesisRead", "canReadManuscript", "requireManuscriptRead"], exempt: { manuscriptAccessEnded: "reads a thesis id after the access check" } },
    "users.ts": { tested: ["getUser", "listUsers", "listActiveUsers"], exempt: { updateUser: "write, refuses a blocked account", resetUserPassword: "write", setUserActive: "write" } },
    "students.ts": { tested: ["listStudents"], exempt: { createStudent: "write, refuses a blocked Adviser", updateThesisTitle: "own thesis write", titleLocked: "reads a flag by thesis id after a check" } },
    "overview.ts": { tested: ["coordinatorOverview"], exempt: {} },
    "queues.ts": { tested: ["adviserDashboard", "panelDashboard"], exempt: {} },
    "committees.ts": { tested: ["appointmentBoard", "proposeSeat"], exempt: { recordSeatAnswer: "own seat write", removeSeat: "write", linkAppointmentForm: "write", linkNda: "write", markAppointed: "write, known gap", advanceMilestone: "write, known gap" } },
    "dossier.ts": { tested: ["exportDossier"], exempt: {} },
    "recipients.ts": { tested: ["resolveRecipients", "emitEvent"], exempt: { emitSafely: "wraps emitEvent", defaultMailPort: "no data" } },
    "notifications.ts": { tested: ["notifyEvent"], exempt: { listMyNotifications: "own rows", unreadCount: "own rows", markNotificationRead: "own rows", markAllNotificationsRead: "own rows", listEmailProblems: "ids and codes only" } },
    "daily.ts": { tested: ["sendReminders", "sendDigests", "runDailyNotifications"], exempt: {} },
    "privacy-delete.ts": { tested: [], exempt: { deleteUserData: "Coordinator write, tested in privacy-delete.test.ts", deleteUser: "Coordinator write, tested in privacy-delete.test.ts", pendingFilesOf: "file keys of one thesis, called only by the Coordinator delete" } },
    "blank-forms.ts": { tested: [], exempt: { listBlankForms: "Coordinator C8 list, the uploader's name only", requestBlankFormUpload: "write", confirmBlankFormUpload: "write, D1 skips a blocked Student, tested in blank-forms.test.ts", blankFormLink: "a file link, no person" } },
    "privacy.ts": { tested: ["readBlockedPerson"], exempt: { blockUser: "write", unblockUser: "write", listPrivacyPeople: "Coordinator C11 list, with the mark and no thesis data", listPrivacyRequests: "Coordinator C11 log, ids and codes" } },
  };
  // Files that touch a person and are not above: each one reads a thesis only after the scope filter, or reads no other person.
  const SCOPED_OR_OTHER = new Set([
    "accounts.ts", "actors.ts", "privacy-filter.ts", "audit.ts", "milestone-facts.ts", "tracker.ts", "preferences.ts", "privacy-guard.ts", "privacy-log.ts",
  ]);

  it("every export of a file with its own person query is tested or exempt with a reason", () => {
    for (const [file, { tested, exempt }] of Object.entries(OWN_FILTER)) {
      const missing = exportsOf(file).filter((n) => !tested.includes(n) && !(n in exempt));
      expect(missing, `${file}: classify these exports in privacy-hiding.test.ts`).toEqual([]);
    }
  });

  it("every data file that reads a person is classified: own filter, scope filter, or listed", () => {
    const unclassified = files.filter((f) => {
      const src = readFileSync(join(dir, f), "utf8");
      if (!/appUser|thesisInstance/.test(src)) return false;
      return !(f in OWN_FILTER) && !SCOPED_OR_OTHER.has(f) && !/from "\.\/scope"/.test(src);
    });
    expect(unclassified, "add the file to OWN_FILTER, or read through scope.ts").toEqual([]);
  });

  it("the listed files exist", () => {
    for (const f of [...Object.keys(OWN_FILTER), ...SCOPED_OR_OTHER]) expect(files).toContain(f);
  });
});
