// /lab/screens/C7 (Task R7d.16, design/screens/C7.md): the real clearance view with mock actions and fake scans.
// Query: ?state=first-day|list|items|return|ready|cleared, plus the view's own ?item=. The live page keeps its old
// markup until gate 2 (R7d.21).
import { Suspense } from "react";
import type { ClearanceDetail, EvidenceRow, StudentLine } from "@/app/coordinator/clearance/rows";
import { LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";
import { C7Demo } from "../../_mock/r7d-demos";

const STATES = ["first-day", "list", "items", "return", "ready", "cleared"] as const;
type State = (typeof STATES)[number];

const STUDENTS: StudentLine[] = [
  { thesisId: "t1", name: "Dino Aquino (mock)", done: 3, total: 7, ageDays: 8, late: true, cleared: false },
  { thesisId: "t2", name: "Gio Tan (mock)", done: 6, total: 7, ageDays: 2, late: false, cleared: false },
  { thesisId: "t3", name: "Ana Reyes (mock)", done: 7, total: 7, late: false, cleared: true },
];
const file = (kind: string, form: string) => ({ id: `f-${kind}`, name: `${form} Dino Aquino (mock) v1.pdf`, uploadedAt: new Date("2027-05-01T01:00:00Z"), by: "Dino Aquino (mock)", sha256: "9f2c".repeat(15) + "a71e" });
const EVIDENCE: EvidenceRow[] = [
  { kind: "final_copy", label: "Final copy received and matched to the approved manuscript", documentId: "d1", form: "Final copy", state: "locked_as_submitted", returnReason: null, itemDone: false, file: file("final_copy", "Final copy") },
  { kind: "conference_cert", label: "Conference presentation certification", documentId: "d2", form: "Conference certification", state: "returned", returnReason: "The certificate has no date.", itemDone: false, file: file("conference_cert", "Conference certification") },
  { kind: "journal_pub", label: "Journal publication copy or acceptance", documentId: null, form: "Journal publication", state: "not_started", returnReason: null, itemDone: false, file: null },
];

export default function Page(props: PageProps<"/lab/screens/C7">) {
  return (
    <Suspense fallback={null}>
      <Variant {...props} />
    </Suspense>
  );
}

async function Variant({ searchParams }: PageProps<"/lab/screens/C7">) {
  const p = flat(await searchParams);
  const state: State = STATES.includes(p.state as State) ? (p.state as State) : "items";
  const done = state === "ready" || state === "cleared";
  const detail: ClearanceDetail = {
    thesisId: "t1",
    student: "Dino Aquino (mock)",
    milestoneId: "m3",
    cleared: state === "cleared",
    offices: [
      { kind: "ipmo", value: "PASSED" },
      { kind: "rpo", value: done ? "DONE" : "UNDER_EDITING" },
      { kind: "copyright", value: done ? "REGISTERED" : "APPLIED" },
    ],
    gate2Done: true,
    evidence: done ? EVIDENCE.map((e) => ({ ...e, itemDone: true, state: "verified" as const, returnReason: null, documentId: e.documentId ?? "d3", file: e.file ?? file(e.kind, e.form) })) : EVIDENCE,
    verifyBlocked: null,
    closeBlocked: done ? null : "A clearance item is incomplete.",
  };
  return (
    <>
      <LabHeader title="C7 · Clearance (R7d.16)" round="R7d · gate 2 · UX-P-07d2" states={["first day", "the Student list", "the items", "writing a Return", "ready to record", "cleared"]} />
      <OptionGroups base="/lab/screens/C7" groups={[{ label: "State", links: STATES.map((s) => ({ label: s, query: `?state=${s}`, current: state === s })) }]} />
      <ThemeStack>
        <C7Demo
          base="/lab/screens/C7"
          students={state === "first-day" ? [] : STUDENTS}
          detail={state === "first-day" || state === "list" ? null : detail}
          selected={p.item ?? null}
          initialReturn={state === "return"}
        />
      </ThemeStack>
    </>
  );
}
