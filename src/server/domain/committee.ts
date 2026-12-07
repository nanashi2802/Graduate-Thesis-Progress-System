// Committee appointment rules (FR-CMT-01 to 06, BR-03, BR-08, BR-21, ERD §4.2, §7.2).
// Pure code: no database and no framework. The data layer loads the rows and the
// verified flags, calls these checks, and writes the rows (P1-E05).

import type { Designation, MilestoneCode } from "./milestone";

export type DegreeLevel = "masters" | "doctoral";
export type MemberStatus = "proposed" | "accepted" | "declined";
export type CommitteeKind = "evaluation_committee" | "final_panel";

/** The appointment form of each committee: TDW 06 (Evaluation Committee) and TDW 11 (Final Panel). */
export const APPOINTMENT_FORM: Record<CommitteeKind, "TDW_06" | "TDW_11"> = {
  evaluation_committee: "TDW_06",
  final_panel: "TDW_11",
};

/** Seat sizes from the template (ERD `template_version.panel_size_*`). */
export type PanelSizes = {
  masters: { proposal: number; final: number };
  doctoral: { proposal: number; final: number };
};

export type Seat = {
  memberUserId: string;
  designation: Designation;
  status: MemberStatus;
};

export type CommitteeBlockCode =
  | "no_appointment_in_milestone"
  | "wrong_actor"
  | "not_allowed"
  | "wrong_size"
  | "seats_full"
  | "seat_locked"
  | "seat_gone"
  | "seat_not_accepted"
  | "lead_count"
  | "chair_count"
  | "duplicate_member"
  | "adviser_on_committee"
  | "not_a_panel_member"
  | "appointment_not_verified"
  | "nda_not_verified"
  | "access_ended";

export type CommitteeDecision = { ok: true } | { ok: false; code: CommitteeBlockCode; reason: string };

/** The reason of a full committee. C3 shows the same text on the blocked "Propose a seat" button (BR-18). */
export const SEATS_FULL_REASON = "All seats are filled. Remove a seat to propose another member.";

const MESSAGES: Record<CommitteeBlockCode, string> = {
  no_appointment_in_milestone: "Milestone 2 has no new appointment. The Evaluation Committee continues.",
  wrong_actor: "Only the Coordinator can make this change.",
  not_allowed: "This status change is not allowed.",
  wrong_size: "The number of seats does not match the size for the degree level.",
  seats_full: SEATS_FULL_REASON,
  seat_locked: "The committee is appointed. A seat cannot be removed now.",
  seat_gone: "This seat is already declined or removed.",
  seat_not_accepted: "A seat is not accepted yet. Replace each declined seat.",
  lead_count: "Name exactly one Lead Panel Member.",
  chair_count: "Name exactly one Panel Chair.",
  duplicate_member: "A Panel Member has two seats.",
  adviser_on_committee: "The Adviser cannot sit on the committee.",
  not_a_panel_member: "Only a Panel Member account can take a seat.",
  appointment_not_verified: "Record the appointment form first.",
  nda_not_verified: "Record this member's NDA first.",
  access_ended: "Access to the manuscript has ended.",
};

const ok: CommitteeDecision = { ok: true };
const block = (code: CommitteeBlockCode): CommitteeDecision => ({ ok: false, code, reason: MESSAGES[code] });

/** Milestone 1 appoints the Evaluation Committee, Milestone 3 the Final Panel, Milestone 2 nothing (FR-CMT-01). */
export function committeeKindFor(milestone: MilestoneCode): CommitteeKind | null {
  if (milestone === "proposal") return "evaluation_committee";
  if (milestone === "final") return "final_panel";
  return null;
}

/**
 * Seats on the committee. FR §3 counts the Panel Members at Proposal (2 / 3) and the
 * Panel Members besides the Chair at Final (3 / 4), so the Final Panel has one more seat
 * for the Panel Chair (FR-CMT-01, AD-B-017).
 */
export function seatCount(sizes: PanelSizes, level: DegreeLevel, milestone: MilestoneCode): number | null {
  if (milestone === "pre_final") return null;
  return milestone === "final" ? sizes[level].final + 1 : sizes[level].proposal;
}

