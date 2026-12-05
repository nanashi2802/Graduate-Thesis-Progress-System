// The content of the Thesis process screen (PROCESS, design/screens/PROCESS.md, FR-TRK-01, FR-DOC-01, Task R4.3).
// Plain data, no React and no server import: the live page (R4.6) and /lab use the same text.
// Source of the process: the Unified Thesis Process §2.4, §2.5, §2.9 and §2.10. Forms: the default Milestone
// Templates (db/migrations/0003_default_templates.sql). Stage 0 (TDW 01, 04, 02) is not a step: those forms are on S3.
// G2: only the counts of the Student's degree level. D-6 (UX-P-07a): the page passes the counts of the thesis template
// (`processCounts`); the v1 defaults are only the fallback for /lab and the tests.
import { blankFormHref } from "@/lib/forms";
import type { MilestoneCode, MilestoneStatus } from "@/server/domain/milestone";

export type DegreeLevel = "masters" | "doctoral";

export type ProcessActivity = {
  /** Who acts. "You" is the Student. */
  who: string;
  /** One or two short sentences that name the actor (UX-P-07a feedback). A gate or a defense starts with its name. */
  text: string;
  kind?: "gate" | "defense" | "outside";
  /** The activity is done when the milestone of its step reaches this status (UX-P-07a feedback: an automatic tick). */
  doneAt: MilestoneStatus;
  /** A record that the Coordinator already makes decides this item in the current milestone (no manual tick). */
  record?: ProcessRecord;
};

/**
 * The records that tick an item the milestone status cannot show (owner, 28 Nov 2026: "no manual tick for anyone").
 * printedCopies: the receipt (FR-DEF-04). ipmo, rpo, copyright: the outside statuses the Coordinator sets.
 * finalCopy, conference, journal: the clearance items the Coordinator verifies (FR-CLR-02).
 */
export type ProcessRecord = "printedCopies" | "ipmo" | "rpo" | "copyright" | "finalCopy" | "conference" | "journal";
export type ProcessRecords = Partial<Record<ProcessRecord, boolean>>;

export type ProcessForm = { code: string; name: string };

export type ProcessStep = {
  id: "proposal" | "pre-final" | "final" | "clearance";
  title: "Proposal" | "Pre-Final" | "Final" | "Clearance";
  meta: string;
  activities: ProcessActivity[];
  forms: ProcessForm[];
};

/** Template v1 defaults (migration 0003): Panel Members of the Evaluation Committee, Final Panel members, printed copies. */
export const PROCESS_COUNTS: Record<DegreeLevel, { panelMembers: number; finalPanel: number; printedCopies: number }> = {
  masters: { panelMembers: 2, finalPanel: 3, printedCopies: 5 },
  doctoral: { panelMembers: 3, finalPanel: 4, printedCopies: 6 },
};

/** The counts of each milestone at one degree level, from the template (`processCounts`, D-6). */
export type StepCounts = Record<MilestoneCode, { panelSize: number; printedCopies: number }>;

const defaultCounts = (degree: DegreeLevel): StepCounts => {
  const n = PROCESS_COUNTS[degree];
  return {
    proposal: { panelSize: n.panelMembers, printedCopies: n.printedCopies },
    pre_final: { panelSize: n.panelMembers, printedCopies: n.printedCopies },
    final: { panelSize: n.finalPanel, printedCopies: n.printedCopies },
  };
};

/** The names of the blank TDW forms (the default template labels). */
export const FORM_NAMES: Record<string, string> = {
  TDW_03: "Consultation and Monitoring Form",
  TDW_05: "Confidentiality and Non-Disclosure Agreement",
  TDW_06: "Committee Appointment and Acceptance Form",
  TDW_07: "Proposal Defense Endorsement Form",
  TDW_08: "Proposal Evaluation Sheet",
  TDW_09: "Pre-Final Defense Endorsement Form",
  TDW_10: "Pre-Final Defense Evaluation Sheet",
  TDW_11: "Panel on Oral Defense Appointment and Acceptance Form",
  TDW_12: "Final Defense Endorsement Form",
  TDW_13: "Final Defense Evaluation Sheet",
};

const forms = (...codes: string[]): ProcessForm[] => codes.map((code) => ({ code, name: FORM_NAMES[code]! }));

