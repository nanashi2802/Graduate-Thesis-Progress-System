// The data of the C3 screen as the view shows it (R7d.17, design/screens/C3.md). Plain data and pure functions: the
// server loader and the tests call them. Nothing here reads the database.
export type Designation = "none" | "lead_panel_member" | "panel_chair";

export type SeatRow = {
  id: string;
  /** The member: the subject of the NDA upload (FR-CMT-04). */
  memberUserId: string;
  name: string;
  designation: Designation;
  status: "proposed" | "accepted" | "declined";
  ndaLinked: boolean;
  /** The scanned TDW 05 records of this member that can be linked. */
  ndaOptions: RecordOption[];
};

export type RecordOption = { id: string; label: string };
export type PoolMember = { id: string; name: string; seats: number; freeSlots: number };

export type CommitteeRow = {
  /** The milestone id: one committee for each. */
  id: string;
  thesisId: string;
  student: string;
  adviser: string;
  milestone: "proposal" | "final";
  /** Null until the first seat is proposed. */
  committeeId: string | null;
  /** The seats at the size for the degree level (FR-CMT-01). */
  required: number;
  seats: SeatRow[];
  formLinked: boolean;
  formOptions: RecordOption[];
  /** The template items of the appointment form and the NDA, for the Coordinator's upload. Null when the row is history. */
  uploadItems: { form: string; nda: string } | null;
  appointed: boolean;
  /** The milestone moved past the appointment: the row is history. */
  advanced: boolean;
  /** Why "Mark appointed" is not possible now (BR-18). */
  appointBlocked: string | null;
  advanceBlocked: string | null;
  proposeBlocked: string | null;
  /** The advisee-limit flag of the Adviser, only when the C8 parameter is on (FR-TRK-06). It never blocks (BR-17). */
  adviserFlag: string | null;
};

export const activeSeats = (r: CommitteeRow) => r.seats.filter((s) => s.status !== "declined").length;

/** A declined seat stays as history. It asks for a replacement while the committee is short. */
export const needsReplacement = (r: CommitteeRow) => r.seats.some((s) => s.status === "declined") && activeSeats(r) < r.required;

export function paperText(r: CommitteeRow): string {
  if (r.appointed) return "Appointed";
  if (!r.formLinked) return "Form not linked";
  const active = r.seats.filter((s) => s.status !== "declined");
  return `Form linked · NDA ${active.filter((s) => s.ndaLinked).length} of ${active.length}`;
}
