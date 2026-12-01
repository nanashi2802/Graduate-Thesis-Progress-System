// What each required document is and how it moves, for the info popover on S3 (FR-DOC-01, BR-18).
// Source: Unified Thesis Process v1.2 §2.5 (milestone forms), §4 (Student steps), Part 7 R7 to R9 and the TDW form
// table. The text describes the paper process; the system records intent only (BR-01).

export type DocumentGuide = {
  /** One or two sentences: what the document is. */
  what: string;
  /** Who uploads the scan. */
  uploads: "You" | "Your Adviser" | "The Coordinator";
  /** The steps, in order. */
  steps: readonly string[];
  /** One last fact: a lock, a deadline or "you do nothing". */
  note?: string;
};

const LOCK = "A scan locks when you upload it. To replace it, you need a Return from the Coordinator.";
const BEFORE_DATE = "The Coordinator confirms your defense date only after this document is verified.";

const endorsement = (defense: string, attach: string): DocumentGuide => ({
  what: `Your Evaluation Committee endorses your manuscript for the ${defense}.`,
  uploads: "You",
  steps: [
    "Pick your defense date on the Schedule page.",
    "Download the form and fill in the defense date.",
    "Get the signatures: your Adviser and the Panel Members, then the Program Chair (noted) and the Dean (approved).",
    `Attach ${attach} to the paper.`,
    "Scan the signed form and upload it here, with the Official Receipt.",
    "The Coordinator checks the scan against the paper, then verifies it or returns it with a reason.",
  ],
  note: LOCK,
});

const evaluation = (what: string): DocumentGuide => ({
  what,
  uploads: "The Coordinator",
  steps: ["On Defense Day, each member completes a sheet in the system and signs the paper.", "The Coordinator uploads the signed sheets and verifies them."],
  note: "You do nothing in the system for this document.",
});

const advisingCopy = (what: string): DocumentGuide => ({
  what: `${what} You keep a copy here for your record.`,
  uploads: "You",
  steps: ["Scan the signed form.", "Upload the scan here."],
  note: "Nobody reviews a copy, and a copy never blocks a step. A copy is write-once.",
});

const GUIDES: Record<string, DocumentGuide> = {
  TDW_01: advisingCopy("Your Adviser endorses your concept paper."),
  TDW_02: advisingCopy("The advising agreement between you and your Adviser."),
  TDW_04: advisingCopy("Your Adviser accepts the appointment as your Adviser."),
  TDW_03: {
    what: "The record of each consultation with your Adviser in this phase. Each phase has its own form.",
    uploads: "Your Adviser",
    steps: [
      "Book and attend consultations on the Schedule page.",
      "After each consultation, your Adviser adds it to the log. You add the topic.",
      "Your Adviser prints the form and signs each row.",
      "Your Adviser uploads the signed scan. The Coordinator verifies it.",
    ],
    note: BEFORE_DATE,
  },
  TDW_05: {
    what: "Each member who reads your manuscript agrees to keep it confidential.",
    uploads: "The Coordinator",
    steps: ["Each member signs the agreement with a University representative.", "The Coordinator uploads the signed scans."],
    note: "You do nothing in the system for this document. The Final Panel signs a new agreement at the Final Defense.",
  },
  TDW_06: {
    what: "The appointment of your Evaluation Committee: your Adviser and the Panel Members.",
    uploads: "The Coordinator",
    steps: [
      "The Dean assigns the committee.",
      "Your Adviser and the Panel Members accept. The Program Chair recommends. The Dean approves.",
      "The Coordinator uploads the signed scan and records the committee.",
    ],
    note: "You do nothing in the system for this document.",
  },
  TDW_07: endorsement("Proposal Defense", "the ethics certification"),
  TDW_08: evaluation("The evaluation of your Proposal Defense. One sheet for each committee member, your Adviser included."),
  TDW_09: endorsement("Pre-Final Defense", "the printed manuscript, the Minutes of the Proposal Defense and the IPMO result"),
  TDW_10: evaluation("The evaluation of your Pre-Final Defense. One sheet for each committee member, your Adviser included. Members write comments for each chapter."),
  TDW_11: {
    what: "The appointment of your Final Panel: the Panel Chair and the Panel Members.",
    uploads: "The Coordinator",
    steps: ["The Panel Chair and the Panel Members accept. The Program Chair recommends. The Dean approves.", "The Coordinator uploads the signed scan and records the panel."],
    note: "You do nothing in the system for this document.",
  },
  TDW_12: endorsement("Final Defense", "the final manuscript and the Minutes of the Pre-Final Defense"),
  TDW_13: evaluation("The evaluation of your Final Defense. One sheet for each Final Panel member. Your Adviser completes no sheet."),
  OR: {
    what: "The official receipt of the fee for this defense, from the registrar. Each defense needs its own receipt.",
    uploads: "You",
    steps: ["Pay the fee at the registrar.", "Scan the receipt and upload it here.", "The Coordinator verifies it."],
    note: `${BEFORE_DATE} ${LOCK}`,
  },
};

/** The guide of a form code (`TDW_07`, `OR`), or null when the code has none. */
export function documentGuide(formCode: string): DocumentGuide | null {
  return GUIDES[formCode.replace(" ", "_")] ?? null;
}
