// P1-E05-T02: appointment board data and actions (FR-CMT-01 to 04, NFR-01, NFR-03, AD-B-018).
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AccessDeniedError, type Actor } from "@/server/data/access";
import {
  advanceMilestone,
  appointmentBoard,
  linkAppointmentForm,
  linkNda,
  markAppointed,
  proposeSeat,
  recordSeatAnswer,
  removeSeat,
} from "@/server/data/committees";
import type { Db } from "@/server/data/db";
import * as s from "@/server/data/schema";
import type { Designation } from "@/server/domain/milestone";
import { makeUser } from "../../support/fixtures";
import { seedMilestone1 } from "../../support/seed-m1";
import { makeTestDb } from "../../support/test-db";

let db: Db;
let seed: Awaited<ReturnType<typeof seedMilestone1>>;
let coord: Actor;

const actorOf = (u: { id: string; role: s.UserRole }): Actor => ({ userId: u.id, role: u.role, isActive: true });

async function setStatus(status: (typeof s.milestoneStatus.enumValues)[number]) {
  await db.update(s.milestoneInstance).set({ status }).where(eq(s.milestoneInstance.id, seed.milestone.id));
}

async function doc(formCode: (typeof s.formCode.enumValues)[number], subjectUserId: string | null = null) {
  const [row] = await db
    .insert(s.documentRecord)
    .values({ milestoneInstanceId: seed.milestone.id, formCode, subjectUserId })
    .returning();
  return row!;
}

beforeEach(async () => {
  ({ db } = await makeTestDb());
  seed = await seedMilestone1(db);
  coord = actorOf(seed.coordinator);
  await setStatus("ADVISER_ENDORSED"); // Gate 1a done (FR-CMT-01)
});

const ctx = () => ({ db, actor: coord });
const propose = (memberUserId: string, designation: Designation = "none") =>
  proposeSeat(ctx(), { thesisId: seed.thesis.id, milestone: "proposal", memberUserId, designation });

async function fullCommittee() {
  const [p1, p2] = seed.panel;
  const a = await propose(p1!.id, "lead_panel_member");
  const b = await propose(p2!.id, "panel_chair");
  if (!a.ok || !b.ok) throw new Error("setup");
  for (const seat of [a.value, b.value]) await recordSeatAnswer(ctx(), { seatId: seat.id, status: "accepted" });
  return { lead: a.value, chair: b.value, committeeId: a.value.committeeId };
}

describe("proposeSeat (FR-CMT-01, FR-CMT-03)", () => {
  it("makes the Evaluation Committee on the first seat and writes an audit record (NFR-03)", async () => {
    const res = await propose(seed.panel[0]!.id, "lead_panel_member");
    expect(res.ok).toBe(true);
    const [c] = await db.select().from(s.committee);
    expect(c).toMatchObject({ thesisInstanceId: seed.thesis.id, kind: "evaluation_committee" });
    const audit = await db.select().from(s.auditRecord);
    expect(audit.map((a) => a.action)).toEqual(["committee_member.propose"]);
  });

  it("refuses the Adviser and a non-Panel Member, with a reason (BR-03, BR-18)", async () => {
    expect(await propose(seed.adviser.id)).toMatchObject({ ok: false, code: "adviser_on_committee" });
    const res = await propose(seed.student.id);
    expect(res).toMatchObject({ ok: false, code: "not_a_panel_member" });
    expect(res.ok === false && res.reason.length > 0).toBe(true);
  });

  it("refuses a second active seat for one member", async () => {
    await propose(seed.panel[0]!.id);
    expect(await propose(seed.panel[0]!.id)).toMatchObject({ ok: false, code: "duplicate_member" });
  });

  it("is allowed only after Gate 1a", async () => {
    await setStatus("READY");
    expect(await propose(seed.panel[0]!.id)).toMatchObject({ ok: false, code: "before_gate_1a" });
  });

  it("refuses Milestone 2, which has no appointment", async () => {
    const res = await proposeSeat(ctx(), {
      thesisId: seed.thesis.id,
      milestone: "pre_final",
      memberUserId: seed.panel[0]!.id,
      designation: "none",
    });
    expect(res).toMatchObject({ ok: false, code: "no_appointment_in_milestone" });
  });

  it("lets only the Coordinator write (NFR-01)", async () => {
    for (const u of [seed.adviser, seed.student, seed.panel[0]!]) {
      await expect(
        proposeSeat({ db, actor: actorOf(u) }, {
          thesisId: seed.thesis.id,
          milestone: "proposal",
          memberUserId: seed.panel[1]!.id,
          designation: "none",
        }),
      ).rejects.toThrow(AccessDeniedError);
    }
    await expect(
      proposeSeat({ db, actor: { ...coord, isActive: false } }, {
        thesisId: seed.thesis.id,
        milestone: "proposal",
        memberUserId: seed.panel[1]!.id,
        designation: "none",
      }),
    ).rejects.toThrow(AccessDeniedError);
  });
});

