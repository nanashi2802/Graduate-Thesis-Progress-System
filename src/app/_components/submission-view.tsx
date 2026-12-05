// The shared submission view (SV) on its 4 routes (R7d.19, FR-SUB-01 to FR-SUB-05). The R7d loader, live since
// R7d.21 (gate 2 approved 5 Dec 2026). `submissionView` checks the access (BR-08, NFR-01) and gives the
// identity line and the gate actors (D-14). The manuscript is the locked commit on the existing signed link (FR-SUB-03).
// It supersedes AD-B-025 for this screen: design/screens/SV.md asks for the viewer.
import { signOut } from "@/app/(auth)/login/actions";
import { AccessDeniedPage, RECORD_REASON } from "@/components/patterns/access-denied";
import { PdfPane } from "@/app/_components/pdf-pane";
import { EmptyState } from "@/components/patterns/empty-state";
import { milestoneStatusView } from "@/components/status";
import { getSessionState, PORTAL } from "@/server/auth/session";
import { AccessDeniedError, type DataContext } from "@/server/data/access";
import { InputProblem } from "@/server/data/coordinator";
import { getDb } from "@/server/data/db";
import { submissionView } from "@/server/data/submission-view";
import { SubmissionClosed, SubmissionRecord, type SubmissionRecordProps } from "./submission/view";

const NAME = { proposal: "Proposal", pre_final: "Pre-Final", final: "Final" } as const;
const OWN_PR = { student: "/student/pr", adviser: "/adviser/pr", panel_member: "/panel/pr" } as const;
const DESIGNATION: Record<string, string> = { lead_panel_member: "Lead Panel Member", panel_chair: "Panel Chair" };

export async function SubmissionViewScreen({ milestoneId }: { milestoneId: string }) {
  const state = await getSessionState();
  if (state.status !== "ok") return null; // The portal layout already blocks this case.
  const ctx: DataContext = { db: getDb(), actor: state.actor };
  const role = ctx.actor.role;

  let v: Awaited<ReturnType<typeof submissionView>>;
  try {
    v = await submissionView(ctx, milestoneId);
  } catch (e) {
    if (e instanceof AccessDeniedError)
      return <AccessDeniedPage homeHref={PORTAL[role]} signOutAction={signOut} reason={role === "panel_member" ? RECORD_REASON.panelRecord : RECORD_REASON.record} />;
    if (e instanceof InputProblem)
      return (
        <div className="mx-auto max-w-[960px]">
          <EmptyState title="This record was not found." body="Go back to your dashboard and open it from there." />
        </div>
      );
    throw e;
  }
  if (!v.open) return <SubmissionClosed milestone={NAME[v.milestone]} reason={v.reason} />;

  const documents: SubmissionRecordProps["documents"] = v.checklist.flatMap((d) =>
    d.records.length === 0
      ? [{ id: d.requiredItemId, form: d.formCode, label: d.label, state: "not_started" as const }]
      : d.records.map((r, i) => ({ id: `${d.requiredItemId}:${i}`, form: d.formCode, label: d.label, state: r.state })),
  );
  const commit = v.lockedCommit;
  return (
    <SubmissionRecord
      role={role}
      milestone={NAME[v.milestone]}
      status={milestoneStatusView(v.status, v.milestone)}
      identity={{
        title: v.identity.title,
        student: v.identity.studentName,
        degreeLevel: v.identity.degreeLevel,
        committee: v.identity.committee.map((m) => (DESIGNATION[m.designation] ? `${m.name} (${DESIGNATION[m.designation]})` : m.name)),
      }}
      thesisId={v.thesisId}
      lockedOrdinal={commit?.ordinal ?? null}
      manuscript={commit ? <PdfPane commitId={commit.id} role={role} /> : undefined}
      workspaceHref={role === "coordinator" || !v.prId ? null : `${OWN_PR[role]}/${v.prId}${commit ? `?commit=${commit.ordinal}` : ""}`}
      gates={v.gates}
      documents={documents}
      defense={v.defense ? { when: v.defense.scheduledStartAt, room: v.defense.roomOrLink } : null}
      threads={v.threads}
      documentComments={v.documentComments}
      minutes={v.minutes ? { body: v.minutes.body, issuedAt: v.minutes.issuedAt } : null}
    />
  );
}
