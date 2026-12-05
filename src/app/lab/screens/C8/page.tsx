// /lab/screens/C8 (Task R7d.18, design/screens/C8.md): the real templates view with mock actions.
// Query: ?state=list|sheet|rubrics|bad-weights|parameters. The live page uses the same view.
import { Suspense } from "react";
import type { TemplateRow } from "@/app/coordinator/templates/rows";
import { LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";
import { C8Demo } from "../../_mock/r7d-demos";

const STATES = ["list", "sheet", "rubrics", "bad-weights", "parameters"] as const;
type State = (typeof STATES)[number];

// The default templates, version 1 (db/migrations/0003 and 0006, FR-TPL-02). The Students and dates are mock data.
const item = (form: string, label: string, signers: string | null, uploader: string, forDate = true) => ({ id: `${form}-${label}`, form, label, signers, uploader, forDate });
const consultation = item("TDW 03", "Consultation and Monitoring Form", "Adviser signs each row", "the Adviser");
const nda = item("TDW 05", "Confidentiality and Non-Disclosure Agreement", "Member and University representative", "the Coordinator");
const receipt = item("Official receipt", "Official Receipt", null, "the Student");
const endorsement = (form: string, label: string) => item(form, label, "Adviser and Panel Members. Program Chair noted. Dean approved.", "the Student");
const sheetItem = (form: string, label: string, signers = "One sheet for each committee member") => item(form, label, signers, "the Coordinator", false);
const ITEMS: Record<TemplateRow["code"], TemplateRow["items"]> = {
  proposal: [
    consultation,
    nda,
    item("TDW 06", "Committee Appointment and Acceptance Form", "Adviser and Panel Members accept. Program Chair recommends. Dean approves.", "the Coordinator"),
    endorsement("TDW 07", "Proposal Defense Endorsement Form"),
    receipt,
    sheetItem("TDW 08", "Proposal Evaluation Sheet"),
    item("Certification", "Certification of Proposal Approval", "Every committee member", "the Student", false),
  ],
  pre_final: [consultation, endorsement("TDW 09", "Pre-Final Defense Endorsement Form"), receipt, sheetItem("TDW 10", "Pre-Final Defense Evaluation Sheet")],
  final: [
    consultation,
    nda,
    item("TDW 11", "Panel on Oral Defense Appointment and Acceptance Form", "Chair and Members accept. Program Chair recommends. Dean approves.", "the Coordinator"),
    endorsement("TDW 12", "Final Defense Endorsement Form"),
    receipt,
    sheetItem("TDW 13", "Final Defense Evaluation Sheet", "One sheet for each Final Panel member"),
    item("Signed final manuscript", "Signed final manuscript", "Panel Members, Adviser, Program Chair and Dean", "the Student", false),
  ],
};
const RUBRIC: [string, string, number][] = [
  ["A1", "Contribution to the field", 10],
  ["A2", "Substance and content", 20],
  ["A3", "Methodology", 20],
  ["A4", "Form and writing style", 10],
  ["B1", "Organization", 10],
  ["B2", "Delivery and oral articulation", 10],
  ["B3", "Mastery of the topic", 20],
];
/** `short` takes percent points off the first indicator, for the state with weights that do not total 100%. */
const template = (code: TemplateRow["code"], name: string, open: number, short = 0): TemplateRow => ({
  code,
  name,
  versionNo: code === "proposal" ? 2 : 1,
  open,
  values: {
    minNoticeDays: 7,
    printedCopiesDueDays: 7,
    panelSizeMasters: code === "final" ? 3 : 2,
    panelSizeDoctoral: code === "final" ? 4 : 3,
    printedCopiesMasters: 5,
    printedCopiesDoctoral: 6,
    reviewerWaitDays: null,
    adviseeLimit: null,
  },
  items: ITEMS[code],
  rubric: code === "pre_final" ? [] : RUBRIC.map(([c, label, weightPct], i) => ({ code: c, label, weightPct: i === 0 ? weightPct - short : weightPct })),
  targets: open === 0 ? [] : [{ milestoneId: `m-${code}`, student: "Bea Santos (mock)", date: "2027-03-01" }],
});

export default function Page(props: PageProps<"/lab/screens/C8">) {
  return (
    <Suspense fallback={null}>
      <Variant {...props} />
    </Suspense>
  );
}

async function Variant({ searchParams }: PageProps<"/lab/screens/C8">) {
  const p = flat(await searchParams);
  const state: State = STATES.includes(p.state as State) ? (p.state as State) : "list";
  const sheet = state === "sheet" ? "proposal" : undefined;
  const tab = state === "parameters" ? "parameters" : state === "rubrics" || state === "bad-weights" ? "rubrics" : "templates";
  const templates = [template("proposal", "Proposal Defense", 3, state === "bad-weights" ? 5 : 0), template("pre_final", "Pre-Final Defense", 1), template("final", "Final Defense and Clearance", 0)];
  const view = <C8Demo key={state} templates={templates} sheet={sheet} tab={tab} />;
  return (
    <>
      <LabHeader title="C8 · Templates (R7d.18)" round="R7d · gate 2 · UX-P-07d2" states={["the list", "the template sheet", "the rubrics", "weights that do not total 100%", "parameters"]} />
      <OptionGroups base="/lab/screens/C8" groups={[{ label: "State", links: STATES.map((s) => ({ label: s, query: `?state=${s}`, current: state === s })) }]} />
      {/* An open sheet covers the page, so it renders once. */}
      {sheet ? view : <ThemeStack>{view}</ThemeStack>}
    </>
  );
}
