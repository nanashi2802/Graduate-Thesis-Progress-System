// `/student/clearance` (S6) for R7a.10: the exit checklist of the Final milestone (FR-CLR-01, FR-CLR-02, FR-CLR-04).
// It is not a route file (Next.js reads only page.tsx); R7a.10 renames it. Reads: `clearanceView` (with D-2: the
// evidence state and the Return reason) and `studentTracker` (existing) for the identity line and the outside values.
import { getRoleState } from "@/server/auth/session";
import { clearanceView } from "@/server/data/clearance";
import { getDb } from "@/server/data/db";
import { readableMilestones } from "@/server/data/documents";
import { studentTracker } from "@/server/data/tracker";
import { ClearanceView, type ClearanceItemView } from "./view";

const OUTSIDE = ["ipmo", "rpo", "copyright"] as const;

export default async function Page() {
  const state = await getRoleState("student");
  if (state.status !== "ok") return null; // The portal layout already blocks this case.
  const ctx = { db: getDb(), actor: state.actor };
  const final = (await readableMilestones(ctx)).find((m) => m.code === "final");
  const view = final ? await clearanceView(ctx, final.id) : null;
  const t = await studentTracker(ctx);

  const items: ClearanceItemView[] = (view?.rows ?? []).map((r) => {
    const outside = (OUTSIDE as readonly string[]).includes(r.kind) && t ? (r.kind as (typeof OUTSIDE)[number]) : null;
    return {
      kind: r.kind,
      label: r.label,
      done: r.done,
      stamp: r.evidence
        ? { kind: "document", form: r.evidence.formCode, state: r.done ? "verified" : r.evidence.state }
        : outside && t
          ? { kind: "outside", outside, value: t.outside[outside] }
          : { kind: "status", tone: r.done ? "done" : "neutral", label: r.done ? "Done" : "Open" },
      evidence: r.evidence ? { state: r.evidence.state, returnReason: r.evidence.returnReason } : null,
    };
  });

  return (
    <ClearanceView
      identity={t ? { title: t.identity.title ?? "Your thesis", degreeLevel: t.identity.degreeLevel } : null}
      open={view !== null}
      cleared={view?.status === "CLEARED"}
      items={items}
      documentsHref="/student/documents"
    />
  );
}