describe("a full committee (owner, 7 Dec 2026)", () => {
  it("refuses a seat past the size, with a reason, and writes nothing", async () => {
    const { committeeId } = await fullCommittee(); // the size is 2 (Master's, Proposal)
    const extra = await makeUser(db, "panel_member");
    const res = await propose(extra.id);
    expect(res).toMatchObject({ ok: false, code: "seats_full" });
    expect(res.ok === false && res.reason).toMatch(/Remove a seat/);
    expect(await db.select().from(s.committeeMember).where(eq(s.committeeMember.committeeId, committeeId))).toHaveLength(2);
  });

  it("says that an appointed committee is appointed, not that its seats are full (BR-18)", async () => {
    const { committeeId } = await fullCommittee();
    await db.update(s.committee).set({ appointedAt: new Date() }).where(eq(s.committee.id, committeeId));
    const extra = await makeUser(db, "panel_member");
    const res = await propose(extra.id);
    expect(res).toMatchObject({ ok: false, code: "already_appointed" });
    expect(res.ok === false && res.reason).not.toMatch(/Remove a seat/);
  });

  it("takes a new seat after a seat is removed", async () => {
    const { lead } = await fullCommittee();
    const extra = await makeUser(db, "panel_member");
    expect(await removeSeat(ctx(), { seatId: lead.id })).toMatchObject({ ok: true });
    expect((await propose(extra.id, "lead_panel_member")).ok).toBe(true);
  });
});

describe("removeSeat (owner, 7 Dec 2026, FR-CMT-03)", () => {
  it("removes an accepted seat, keeps its row as declined and writes a withdraw record, not a declined one", async () => {
    const { lead } = await fullCommittee();
    expect(await removeSeat(ctx(), { seatId: lead.id })).toMatchObject({ ok: true });
    const [row] = await db.select().from(s.committeeMember).where(eq(s.committeeMember.id, lead.id));
    expect(row!.status).toBe("declined");
    const audit = await db.select().from(s.auditRecord).where(eq(s.auditRecord.action, "committee_member.withdraw"));
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({ targetId: lead.id, actorUserId: seed.coordinator.id });
    expect(audit[0]!.detail).toMatchObject({ previousStatus: "accepted" });
    expect(await db.select().from(s.auditRecord).where(eq(s.auditRecord.action, "committee_member.declined"))).toHaveLength(0);
  });

  it("removes a proposed seat", async () => {
    const res = await propose(seed.panel[0]!.id);
    if (!res.ok) throw new Error("setup");
    expect(await removeSeat(ctx(), { seatId: res.value.id })).toMatchObject({ ok: true });
  });

  it("sends no email to the Student", async () => {
    const { lead } = await fullCommittee();
    const before = await db.select().from(s.notification);
    await removeSeat(ctx(), { seatId: lead.id });
    expect(await db.select().from(s.notification)).toHaveLength(before.length);
  });

  it("refuses a seat already declined or removed, and a second click", async () => {
    const { lead } = await fullCommittee();
    await removeSeat(ctx(), { seatId: lead.id });
    expect(await removeSeat(ctx(), { seatId: lead.id })).toMatchObject({ ok: false, code: "seat_gone" });
    expect(await db.select().from(s.auditRecord).where(eq(s.auditRecord.action, "committee_member.withdraw"))).toHaveLength(1);
  });

  it("refuses a seat of an appointed committee, and an unknown seat", async () => {
    const { lead, chair, committeeId } = await fullCommittee();
    await db.update(s.committee).set({ appointedAt: new Date() }).where(eq(s.committee.id, committeeId));
    expect(await removeSeat(ctx(), { seatId: lead.id })).toMatchObject({ ok: false, code: "seat_locked" });
    expect((await db.select().from(s.committeeMember).where(eq(s.committeeMember.id, chair.id)))[0]!.status).toBe("accepted");
    expect(await removeSeat(ctx(), { seatId: "00000000-0000-4000-8000-000000000000" })).toMatchObject({ ok: false, code: "not_found" });
  });

  it("lets only the Coordinator remove a seat (NFR-01)", async () => {
    const { lead } = await fullCommittee();
    for (const u of [seed.adviser, seed.student, seed.panel[0]!]) {
      await expect(removeSeat({ db, actor: actorOf(u) }, { seatId: lead.id })).rejects.toThrow(AccessDeniedError);
    }
    await expect(removeSeat({ db, actor: { ...coord, isActive: false } }, { seatId: lead.id })).rejects.toThrow(AccessDeniedError);
    expect((await db.select().from(s.committeeMember).where(eq(s.committeeMember.id, lead.id)))[0]!.status).toBe("accepted");
  });
});