/** The seats that count: a declined seat is kept as history but needs a new row (ERD §7.2). */
export function activeSeats(seats: readonly Seat[]): Seat[] {
  return seats.filter((s) => s.status !== "declined");
}

/** Check one proposed seat before the data layer writes the `committee_member` row (FR-CMT-01, BR-03, INV-03). */
export function checkProposeSeat(input: {
  actorRole: string;
  milestone: MilestoneCode;
  candidateRole: string;
  candidateUserId: string;
  adviserUserId: string;
  seats: readonly Seat[];
  /** The seats of the committee for the degree level (`seatCount`). More active seats are not allowed. */
  size: number;
}): CommitteeDecision {
  if (input.actorRole !== "coordinator") return block("wrong_actor");
  if (committeeKindFor(input.milestone) === null) return block("no_appointment_in_milestone");
  if (input.candidateUserId === input.adviserUserId) return block("adviser_on_committee");
  if (input.candidateRole !== "panel_member") return block("not_a_panel_member");
  if (activeSeats(input.seats).some((s) => s.memberUserId === input.candidateUserId)) return block("duplicate_member");
  if (activeSeats(input.seats).length >= input.size) return block("seats_full");
  return ok;
}

/**
 * Remove a seat before the committee is appointed (owner, 7 Dec 2026). A proposed or accepted seat leaves the count
 * and is kept as history with the status `declined`: a declined seat needs a new row (ERD §7.2). The Coordinator can
 * then correct an overfilled committee, or replace a member who withdrew after the paper.
 */
export function checkSeatRemoval(input: { actorRole: string; status: MemberStatus; committeeAppointed: boolean }): CommitteeDecision {
  if (input.actorRole !== "coordinator") return block("wrong_actor");
  if (input.committeeAppointed) return block("seat_locked");
  if (input.status === "declined") return block("seat_gone");
  return ok;
}

/**
 * Seat status change (FR-CMT-03, ERD §7.2): `proposed` to `accepted` or `declined`, once.
 * The Coordinator records the member's answer (AD-B-011).
 */
export function checkSeatStatus(actorRole: string, from: MemberStatus, to: MemberStatus): CommitteeDecision {
  if (actorRole !== "coordinator") return block("wrong_actor");
  if (from !== "proposed" || (to !== "accepted" && to !== "declined")) return block("not_allowed");
  return ok;
}

/**
 * Can the Coordinator mark the committee Appointed (FR-CMT-01, FR-CMT-04)? The active
 * seats match the size, each is accepted, and one Lead Panel Member and one Panel Chair are named.
 */
export function checkAppointment(input: {
  actorRole: string;
  milestone: MilestoneCode;
  level: DegreeLevel;
  sizes: PanelSizes;
  adviserUserId: string;
  seats: readonly Seat[];
}): CommitteeDecision {
  if (input.actorRole !== "coordinator") return block("wrong_actor");
  const size = seatCount(input.sizes, input.level, input.milestone);
  if (size === null) return block("no_appointment_in_milestone");
  const active = activeSeats(input.seats);
  if (active.some((s) => s.memberUserId === input.adviserUserId)) return block("adviser_on_committee");
  if (new Set(active.map((s) => s.memberUserId)).size !== active.length) return block("duplicate_member");
  if (active.length !== size) return block("wrong_size");
  if (active.some((s) => s.status !== "accepted")) return block("seat_not_accepted");
  if (active.filter((s) => s.designation === "lead_panel_member").length !== 1) return block("lead_count");
  if (active.filter((s) => s.designation === "panel_chair").length !== 1) return block("chair_count");
  return ok;
}

/**
 * "Member has access" (ERD §4.2, BR-08, BR-21, INV-24, INV-33). A seat needs the verified
 * appointment form and its own verified NDA. A substitute (FR-CMT-06) needs its own
 * verified NDA. Access ends at the BR-21 event for both.
 */
export function memberAccess(input: {
  kind: "seat" | "substitute";
  appointmentVerified: boolean;
  ndaVerified: boolean;
  accessEnded: boolean;
}): CommitteeDecision {
  if (input.accessEnded) return block("access_ended");
  if (input.kind === "seat" && !input.appointmentVerified) return block("appointment_not_verified");
  if (!input.ndaVerified) return block("nda_not_verified");
  return ok;
}
