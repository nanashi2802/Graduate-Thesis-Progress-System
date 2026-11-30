// /lab/screens/S6 (Task R7a.7): the real S6 view (src/app/student/clearance/view.tsx) with mock props.
// Query: ?state=closed|open|cleared. Data addition D-2 (approved 28 Nov 2026): the evidence stamp and the Return reason.
// R7a-c A: an item that needs evidence links to S3. The live page keeps its old markup until gate UX-P-07a.
import { Suspense } from "react";
import { ClearanceView, type ClearanceItemView } from "@/app/student/clearance/view";
import { PageLoadingBlocks } from "@/components/patterns/loading";
import { Demo, LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";

const STATES = ["closed", "open", "cleared"] as const;
type State = (typeof STATES)[number];

export default function Page(props: PageProps<"/lab/screens/S6">) {
  return (
    <Suspense fallback={<PageLoadingBlocks kind="clearance" label="Loading the lab page" />}>
      <Variant {...props} />
    </Suspense>
  );
}

const OPEN: ClearanceItemView[] = [
  { kind: "ipmo", label: "IPMO check passed", done: true, stamp: { kind: "outside", outside: "ipmo", value: "PASSED" }, evidence: null },
  { kind: "rpo", label: "RPO editing done", done: false, stamp: { kind: "outside", outside: "rpo", value: "UNDER_REVIEW" }, evidence: null },
  { kind: "gate_2", label: "Gate 2 approved by the Final Panel", done: true, stamp: { kind: "status", tone: "done", label: "Done" }, evidence: null },
  { kind: "copyright", label: "Copyright registered", done: false, stamp: { kind: "outside", outside: "copyright", value: "NOT_SUBMITTED" }, evidence: null },
  { kind: "final_copy", label: "Final copy received and matched to the approved manuscript", done: false, stamp: { kind: "document", form: "FINAL_COPY", state: "locked_as_submitted" }, evidence: { state: "locked_as_submitted", returnReason: null } },
  { kind: "conference_cert", label: "Conference presentation certification", done: false, stamp: { kind: "document", form: "CONFERENCE_CERT", state: "returned" }, evidence: { state: "returned", returnReason: "The certificate has no date. Ask the conference office for a dated copy." } },
  { kind: "journal_pub", label: "Journal publication copy or acceptance", done: false, stamp: { kind: "document", form: "JOURNAL_PUB", state: "not_started" }, evidence: { state: "not_started", returnReason: null } },
];

async function Variant({ searchParams }: PageProps<"/lab/screens/S6">) {
  const q = flat(await searchParams);
  const state: State = STATES.includes(q.state as State) ? (q.state as State) : "open";
  const items =
    state === "cleared"
      ? OPEN.map((i) => ({
          ...i,
          done: true,
          stamp: i.stamp.kind === "document" ? { ...i.stamp, state: "verified" as const } : i.stamp.kind === "status" ? i.stamp : { ...i.stamp, value: i.kind === "rpo" ? ("DONE" as const) : i.kind === "copyright" ? ("REGISTERED" as const) : i.stamp.value },
          evidence: i.evidence ? { state: "verified" as const, returnReason: null } : null,
        }))
      : OPEN;
  return (
    <>
      <LabHeader title="S6 · Clearance (R7a.7)" round="R7a · UX-P-07a" states={["before Milestone 3", "open (outside chips, evidence stamps, a Return reason)", "cleared", "loading"]} />
      <OptionGroups base="/lab/screens/S6" groups={[{ label: "State", links: STATES.map((s) => ({ label: s, query: `?state=${s}`, current: state === s })) }]} />
      <ThemeStack>
        <div className="mx-auto w-full max-w-[960px]">
          <ClearanceView
            identity={{ title: "Latency-aware task scheduling for campus edge networks", degreeLevel: "doctoral" }}
            open={state !== "closed"}
            cleared={state === "cleared"}
            items={state === "closed" ? [] : items}
            documentsHref="/lab/screens/S3?state=final"
          />
        </div>
      </ThemeStack>
      <div className="mt-6">
        <ThemeStack>
          <Demo title="Loading: the S6 preset (R7a.7)">
            <div className="w-full max-w-[960px]">
              <PageLoadingBlocks kind="clearance" label="Loading the clearance items" />
            </div>
          </Demo>
        </ThemeStack>
      </div>
    </>
  );
}
