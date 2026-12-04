// `/coordinator/schedule` (C5) (R7d.14): the date requests and every confirmed defense (FR-DEF-03, FR-DEF-04, BR-09,
// BR-17, UX-028). The R7d loader. It goes live as `page.tsx` at R7d.21, after gate 2.
// The new read is `dateRequest` (D-13). `coordinatorOverview` gives the same age as the C1 queue. The other calls and
// the 4 actions are the old page's. A refused role makes no data call (`pageContext`, issue #58).
import type { DataContext } from "@/server/data/access";
import { dateRequest, listAttempts, printedCopyStatus } from "@/server/data/defense";
import { checkTransition } from "@/server/data/milestones";
import { coordinatorOverview } from "@/server/data/overview";
import { listStudents, type StudentRow } from "@/server/data/students";
import { readinessChecklist } from "@/server/data/tracker";
import { pstDate } from "@/server/notify/time";
import { isLate, LATE_POLICIES } from "@/components/patterns/kpi-strip/late";
import { MILESTONE_LABEL } from "../documents/inbox";
import type { MilestoneCode } from "@/server/domain/milestone";
import { pageContext } from "../_lib/action";
import { checkCopiesAction, confirmDateAction, recordCopiesAction, returnDateAction } from "./actions";
import { blockedReason, freeText, type DateRequestRow, type DefenseRow } from "./rows";
import { ScheduleView } from "./view";

type Entry = { student: StudentRow; milestone: StudentRow["milestones"][number] };
const label = (code: string) => MILESTONE_LABEL[code as MilestoneCode] ?? code;

async function requestRow(ctx: DataContext, e: Entry, ageDays: number | undefined): Promise<DateRequestRow[]> {
  const id = e.milestone.id;
  const request = await dateRequest(ctx, id);
  if (!request) return [];
  const [checklist, decision] = await Promise.all([readinessChecklist(ctx, id), checkTransition(ctx, id, "DEFENSE_SCHEDULED")]);
  return [
    {
      id,
      student: e.student.studentName,
      milestone: label(e.milestone.code),
      proposedDate: request.proposedDate,
      ageDays,
      late: isLate("dates", ageDays ?? null, LATE_POLICIES.A),
      members: request.members.map((m) => ({ name: m.name, free: freeText(m.slot) })),
      checklist: checklist.map((i) => ({ label: i.label, done: i.done })),
      blocked: blockedReason(checklist, decision),
      copiesDueDate: request.copiesDueDate,
      expectedCopies: request.expectedCopies,
      copiesLate: pstDate(new Date()) > request.copiesDueDate,
    },
  ];
}

// UX-028: each confirmed attempt stays here, also after the close, and after a Disapproved defense (FR-DEF-12).
async function defenseRows(ctx: DataContext, e: Entry): Promise<DefenseRow[]> {
  const attempts = (await listAttempts(ctx, e.milestone.id)).map((v) => v.attempt).filter((a) => a.status !== "proposed");
  return Promise.all(
    attempts.map(async (a) => {
      const copies = await printedCopyStatus(ctx, a.id);
      return {
        attemptId: a.id,
        student: e.student.studentName,
        milestone: label(e.milestone.code),
        when: a.scheduledStartAt,
        room: a.roomOrLink,
        status: a.status as DefenseRow["status"],
        copiesDueDate: copies.dueDate,
        expectedCopies: copies.expectedCount,
        receipt: copies.receipt ? { count: copies.receipt.copyCount, receivedOn: pstDate(copies.receipt.receivedAt), result: copies.receipt.matchResult } : null,
        // A closed defense with no receipt record shows its due date only.
        copiesLate: a.status !== "closed" && copies.late,
      };
    }),
  );
}

const time = (d: DefenseRow) => d.when?.getTime() ?? 0;

export default async function Page({ searchParams }: PageProps<"/coordinator/schedule">) {
  const ctx = await pageContext();
  if (!ctx) return null;
  const [students, overview, sp] = await Promise.all([listStudents(ctx), coordinatorOverview(ctx), searchParams]);
  const entries: Entry[] = students.flatMap((student) => student.milestones.map((milestone) => ({ student, milestone })));
  const age = new Map(overview.queue.filter((q) => q.kind === "confirm_date").map((q) => [q.milestoneId, q.daysWaiting]));
  const [requests, defenses] = await Promise.all([
    Promise.all(entries.filter((e) => e.milestone.status === "DATE_PROPOSED").map((e) => requestRow(ctx, e, age.get(e.milestone.id)))),
    Promise.all(entries.map((e) => defenseRows(ctx, e))),
  ]);
  const all = defenses.flat();
  const m = Array.isArray(sp.m) ? sp.m[0] : sp.m;
  return (
    <ScheduleView
      base="/coordinator/schedule"
      defenseBase="/coordinator/defense"
      requests={requests.flat().sort((a, b) => (b.ageDays ?? 0) - (a.ageDays ?? 0))}
      selected={m ?? null}
      // Open defenses first, the next date first. Then the closed ones, the newest first.
      defenses={[...all.filter((d) => d.status !== "closed").sort((a, b) => time(a) - time(b)), ...all.filter((d) => d.status === "closed").sort((a, b) => time(b) - time(a))]}
      onConfirm={confirmDateAction}
      onReturn={returnDateAction}
      onRecordCopies={recordCopiesAction}
      onCheckCopies={checkCopiesAction}
    />
  );
}
