// `/coordinator/committees` (C3) (R7d.17): the appointment board (FR-CMT-01 to FR-CMT-04, FR-TRK-06, BR-18). The R7d
// loader, live since R7d.21 (gate 2 approved 5 Dec 2026).
// `listStudents`, `appointmentBoard` and `deliverables` are the old page's calls. `processCounts` (R7a D-6) gives the
// panel size at the degree level. A refused role makes no data call (`pageContext`, issue #58).
import type { DataContext } from "@/server/data/access";
import { appointmentBoard, type AppointmentBoard } from "@/server/data/committees";
import { deliverables } from "@/server/data/documents";
import { listStudents, type StudentRow } from "@/server/data/students";
import { processCounts } from "@/server/data/templates";
import { committeeKindFor } from "@/server/domain/committee";
import { documentStateView } from "@/components/status";
import { pageContext } from "../_lib/action";
import { advanceMilestoneAction, linkAppointmentAction, linkNdaAction, markAppointedAction, proposeSeatAction, seatAnswerAction } from "./actions";
import type { CommitteeRow, PoolMember, RecordOption } from "./rows";
import { CommitteesView } from "./view";

const NOT_YET = new Set(["DRAFT", "READY"]);
const BEFORE_GATE_1A = "Allowed after Gate 1a (the Adviser endorsement).";

async function studentRows(ctx: DataContext, s: StudentRow): Promise<{ rows: CommitteeRow[]; pool: AppointmentBoard["pool"] }> {
  // Milestone 2 has no appointment (FR-CMT-01).
  const milestones = s.milestones.filter((m) => (m.code === "proposal" || m.code === "final") && !NOT_YET.has(m.status));
  if (milestones.length === 0) return { rows: [], pool: [] };
  const [board, counts] = await Promise.all([appointmentBoard(ctx, s.thesisId), processCounts(ctx, s.thesisId)]);
  const rows = await Promise.all(
    milestones.map(async (m): Promise<CommitteeRow | null> => {
      const code = m.code as "proposal" | "final";
      const c = board.committees.find((x) => x.kind === committeeKindFor(code));
      const advanced = c ? c.milestoneAdvanced : m.status !== "ADVISER_ENDORSED";
      // A milestone that moved on with no committee on record has nothing to show.
      if (!c && advanced) return null;
      const items = advanced ? [] : await deliverables(ctx, m.id);
      const records = items.flatMap((d) => d.records.map((r) => ({ ...r, formCode: d.formCode })));
      const itemOf = (formCode: string) => items.find((d) => d.formCode === formCode)?.requiredItemId;
      const formItem = itemOf(code === "proposal" ? "TDW_06" : "TDW_11");
      const ndaItem = itemOf("TDW_05");
      const options = (formCode: "TDW_05" | "TDW_06" | "TDW_11", subject?: string): RecordOption[] =>
        records
          .filter((r) => r.formCode === formCode && r.state !== "not_started" && r.state !== "prepared" && (subject === undefined || r.subjectUserId === subject))
          .map((r) => ({ id: r.id, label: `${formCode.replace("_", " ")} · ${documentStateView(r.state).label}` }));
      return {
        id: m.id,
        thesisId: s.thesisId,
        student: s.studentName,
        adviser: board.adviser.fullName,
        milestone: code,
        committeeId: c?.id ?? null,
        // FR §3: at the Final the Panel Chair is one seat more than the template size (AD-B-017).
        required: counts[code].panelSize + (code === "final" ? 1 : 0),
        seats: (c?.seats ?? []).map((seat) => ({
          id: seat.id,
          memberUserId: seat.memberUserId,
          name: seat.fullName,
          designation: seat.designation,
          status: seat.status,
          ndaLinked: seat.ndaLinked,
          ndaOptions: options("TDW_05", seat.memberUserId),
        })),
        formLinked: c?.appointmentFormLinked ?? false,
        formOptions: options(code === "proposal" ? "TDW_06" : "TDW_11"),
        uploadItems: formItem && ndaItem ? { form: formItem, nda: ndaItem } : null,
        appointed: c?.appointed ?? false,
        advanced,
        appointBlocked: c ? c.appointBlockedReason : "Propose the seats first.",
        advanceBlocked: c?.advanceBlockedReason ?? null,
        proposeBlocked: m.status !== "ADVISER_ENDORSED" ? BEFORE_GATE_1A : c?.appointed ? "The committee is already appointed." : null,
        adviserFlag: board.adviser.adviseeLimitFlag ? `${board.adviser.fullName} advises ${board.adviser.activeAdvisees} active Students, over the advisee limit.` : null,
      };
    }),
  );
  return { rows: rows.filter((r) => r !== null), pool: board.pool };
}

export default async function Page({ searchParams }: PageProps<"/coordinator/committees">) {
  const ctx = await pageContext();
  if (!ctx) return null;
  const [students, sp] = await Promise.all([listStudents(ctx), searchParams]);
  const boards = await Promise.all(students.map((s) => studentRows(ctx, s)));
  const pool: PoolMember[] = (boards.find((b) => b.pool.length > 0)?.pool ?? []).map((p) => ({ id: p.userId, name: p.fullName, seats: p.activeSeats, freeSlots: p.freeDefenseSlots }));
  return (
    <CommitteesView
      rows={boards.flatMap((b) => b.rows)}
      pool={pool}
      selected={(Array.isArray(sp.thesis) ? sp.thesis[0] : sp.thesis) ?? null}
      onPropose={proposeSeatAction}
      onAnswer={seatAnswerAction}
      onLinkAppointment={linkAppointmentAction}
      onLinkNda={linkNdaAction}
      onAppoint={markAppointedAction}
      onAdvance={advanceMilestoneAction}
    />
  );
}
