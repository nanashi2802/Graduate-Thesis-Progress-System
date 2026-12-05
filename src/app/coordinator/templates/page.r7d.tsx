// `/coordinator/templates` (C8) (R7d.18): templates, parameters and target dates (FR-TPL-01 to FR-TPL-05). The R7d
// loader. It goes live as `page.tsx` at R7d.21, after gate 2.
// `listTemplates`, `listStudents` and the 2 actions are the old page's. A refused role makes no data call (issue #58).
import { formLabel } from "@/components/patterns/status/labels";
import { listStudents } from "@/server/data/students";
import { listTemplates } from "@/server/data/templates";
import type { UserRole } from "@/server/data/schema";
import { pageContext } from "../_lib/action";
import { saveTemplateAction, setTargetDateAction } from "./actions";
import type { TemplateRow } from "./rows";
import { TemplatesView } from "./view";

const UPLOADER: Record<UserRole, string> = { student: "the Student", adviser: "the Adviser", panel_member: "a Panel Member", coordinator: "the Coordinator" };
const DONE = new Set(["CERTIFIED", "CLOSED", "CLEARED"]);

export default async function Page() {
  const ctx = await pageContext();
  if (!ctx) return null;
  const [templates, students] = await Promise.all([listTemplates(ctx), listStudents(ctx)]);
  const rows: TemplateRow[] = templates.map((t) => {
    const targets = students.flatMap((s) =>
      s.milestones.filter((m) => m.code === t.code && !DONE.has(m.status)).map((m) => ({ milestoneId: m.id, student: s.studentName, date: m.targetDate })),
    );
    const v = t.version;
    return {
      code: t.code,
      name: t.name,
      versionNo: v.versionNo,
      open: targets.length,
      values: {
        minNoticeDays: v.minNoticeDays,
        printedCopiesDueDays: v.printedCopiesDueDays,
        panelSizeMasters: v.panelSizeMasters,
        panelSizeDoctoral: v.panelSizeDoctoral,
        printedCopiesMasters: v.printedCopiesMasters,
        printedCopiesDoctoral: v.printedCopiesDoctoral,
        reviewerWaitDays: v.reviewerWaitDays,
        adviseeLimit: v.adviseeLimit,
      },
      items: t.items.map((i) => ({
        id: i.id,
        form: formLabel(i.formCode),
        label: i.label,
        signers: i.paperSigners,
        uploader: UPLOADER[i.uploaderRole],
        forDate: i.neededForDateConfirmation,
      })),
      rubric: t.rubric.map((r) => ({ code: r.code, label: r.label, weightPct: r.weightPct })),
      targets,
    };
  });
  return <TemplatesView templates={rows} onSave={saveTemplateAction} onTarget={setTargetDateAction} />;
}
