// Runs one demo Student from account creation to their story point (demo/cast.json). Each status change goes through
// the data-layer function that a screen calls. The one exception is the clock of `gate_action` (BR-09), as in `flow.ts`.
import { eq, sql } from "drizzle-orm";
import { createAccount, type CreateAuthUser } from "@/server/data/accounts";
import type { DataContext } from "@/server/data/access";
import { approveDataGathering } from "@/server/data/certification";
import { EVIDENCE_FORM, verifyClearanceItem } from "@/server/data/clearance";
import { advanceMilestone, markAppointed, proposeSeat, recordSeatAnswer } from "@/server/data/committees";
import { confirmLogEntry, decideBooking, draftLogEntry, publishSlots, requestBooking, setLogTopic } from "@/server/data/consultations";
import type { Db } from "@/server/data/db";
import {
  checkPrintedCopies, closeDefense, confirmDefenseDate, confirmSheetUpload, issueMinutes, markDefenseHeld, proposeDefenseDate,
  recordPrintedCopies, recordVerdict, requestSheetUpload, saveSheet, verifySheet,
} from "@/server/data/defense";
import { ADVISING_FORMS, confirmScanUpload, deliverables, requestAdvisingCopyUpload, requestScanUpload, reviewDocument } from "@/server/data/documents";
import { confirmCommitUpload, markCommitReady, postThread, replyToThread, requestCommitUpload, resolveThread } from "@/server/data/manuscript";
import { approveGate2, endorseGate1b, transitionMilestone } from "@/server/data/milestones";
import { setOutsideStatus } from "@/server/data/outside";
import { acceptRevision, addRevisionItems, linkRevisionToCommit, listRevisionItems } from "@/server/data/revisions";
import * as s from "@/server/data/schema";
import { createStudent } from "@/server/data/students";
import type { Designation, MilestoneCode } from "@/server/domain/milestone";
import { cast, content, demoScore, milestonesOf, type DemoStudent, type Story } from "./demo-cast";
import type { Kit } from "./demo-kit";
import { freeOn } from "./free-slots";

const DAY = 86_400_000;
const HOUR = 3_600_000;
const ENDORSEMENT: Record<MilestoneCode, string> = { proposal: "TDW_07", pre_final: "TDW_09", final: "TDW_12" };
const SHEET: Record<MilestoneCode, string> = { proposal: "TDW_08", pre_final: "TDW_10", final: "TDW_13" };

// How many days before the seed each defense was. Gate 1b was 20 days before the defense.
const DEFENSE_DAYS_AGO: Record<Story, Partial<Record<MilestoneCode, number>>> = {
  m1_gate1b: {},
  m2_review: { proposal: 75 },
  m3_clearance: { proposal: 500, pre_final: 160, final: 14 },
};
// With no defense yet, Gate 1b was 3 days ago: the 7-day rule (BR-09) then blocks the next 3 days on the screen.
const GATE_1B_DAYS_AGO = 3;

export const ctxOf = (db: Db, u: s.AppUser): DataContext => ({ db, actor: { userId: u.id, role: u.role, isActive: true } });

export type Staff = { coordinator: s.AppUser; advisers: s.AppUser[]; panelMembers: s.AppUser[] };

export async function makeStaff(db: Db, coordinator: s.AppUser, createAuth: CreateAuthUser): Promise<Staff> {
  const staff: Staff = { coordinator, advisers: [], panelMembers: [] };
  for (const p of cast.advisers) staff.advisers.push(await createAccount(ctxOf(db, coordinator), { fullName: p.fullName, email: p.email, role: "adviser" }, createAuth));
  for (const p of cast.panelMembers) staff.panelMembers.push(await createAccount(ctxOf(db, coordinator), { fullName: p.fullName, email: p.email, role: "panel_member" }, createAuth));
  return staff;
}

/**
 * Defense times for 14 weeks, so a snapshot of the seed stays usable (FR-SCH-08). Tuesday and Friday, 9:00 to 11:00 PHT,
 * are free for Juan's whole committee. On Wednesday one member is not free, so the common list leaves it out.
 */
export async function publishDefenseTimes(db: Db, staff: Staff): Promise<void> {
  const people = [staff.advisers[0]!, ...[cast.students[0]!.committee.lead, ...cast.students[0]!.committee.members].map((i) => staff.panelMembers[i]!)];
  const pht = new Date(Date.now() + 8 * HOUR);
  for (const [i, person] of people.entries()) {
    for (const weekday of i === people.length - 1 ? [2, 5] : [2, 3, 5]) {
      const inDays = ((weekday - pht.getUTCDay() + 7) % 7) || 7;
      const startsAt = new Date(Date.UTC(pht.getUTCFullYear(), pht.getUTCMonth(), pht.getUTCDate() + inDays, i === 0 ? 0 : 1));
      const endsAt = new Date(startsAt.getTime() + (i === people.length - 1 ? 2 : 3) * HOUR);
      await publishSlots(ctxOf(db, person), { slotType: "defense", mode: "in_person", meetingLink: null, startsAt, endsAt, repeatWeeks: 13 });
    }
  }
}