describe("recordSeatAnswer (FR-CMT-03, AD-B-011)", () => {
  it("records Accepted or Declined once", async () => {
    const res = await propose(seed.panel[0]!.id);
    if (!res.ok) throw new Error("setup");
    expect(await recordSeatAnswer(ctx(), { seatId: res.value.id, status: "declined" })).toMatchObject({ ok: true });
    expect(await recordSeatAnswer(ctx(), { seatId: res.value.id, status: "accepted" })).toMatchObject({
      ok: false,
      code: "not_allowed",
    });
  });

  it("lets a declined member get a new seat (ERD §7.2)", async () => {
    const res = await propose(seed.panel[0]!.id);
    if (!res.ok) throw new Error("setup");
    await recordSeatAnswer(ctx(), { seatId: res.value.id, status: "declined" });
    expect((await propose(seed.panel[0]!.id)).ok).toBe(true);
  });
});

describe("paper and markAppointed (FR-CMT-04)", () => {
  it("links TDW 06 and each NDA, then marks the committee and its seats Appointed", async () => {
    const { lead, chair, committeeId } = await fullCommittee();
    const form = await doc("TDW_06");
    expect(await linkAppointmentForm(ctx(), { committeeId, documentId: form.id })).toEqual({ ok: true, value: null });
    for (const seat of [lead, chair]) {
      const nda = await doc("TDW_05", seat.memberUserId);
      expect(await linkNda(ctx(), { seatId: seat.id, documentId: nda.id })).toEqual({ ok: true, value: null });
    }
    expect(await markAppointed(ctx(), { committeeId })).toEqual({ ok: true, value: null });
    const [c] = await db.select().from(s.committee);
    expect(c!.appointedAt).not.toBeNull();
    const seats = await db.select().from(s.committeeMember);
    expect(seats.every((m) => m.appointedAt !== null)).toBe(true);
  });

  it("refuses the wrong form, and an NDA of another member", async () => {
    const { lead, committeeId } = await fullCommittee();
    expect(await linkAppointmentForm(ctx(), { committeeId, documentId: (await doc("TDW_11")).id })).toMatchObject({
      ok: false,
      code: "wrong_document",
    });
    const otherNda = await doc("TDW_05", seed.panel[4]!.id);
    expect(await linkNda(ctx(), { seatId: lead.id, documentId: otherNda.id })).toMatchObject({
      ok: false,
      code: "wrong_document",
    });
  });

  it("refuses Appointed without the form, an NDA, or the right seats", async () => {
    const { lead, chair, committeeId } = await fullCommittee();
    expect(await markAppointed(ctx(), { committeeId })).toMatchObject({ ok: false, code: "appointment_not_linked" });
    await linkAppointmentForm(ctx(), { committeeId, documentId: (await doc("TDW_06")).id });
    await linkNda(ctx(), { seatId: lead.id, documentId: (await doc("TDW_05", lead.memberUserId)).id });
    expect(await markAppointed(ctx(), { committeeId })).toMatchObject({ ok: false, code: "nda_not_linked" });
    await linkNda(ctx(), { seatId: chair.id, documentId: (await doc("TDW_05", chair.memberUserId)).id });
    // A third seat on a committee of two. proposeSeat refuses it now, so write the row as old data had it.
    const [extra] = await db
      .insert(s.committeeMember)
      .values({ committeeId, memberUserId: seed.panel[2]!.id, designation: "none", status: "accepted" })
      .returning();
    expect(await markAppointed(ctx(), { committeeId })).toMatchObject({ ok: false, code: "wrong_size" });
    // The lock is gone: the Coordinator removes the extra seat, and the committee can be appointed.
    expect(await removeSeat(ctx(), { seatId: extra!.id })).toMatchObject({ ok: true });
    expect(await markAppointed(ctx(), { committeeId })).toMatchObject({ ok: true });
  });
});