export function processSteps(degree: DegreeLevel, counts: StepCounts = defaultCounts(degree)): ProcessStep[] {
  const n = counts;
  return [
    {
      id: "proposal",
      title: "Proposal",
      meta: "Milestone 1 · Chapters 1 to 3",
      activities: [
        { who: "You", text: "You upload Chapters 1 to 3 and consult your Adviser. You mark one version Ready.", doneAt: "READY" },
        { who: "Adviser", text: "Gate 1a. Your Adviser endorses the manuscript for committee review.", kind: "gate", doneAt: "ADVISER_ENDORSED" },
        { who: "Coordinator", text: `The Coordinator appoints the Evaluation Committee: your Adviser and ${n.proposal.panelSize} Panel Members.`, doneAt: "COMMITTEE_APPOINTED" },
        { who: "Committee", text: "The committee reviews the manuscript. You reply to each comment and upload new versions.", doneAt: "COMMITTEE_ENDORSED" },
        { who: "Committee", text: "Gate 1b. Each committee member endorses. The manuscript locks.", kind: "gate", doneAt: "COMMITTEE_ENDORSED" },
        { who: "You", text: "You choose a date at least 7 days after Gate 1b. You upload the scan of TDW 07 and the Official Receipt.", doneAt: "DATE_PROPOSED" },
        { who: "Coordinator", text: "The Coordinator checks the documents and the ethics approval, then confirms the date and the room.", doneAt: "DEFENSE_SCHEDULED" },
        { who: "You", text: `You hand in ${n.proposal.printedCopies} printed copies 7 days before the defense.`, doneAt: "DEFENSE_HELD", record: "printedCopies" },
        { who: "Committee", text: "Proposal Defense. Each committee member completes TDW 08. The Lead Panel Member records the verdict.", kind: "defense", doneAt: "DEFENSE_HELD" },
        { who: "Coordinator", text: "The Coordinator closes the stage. After your revisions, the committee accepts them and the Coordinator records the Certification.", doneAt: "CLOSED" },
      ],
      forms: forms("TDW_03", "TDW_05", "TDW_06", "TDW_07", "TDW_08"),
    },
    {
      id: "pre-final",
      title: "Pre-Final",
      meta: "Milestone 2 · Chapters 1 to 5",
      activities: [
        { who: "You", text: "You gather the data, upload Chapters 1 to 5 and consult your Adviser.", doneAt: "READY" },
        { who: "You", text: "You run the similarity check and send the manuscript to the IPMO.", kind: "outside", doneAt: "ADVISER_ENDORSED", record: "ipmo" },
        { who: "Adviser", text: "Gate 1a. Your Adviser endorses the manuscript. The IPMO check must pass first.", kind: "gate", doneAt: "ADVISER_ENDORSED" },
        { who: "Committee", text: "The same committee reviews the manuscript. There is no new appointment.", doneAt: "COMMITTEE_ENDORSED" },
        { who: "Committee", text: "Gate 1b. Each committee member endorses. The manuscript locks.", kind: "gate", doneAt: "COMMITTEE_ENDORSED" },
        { who: "You", text: "You choose a date. You upload the scan of TDW 09 and the Official Receipt.", doneAt: "DATE_PROPOSED" },
        { who: "Coordinator", text: "The Coordinator checks the documents, then confirms the date and the room.", doneAt: "DEFENSE_SCHEDULED" },
        { who: "You", text: `You hand in ${n.pre_final.printedCopies} printed copies 7 days before the defense.`, doneAt: "DEFENSE_HELD", record: "printedCopies" },
        { who: "Committee", text: "Pre-Final Defense. Each committee member completes TDW 10. The Lead Panel Member records the verdict.", kind: "defense", doneAt: "DEFENSE_HELD" },
        { who: "Coordinator", text: "The Coordinator closes the stage and lists the revision items.", doneAt: "CLOSED" },
      ],
      forms: forms("TDW_03", "TDW_09", "TDW_10"),
    },
    {
      id: "final",
      title: "Final",
      meta: "Milestone 3 · Revised full manuscript",
      activities: [
        { who: "You", text: "You revise the full manuscript and consult your Adviser. You mark one version Ready.", doneAt: "READY" },
        { who: "Adviser", text: "Gate 1a. Your Adviser endorses the manuscript.", kind: "gate", doneAt: "ADVISER_ENDORSED" },
        { who: "Coordinator", text: `The Coordinator appoints the Final Panel of ${n.final.panelSize} members, with the Panel Chair.`, doneAt: "COMMITTEE_APPOINTED" },
        { who: "Committee", text: "Gate 1b. Each committee member accepts the Pre-Final revisions and endorses. The manuscript locks.", kind: "gate", doneAt: "COMMITTEE_ENDORSED" },
        { who: "You", text: "You choose a date. You upload the scan of TDW 12 and the Official Receipt.", doneAt: "DATE_PROPOSED" },
        { who: "Coordinator", text: "The Coordinator checks the documents, then confirms the date and the room.", doneAt: "DEFENSE_SCHEDULED" },
        { who: "You", text: `You hand in ${n.final.printedCopies} printed copies 7 days before the defense.`, doneAt: "DEFENSE_HELD", record: "printedCopies" },
        { who: "Final Panel", text: "Final Defense. Each Final Panel member completes TDW 13. The Panel Chair records the verdict.", kind: "defense", doneAt: "DEFENSE_HELD" },
        { who: "Coordinator", text: "The Coordinator closes the defense. The manuscript unlocks.", doneAt: "CLOSED" },
      ],
      forms: forms("TDW_03", "TDW_05", "TDW_11", "TDW_12", "TDW_13"),
    },
    {
      id: "clearance",
      title: "Clearance",
      meta: "Milestone 3 · After the Final Defense",
      activities: [
        { who: "You", text: "You revise with the Defense Day comments. Each Panel Member resolves their own threads.", doneAt: "FINAL_APPROVED" },
        { who: "You", text: "You send the manuscript to the IPMO for the similarity check.", kind: "outside", doneAt: "FINAL_APPROVED", record: "ipmo" },
        { who: "Coordinator", text: "The Coordinator endorses the manuscript to the RPO for editing. You revise after the editing.", kind: "outside", doneAt: "FINAL_APPROVED", record: "rpo" },
        { who: "Committee", text: "Gate 2. Each committee member approves the final manuscript. The IPMO and RPO steps must be complete.", kind: "gate", doneAt: "FINAL_APPROVED" },
        { who: "You", text: "You apply for copyright registration.", kind: "outside", doneAt: "CLEARED", record: "copyright" },
        { who: "You", text: "You give the final copy to the Coordinator. The Coordinator checks it against the approved manuscript.", doneAt: "CLEARED", record: "finalCopy" },
        { who: "You", text: "You upload the conference presentation certification.", doneAt: "CLEARED", record: "conference" },
        { who: "You", text: "You upload the journal publication copy or the acceptance.", doneAt: "CLEARED", record: "journal" },
        { who: "Coordinator", text: "The Coordinator verifies each item and records Cleared.", doneAt: "CLEARED" },
      ],
      forms: [],
    },
  ];
}

