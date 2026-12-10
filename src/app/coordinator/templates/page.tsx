// `/coordinator/templates` (C8) (R7d.18): templates, parameters and target dates (FR-TPL-01 to FR-TPL-05). The R7d
// loader, live since R7d.21 (gate 2 approved 5 Dec 2026).
// `listTemplates`, `listStudents` and the 2 actions are the old page's. A refused role makes no data call (issue #58).
import { formLabel } from "@/components/patterns/status/labels";
import { formatPhtDate } from "@/lib/date";
import { listBlankForms } from "@/server/data/blank-forms";
import { listStudents } from "@/server/data/students";
import { listTemplates } from "@/server/data/templates";
import type { UserRole } from "@/server/data/schema";
import { pageContext } from "../_lib/action";
import { confirmBlankFormAction, requestBlankFormAction, saveTemplateAction, setTargetDateAction } from "./actions";
import type { TemplateRow } from "./rows";
import { TemplatesView, type BlankFormViewRow } from "./view";

const UPLOADER: Record<UserRole, string> = { student: "the Student", adviser: "the Adviser", panel_member: "a Panel Member", coordinator: "the Coordinator" };
const DONE = new Set(["CERTIFIED", "CLOSED", "CLEARED"]);

export default async function Page() {
  const ctx = await pageContext();
  if (!ctx) return null;
  const [templates, students, blankForms] = await Promise.all([listTemplates(ctx), listStudents(ctx), listBlankForms(ctx)]);
  // Issue #139: the newest upload of each form, or the original `.doc` in public/forms.
  const forms: BlankFormViewRow[] = blankForms.map((f) => ({
    code: f.formCode,
    name: formLabel(f.formCode),
    file: f.uploadedAt ? `Uploaded (.${f.mimeType === "application/msword" ? "doc" : "docx"})` : "Original (.doc)",
    updated: f.uploadedAt ? `${formatPhtDate(f.uploadedAt)} by ${f.uploadedBy}` : "Original",
    uploaded: f.uploadedAt !== null,
  }));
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
  return (
    <TemplatesView
      templates={rows}
      onSave={saveTemplateAction}
      onTarget={setTargetDateAction}
      forms={{ rows: forms, onRequest: requestBlankFormAction, onConfirm: confirmBlankFormAction }}
    />
  );
}