describe("advanceMilestone (FR-CMT-04, BR-08, AD-B-021)", () => {
  async function appointedWithPaper() {
    const { lead, chair, committeeId } = await fullCommittee();
    const form = await doc("TDW_06");
    const n1 = await doc("TDW_05", lead.memberUserId);
    const n2 = await doc("TDW_05", chair.memberUserId);
    await linkAppointmentForm(ctx(), { committeeId, documentId: form.id });
    await linkNda(ctx(), { seatId: lead.id, documentId: n1.id });
    await linkNda(ctx(), { seatId: chair.id, documentId: n2.id });
    expect(await markAppointed(ctx(), { committeeId })).toEqual({ ok: true, value: null });
    return { committeeId, paper: [form.id, n1.id, n2.id] };
  }

  it("keeps the appointment but refuses the move until the paper is verified, with a reason (BR-18)", async () => {
    const { committeeId } = await appointedWithPaper();
    const res = await advanceMilestone(ctx(), { committeeId });
    expect(res.ok).toBe(false);
    const board = (await appointmentBoard(ctx(), seed.thesis.id)).committees[0]!;
    expect(board.appointed).toBe(true);
    expect(board.milestoneAdvanced).toBe(false);
    expect(board.advanceBlockedReason).toBe(res.ok ? null : res.reason);
    const [m] = await db.select().from(s.milestoneInstance);
    expect(m!.status).toBe("ADVISER_ENDORSED");
  });

  it("moves the milestone to COMMITTEE_APPOINTED after the paper is verified", async () => {
    const { committeeId, paper } = await appointedWithPaper();
    for (const id of paper) await db.update(s.documentRecord).set({ state: "verified" }).where(eq(s.documentRecord.id, id));
    const board = (await appointmentBoard(ctx(), seed.thesis.id)).committees[0]!;
    expect(board.advanceBlockedReason).toBeNull();
    expect(await advanceMilestone(ctx(), { committeeId })).toEqual({ ok: true, value: null });
    const [m] = await db.select().from(s.milestoneInstance);
    expect(m!.status).toBe("COMMITTEE_APPOINTED");
    expect((await appointmentBoard(ctx(), seed.thesis.id)).committees[0]!.milestoneAdvanced).toBe(true);
  });

  it("refuses before the committee is Appointed, and for a non-Coordinator (NFR-01)", async () => {
    const { committeeId } = await fullCommittee();
    expect(await advanceMilestone(ctx(), { committeeId })).toMatchObject({ ok: false, reason: "Mark the committee Appointed first." });
    await expect(advanceMilestone({ db, actor: actorOf(seed.adviser) }, { committeeId })).rejects.toThrow(AccessDeniedError);
  });
});