// The order of the milestone states. A Return sends the milestone back to the start of its step.
const RANK: Record<MilestoneStatus, number> = {
  RETURNED: 0,
  DRAFT: 0,
  READY: 1,
  ADVISER_ENDORSED: 2,
  COMMITTEE_APPOINTED: 3,
  COMMITTEE_ENDORSED: 4,
  DATE_PROPOSED: 5,
  DEFENSE_SCHEDULED: 6,
  DEFENSE_HELD: 7,
  CLOSED: 8,
  CERTIFIED: 9,
  FINAL_APPROVED: 10,
  CLEARED: 11,
};
const STEP_OF: Record<MilestoneCode, number> = { proposal: 0, pre_final: 1, final: 2 };

/**
 * The ticks of each step (UX-P-07a feedback): a step before the current milestone is done; a later step is not; the
 * steps of the current milestone (Final and Clearance share Milestone 3) tick each activity whose `doneAt` status the
 * milestone has reached, or that its record shows (`ProcessRecords`, from existing reads). No one ticks an item by hand.
 */
export function activityTicks(steps: ProcessStep[], code: MilestoneCode, status: MilestoneStatus, records: ProcessRecords = {}): boolean[][] {
  const current = STEP_OF[code];
  return steps.map((step, i) => {
    const sameMilestone = i === current || (code === "final" && i === 3);
    if (!sameMilestone) return step.activities.map(() => i < current);
    // A record of the current milestone decides its item. Without a record, the status rule stays.
    return step.activities.map((a) => (a.record && records[a.record] !== undefined ? records[a.record]! : RANK[status] >= RANK[a.doneAt]));
  });
}

export type ProcessPosition = { current: 1 | 2 | 3 | 4 | null; completed: number[] };

const STEP: Record<MilestoneCode, 1 | 2 | 3> = { proposal: 1, pre_final: 2, final: 3 };

/** The current step and the done steps. The same rule as the S1 stepper: Clearance is current at FINAL_APPROVED. */
export function processPosition(code: MilestoneCode, status: MilestoneStatus): ProcessPosition {
  if (code === "final" && status === "CLEARED") return { current: null, completed: [1, 2, 3, 4] };
  const current = code === "final" && status === "FINAL_APPROVED" ? 4 : STEP[code];
  return { current, completed: Array.from({ length: current - 1 }, (_, i) => i + 1) };
}

/** The endorsement form that the Student brings for the date request of each milestone (migration 0003). */
const ENDORSEMENT_FORM: Record<MilestoneCode, string> = { proposal: "TDW_07", pre_final: "TDW_09", final: "TDW_12" };

/**
 * D-5 (UX-P-07a, UX-031, FR-DOC-01): the S1 Docket form link. While the next action is to choose a date, it is the
 * blank endorsement form of the milestone. At other times the Docket has no form link. No new data.
 */
export function docketFormLink(code: MilestoneCode, nextAction: string | null): { href: string; label: string } | null {
  if (nextAction !== "Choose a date") return null;
  const form = ENDORSEMENT_FORM[code];
  const href = blankFormHref(form);
  return href ? { href, label: `Download form ${form.replace("_", " ")}` } : null;
}