type Refusable<T> = { ok: true; value: T } | { ok: false; reason: string };
function must<T>(what: string, r: Refusable<T>): T {
  if (!r.ok) throw new Error(`${what}: ${r.reason}`);
  return r.value;
}

/** `order` keeps the consultation slots of two Students of one Adviser apart. */
export async function runStory(input: { db: Db; staff: Staff; student: DemoStudent; kit: Kit; createAuth: CreateAuthUser; order: number }) {
  const { db, staff, student: person, kit } = input;
  const { coordinator } = staff;
  const adviser = staff.advisers[person.adviser]!;
  const as = (u: s.AppUser) => ctxOf(db, u);
  const now = Date.now();
  const stopAt = (x: Story) => person.story === x;

  const created = await createStudent(
    as(coordinator),
    {
      fullName: person.fullName, email: person.email, degreeLevel: person.degreeLevel, programStartTerm: person.programStartTerm,
      comprehensiveExamDate: null, writing1Course: "RSH_641", adviserUserId: adviser.id, title: person.title,
    },
    input.createAuth,
  );
  const [student] = (await db.select().from(s.appUser).where(eq(s.appUser.id, created.userId))) as [s.AppUser];
  const result = { student, thesisId: created.thesisId };

  for (const code of milestonesOf(person.story)) {
    const text = content[person.slug]![code]!;
    const all = await db.select().from(s.milestoneInstance).where(eq(s.milestoneInstance.thesisInstanceId, created.thesisId));
    const milestone = all.find((m) => m.milestoneCode === code)!;
    const mid = milestone.id;

    // The seats of this milestone, in the order of the sheets. The first is the Lead Panel Member, the second the Panel Chair.
    const p = (i: number) => staff.panelMembers[i]!;
    const members = code === "final" ? [person.finalPanel!.lead, person.finalPanel!.chair, ...person.finalPanel!.members].map(p) : [person.committee.lead, ...person.committee.members].map(p);
    const daysAgo = DEFENSE_DAYS_AGO[person.story][code];
    const start = daysAgo === undefined ? null : new Date(`${new Date(now - daysAgo * DAY).toISOString().slice(0, 10)}T02:00:00Z`);
    const gate1bAt = new Date(start ? start.getTime() - 20 * DAY : now - GATE_1B_DAYS_AGO * DAY);

    const items = await deliverables(as(coordinator), mid);
    const uploaders: Partial<Record<s.UserRole, s.AppUser>> = { student, adviser, coordinator };
    async function scan(form: string, subject: { user: s.AppUser; no: number } | null = null, verify = true) {
      const item = items.find((i) => i.formCode === form)!;
      const who = as(uploaders[item.uploaderRole]!);
      const meta = kit.meta(code, subject ? `${form}-${subject.no}` : form);
      const { documentId, link } = must(form, await requestScanUpload(who, { milestoneId: mid, requiredItemId: item.requiredItemId, subjectUserId: subject?.user.id ?? null, ...meta }, kit.files));
      must(form, await confirmScanUpload(who, { documentId, key: link.key, ...meta, matchesPaper: true }, kit.files));
      // TDW 05, 06 and 11: the Coordinator's upload is the Verify (issue #132).
      if (verify && item.uploaderRole !== "coordinator") must(form, await reviewDocument(as(coordinator), { documentId, to: "verified" }));
    }
    async function commit(version: 1 | 2 | 3, note: string | null = null, addressesThreadIds: string[] = []) {
      const meta = kit.meta(code, `manuscript-v${version}`);
      const { link } = await requestCommitUpload(as(student), { milestoneId: mid, ...meta }, kit.files);
      return (await confirmCommitUpload(as(student), { milestoneId: mid, key: link.key, ...meta, changeNote: note, addressesThreadIds }, kit.files)).commitId;
    }
    async function ready(commitId: string) {
      await markCommitReady(as(student), mid, commitId);
      await transitionMilestone(as(student), mid, "READY");
    }
    // A consultation that was held `daysBefore` days before Gate 1b (FR-SCH-01 to 06). The topic and the advice are from the cast.
    async function consultation(no: number, daysBefore: number) {
      const c = text.consultations[no]!;
      const startsAt = new Date(Math.floor((gate1bAt.getTime() - daysBefore * DAY) / DAY) * DAY + (1 + input.order) * HOUR);
      const before = new Date(startsAt.getTime() - 3 * DAY);
      const { slotIds } = await publishSlots(as(adviser), { slotType: "consultation", mode: "in_person", meetingLink: null, startsAt, endsAt: new Date(startsAt.getTime() + 45 * 60_000), repeatWeeks: 0 }, before);
      const { bookingId } = await requestBooking(as(student), { slotId: slotIds[0]!, agenda: c.topic }, before);
      await decideBooking(as(adviser), bookingId, "confirm");
      const { entryId } = await draftLogEntry(as(adviser), bookingId, { placeOrPlatform: "CpE Faculty Room" });
      await setLogTopic(as(student), entryId, c.topic);
      await confirmLogEntry(as(adviser), entryId, c.recommendations);
    }

    // The Student: advising copies (FR-DOC-12), v1, Ready.
    if (code === "proposal") {
      for (const form of ADVISING_FORMS) {
        const meta = kit.meta(code, form);
        const { documentId, link } = must(form, await requestAdvisingCopyUpload(as(student), { formCode: form, ...meta }, kit.files));
        must(form, await confirmScanUpload(as(student), { documentId, key: link.key, ...meta }, kit.files));
      }
    }
    const v1 = await commit(1);
    await ready(v1);

    // The Adviser: threads and the first consultation.
    const threads: { id: string; reply: string }[] = [];
    for (const t of text.adviserThreads) threads.push({ id: (await postThread(as(adviser), { commitId: v1, body: t.body, page: t.page })).threadId, reply: t.reply });
    await consultation(0, 14);
    if (code === "pre_final" && stopAt("m2_review")) return result;

    // A Return with a reason (BR-13), then v2 answers the threads. The Adviser resolves them and endorses (Gate 1a, INV-20).
    await transitionMilestone(as(adviser), mid, "RETURNED", { reason: text.returnReason });
    for (const t of threads) await replyToThread(as(student), t.id, t.reply);
    const v2 = await commit(2, text.changeNote, threads.map((t) => t.id));
    await ready(v2);
    for (const t of threads) await resolveThread(as(adviser), t.id);
    if (code === "proposal") await setOutsideStatus(as(coordinator), mid, "ethics", "APPROVED");
    if (code === "pre_final") for (const value of ["UNDER_CHECK", "PASSED"] as const) await setOutsideStatus(as(coordinator), mid, "ipmo", value);
    await transitionMilestone(as(adviser), mid, "ADVISER_ENDORSED");

    // The committee: the Evaluation Committee in Milestone 1, the Final Panel in Milestone 3 (FR-CMT-01 to 04).
    if (code !== "pre_final") {
      let committeeId = "";
      for (const [i, member] of members.entries()) {
        const designation: Designation = i === 0 ? "lead_panel_member" : i === 1 ? "panel_chair" : "none";
        const seat = must("seat", await proposeSeat(as(coordinator), { thesisId: created.thesisId, milestone: code, memberUserId: member.id, designation }));
        must("seat answer", await recordSeatAnswer(as(coordinator), { seatId: seat.id, status: "accepted" }));
        committeeId = seat.committeeId;
      }
      await scan(code === "final" ? "TDW_11" : "TDW_06");
      for (const [i, user] of members.entries()) await scan("TDW_05", { user, no: i + 1 });
      must("appointment", await markAppointed(as(coordinator), { committeeId }));
      must("appointment", await advanceMilestone(as(coordinator), { committeeId }));
    }

    // The committee review (context B) and Gate 1b. The Final Panel posts on Defense Day, not here (FR-REV-04).
    if (code !== "final") {
      for (const [i, t] of text.panelThreads!.entries()) {
        const author = as(members[i % members.length]!);
        const { threadId } = await postThread(author, { commitId: v2, body: t.body, page: t.page });
        await replyToThread(as(student), threadId, t.reply);
        await resolveThread(author, threadId);
      }
    }
    for (const u of [adviser, ...members]) await endorseGate1b(as(u), mid);
    await consultation(1, 5);
    // BR-09 needs 7 days after Gate 1b. The table is append-only (INV-08), so the trigger is off for this one statement.
    await db.transaction(async (tx) => {
      await tx.execute(sql`alter table app.gate_action disable trigger gate_action_append_only`);
      await tx.update(s.gateAction).set({ createdAt: gate1bAt }).where(eq(s.gateAction.milestoneInstanceId, mid));
      await tx.execute(sql`alter table app.gate_action enable trigger gate_action_append_only`);
    });
    if (stopAt("m1_gate1b")) return result;

    // The defense date and its checklist (FR-DEF-01, FR-DEF-03, INV-13).
    const defenseDay = new Date(start!.getTime() + 8 * HOUR).toISOString().slice(0, 10);
    await freeOn(db, (code === "final" ? members : [adviser, ...members]).map((u) => u.id), defenseDay); // D-37
    const { attemptId } = await proposeDefenseDate(as(student), mid, defenseDay, gate1bAt);
    for (const form of ["TDW_03", ENDORSEMENT[code], "OR"]) await scan(form);
    await confirmDefenseDate(as(coordinator), mid, { startsAt: start!, roomOrLink: "CEA Building, Room 312" });
    await recordPrintedCopies(as(coordinator), attemptId, person.degreeLevel === "doctoral" ? 6 : 5, new Date(start!.getTime() - 8 * DAY));
    await checkPrintedCopies(as(coordinator), attemptId, "matched");

    // Defense Day: Final Panel threads, the sheets and the verdict (FR-DEF-05 to 07, BR-20).
    const at = (hours: number) => new Date(start!.getTime() + hours * HOUR);
    const dayThreads: { id: string; author: s.AppUser; reply: string }[] = [];
    if (code === "final") {
      for (const [i, t] of text.panelThreads!.entries()) {
        const author = members[i % members.length]!;
        dayThreads.push({ author, reply: t.reply, id: (await postThread(as(author), { commitId: v2, body: t.body, page: t.page })).threadId });
      }
    }
    const rubric = (await db.select().from(s.rubricIndicator).where(eq(s.rubricIndicator.templateVersionId, milestone.templateVersionId))).sort((a, b) => a.code.localeCompare(b.code));
    const evaluators = code === "final" ? members : [adviser, ...members];
    const entries: string[] = [];
    for (const [e, u] of evaluators.entries()) {
      const c = text.sheetComments![e]!;
      const scores = code === "pre_final" ? [] : rubric.map((r, i) => ({ indicatorId: r.id, score: demoScore(r.weightPct, e, i) }));
      entries.push((await saveSheet(as(u), attemptId, { actionTaken: text.verdict!, scores, comments: [{ section: c.section ?? "general_observations", body: c.body }] }, at(2))).entryId);
    }
    const verdictSeat = as(members[code === "final" ? 1 : 0]!);
    await recordVerdict(verdictSeat, mid, text.verdict!, at(2));
    await markDefenseHeld(verdictSeat, mid);

    // The Coordinator: signed sheets, Minutes, revision items (FR-DEF-08, FR-DEF-09).
    for (const [e, entryId] of entries.entries()) {
      const meta = kit.meta(code, `${SHEET[code]}-${e + 1}`);
      const { link } = await requestSheetUpload(as(coordinator), entryId, meta, kit.files);
      await confirmSheetUpload(as(coordinator), entryId, { key: link.key, ...meta }, kit.files);
      await verifySheet(as(coordinator), entryId, "matched", at(26));
    }
    await issueMinutes(as(coordinator), attemptId, text.minutes!, at(27));
    if (text.revisionItems) await addRevisionItems(as(coordinator), attemptId, text.revisionItems.map((r) => r.body));
    await closeDefense(as(coordinator), mid, at(28));

    // v3 answers the revision items. Every member accepts each one.
    if (text.revisionItems) {
      const v3 = await commit(3, text.revisionNote);
      for (const item of await listRevisionItems(as(student), attemptId)) {
        await linkRevisionToCommit(as(student), item.id, v3);
        for (const u of evaluators) await acceptRevision(as(u), item.id);
      }
    }
    if (code === "proposal") {
      await scan("CERTIFICATION");
      await transitionMilestone(as(coordinator), mid, "CERTIFIED");
      await approveDataGathering(as(adviser), mid);
    }
    if (code === "final") {
      for (const t of dayThreads) {
        await replyToThread(as(student), t.id, t.reply);
        await resolveThread(as(t.author), t.id);
      }
      for (const [kind, value] of [["ipmo", "PASSED"], ["rpo", "DONE"]] as const) await setOutsideStatus(as(coordinator), mid, kind, value);
      for (const u of members) await approveGate2(as(u), mid);
      await scan("SIGNED_FINAL_MANUSCRIPT");
      await transitionMilestone(as(coordinator), mid, "FINAL_APPROVED");
      // Clearance: 5 of 7 items. The final copy waits for the Coordinator, the journal publication for the Student.
      await setOutsideStatus(as(coordinator), mid, "copyright", "REGISTERED");
      await scan(EVIDENCE_FORM.conference_cert, null, false);
      await verifyClearanceItem(as(coordinator), { milestoneId: mid, kind: "conference_cert" });
      await scan(EVIDENCE_FORM.final_copy, null, false);
    }
  }
  if (!stopAt("m3_clearance")) throw new Error(`${person.slug}: the story did not stop`);
  return result;
}