describe("appointmentBoard (FR-CMT-02)", () => {
  it("shows the seats, and the workload and free defense slots of each Panel Member", async () => {
    await fullCommittee();
    await db.insert(s.slot).values({
      ownerUserId: seed.panel[0]!.id,
      slotType: "defense",
      mode: "in_person",
      startsAt: new Date(Date.now() + 86_400_000),
      endsAt: new Date(Date.now() + 90_000_000),
    });
    const board = await appointmentBoard(ctx(), seed.thesis.id);
    expect(board.committees).toHaveLength(1);
    expect(board.committees[0]!.seats.map((x) => x.designation).sort()).toEqual(["lead_panel_member", "panel_chair"]);
    const p1 = board.pool.find((p) => p.userId === seed.panel[0]!.id)!;
    expect(p1).toMatchObject({ activeSeats: 1, freeDefenseSlots: 1 });
    expect(board.pool.find((p) => p.userId === seed.panel[4]!.id)).toMatchObject({ activeSeats: 0, freeDefenseSlots: 0 });
    expect(board.pool.some((p) => p.userId === seed.adviser.id)).toBe(false);
  });

  it("gives the reason why Appointed is blocked, from the same check as the action (BR-18)", async () => {
    const { committeeId } = await fullCommittee();
    const before = (await appointmentBoard(ctx(), seed.thesis.id)).committees[0]!;
    expect(before.appointBlockedReason).toBe("Upload the appointment form first.");
    expect(before.milestoneId).toBe(seed.milestone.id);
    expect(await markAppointed(ctx(), { committeeId })).toMatchObject({ ok: false, reason: before.appointBlockedReason });
  });

  it("is for the Coordinator only (NFR-01)", async () => {
    await expect(appointmentBoard({ db, actor: actorOf(seed.adviser) }, seed.thesis.id)).rejects.toThrow(AccessDeniedError);
  });

  it("flags the Adviser of the Student when the Adviser is over the advisee limit (FR-TRK-06, BR-17, D-27)", async () => {
    expect((await appointmentBoard(ctx(), seed.thesis.id)).adviser).toMatchObject({ userId: seed.adviser.id, activeAdvisees: 1, adviseeLimitFlag: false });
    await db.update(s.templateVersion).set({ adviseeLimit: 1 }).where(eq(s.templateVersion.id, seed.versions.proposal.id));
    expect((await appointmentBoard(ctx(), seed.thesis.id)).adviser.adviseeLimitFlag).toBe(false);
    const other = await makeUser(db, "student");
    await db.insert(s.thesisInstance).values({
      studentUserId: other.id,
      adviserUserId: seed.adviser.id,
      degreeLevel: "masters",
      programStartTerm: "2025-1",
      writing1Course: "RSH_641",
      createdByUserId: seed.coordinator.id,
    });
    const board = await appointmentBoard(ctx(), seed.thesis.id);
    expect(board.adviser).toMatchObject({ activeAdvisees: 2, adviseeLimitFlag: true });
    // A flag never blocks (BR-17): the board still offers its actions.
    expect((await propose(seed.panel[0]!.id)).ok).toBe(true);
  });
});

describe("E3 committee changed (FR-NTF-01, INV-30)", () => {
  const e3 = () => db.select().from(s.notification).where(eq(s.notification.eventCode, "E3"));

  it("sends nothing for a proposal or an acceptance", async () => {
    const a = await propose(seed.panel[0]!.id, "lead_panel_member");
    if (!a.ok) throw new Error("setup");
    await recordSeatAnswer(ctx(), { seatId: a.value.id, status: "accepted" });
    expect(await e3()).toHaveLength(0);
  });

  it("notifies the Student, never the acting Coordinator, when a member declines", async () => {
    const a = await propose(seed.panel[0]!.id, "lead_panel_member");
    if (!a.ok) throw new Error("setup");
    await recordSeatAnswer(ctx(), { seatId: a.value.id, status: "declined" });
    const got = await e3();
    expect(got).toHaveLength(1);
    expect(got[0]!.recipientUserId).toBe(seed.student.id);
  });

  it("notifies the Student when the committee is appointed", async () => {
    const { committeeId, lead, chair } = await fullCommittee();
    await linkAppointmentForm(ctx(), { committeeId, documentId: (await doc("TDW_06")).id });
    for (const seat of [lead, chair]) {
      await linkNda(ctx(), { seatId: seat.id, documentId: (await doc("TDW_05", seat.memberUserId)).id });
    }
    expect(await markAppointed(ctx(), { committeeId })).toMatchObject({ ok: true });
    const got = await e3();
    expect(got).toHaveLength(1);
    expect(got[0]!.recipientUserId).toBe(seed.student.id);
  });

  it("commits the write when the email send throws (INV-30)", async () => {
    vi.stubEnv("RESEND_API_KEY", "k");
    vi.stubEnv("EMAIL_FROM", "a@example.com");
    vi.stubGlobal("fetch", async () => {
      throw new Error("down");
    });
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const a = await propose(seed.panel[0]!.id, "lead_panel_member");
    if (!a.ok) throw new Error("setup");
    expect(await recordSeatAnswer(ctx(), { seatId: a.value.id, status: "declined" })).toMatchObject({ ok: true });
    const [seat] = await db.select().from(s.committeeMember).where(eq(s.committeeMember.id, a.value.id));
    expect(seat!.status).toBe("declined");
    log.mockRestore();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
});
