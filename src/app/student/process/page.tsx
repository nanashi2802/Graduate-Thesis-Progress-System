// `/student/process` (PROCESS) (R7a.10): the same page with the checklist ticks (UX-P-07a feedback).
// Owner, 28 Nov 2026: "no manual tick for anyone". The ticks
// come from the milestone status and from records the Coordinator already makes, read with existing functions and their
// own access checks: the outside statuses (in `studentTracker`), the printed-copy receipt (`printedCopyStatus`) and
// the clearance items (`clearanceView`). D-6 (UX-P-07a): the counts come from the thesis template (`processCounts`).
import { loadStudentTracker } from "@/app/_lib/dashboards";
import { blankFormHref } from "@/lib/forms";
import { getRoleState } from "@/server/auth/session";
import { clearanceView } from "@/server/data/clearance";
import { getDb } from "@/server/data/db";
import { printedCopyStatus } from "@/server/data/defense";
import { readableMilestones } from "@/server/data/documents";
import { processCounts } from "@/server/data/templates";
import { processPosition, type ProcessRecords } from "./steps";
import { ProcessEmptyView, ProcessView } from "./view";

// Every form on this page is a TDW form with a blank file, so the link is never null here.
const formHref = (code: string) => blankFormHref(code) ?? "/forms";

export default async function Page() {
  const state = await getRoleState("student");
  if (state.status !== "ok") return null; // The portal layout already blocks this case.
  const ctx = { db: getDb(), actor: state.actor };
  const t = await loadStudentTracker(ctx.db, ctx.actor);
  if (!t) return <ProcessEmptyView />;

  const cleared = t.current.code === "final" && (t.current.status === "FINAL_APPROVED" || t.current.status === "CLEARED");
  // Issue #97: after the tracker, these reads do not depend on each other. Each one keeps its own access check (NFR-01).
  const [counts, copies, clearance] = await Promise.all([
    readableMilestones(ctx).then(([first]) => (first ? processCounts(ctx, first.thesisId) : undefined)),
    t.defense ? printedCopyStatus(ctx, t.defense.attemptId) : null,
    cleared ? clearanceView(ctx, t.current.milestoneId) : null,
  ]);

  const records: ProcessRecords = {};
  if (t.current.code !== "proposal") records.ipmo = t.outside.ipmo === "PASSED";
  if (copies) records.printedCopies = copies.receipt !== null;
  if (t.current.code === "final") {
    records.rpo = t.outside.rpo === "DONE";
    records.copyright = t.outside.copyright === "REGISTERED";
    if (clearance) {
      const done = (kind: string) => clearance.rows.find((r) => r.kind === kind)?.done ?? false;
      records.finalCopy = done("final_copy");
      records.conference = done("conference_cert");
      records.journal = done("journal_pub");
    }
  }
  return (
    <ProcessView
      degreeLevel={t.identity.degreeLevel}
      position={processPosition(t.current.code, t.current.status)}
      status={t.current.status}
      records={records}
      counts={counts}
      formHref={formHref}
    />
  );
}
