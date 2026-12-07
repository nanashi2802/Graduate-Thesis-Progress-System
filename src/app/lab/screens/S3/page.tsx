// /lab/screens/S3 (Task R7a.4): the real S3 view (src/app/student/documents/view.tsx) with mock props and a mock uploader.
// Query: ?state=first-day|working|final (Milestone 3 with the clearance evidence rows), ?d3=1 (gap D-3, approved: the Return reason and the History tab).
// The live page keeps its old markup until gate UX-P-07a.
import { Suspense } from "react";
import { DocumentsView, type DocRow } from "@/app/student/documents/view";
import { PageLoadingBlocks } from "@/components/patterns/loading";
import { Button } from "@/components/ui/button";
import { Demo, LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";

export default function Page(props: PageProps<"/lab/screens/S3">) {
  return (
    <Suspense fallback={<PageLoadingBlocks kind="documents" label="Loading the lab page" />}>
      <Variant {...props} />
    </Suspense>
  );
}

const row = (id: string, formCode: string, label: string, over: Partial<DocRow> = {}): DocRow => ({
  id,
  formCode,
  label,
  state: "not_started",
  paperSigners: null,
  downloadHref: `/forms/${formCode.replace("_", "-")}.doc`,
  upload: { kind: "student" },
  returnReason: null,
  ...over,
});

async function Variant({ searchParams }: PageProps<"/lab/screens/S3">) {
  const q = flat(await searchParams);
  const final = q.state === "final";
  const working = q.state !== "first-day";
  const d3 = q.d3 === "1";
  const query = (patch: Record<string, string | undefined>) => {
    const next = { state: final ? "final" : working ? undefined : "first-day", d3: d3 ? "1" : undefined, ...patch };
    const s = Object.entries(next)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => `${k}=${v}`)
      .join("&");
    return s ? `?${s}` : "";
  };
  const firstDay: DocRow[] = [
    row("i1", "TDW_03", "Consultation Log", { paperSigners: "The Adviser signs each row." }),
    row("i2", "TDW_05", "Non-Disclosure Agreement", { upload: { kind: "other", who: "Coordinator" } }),
    row("i3", "TDW_06", "Appointment of the Evaluation Committee", { upload: { kind: "other", who: "Coordinator" } }),
    row("i4", "TDW_07", "Request for Proposal Defense"),
    row("i5", "TDW_08", "Proposal Defense Evaluation Sheet", { upload: { kind: "other", who: "Coordinator" }, paperSigners: "One sheet for each member." }),
  ];
  // Milestone 3: the evidence rows come from migration 0009 (FR-CLR-02). The Student uploads one scan for each.
  const finalRows: DocRow[] = [
    row("f1", "TDW_03", "Consultation and Monitoring Form", { state: "verified", upload: { kind: "other", who: "Adviser" } }),
    row("f2", "TDW_11", "Panel on Oral Defense Appointment and Acceptance Form", { state: "verified", upload: { kind: "other", who: "Coordinator" } }),
    row("f3", "TDW_12", "Final Defense Endorsement Form", { state: "verified" }),
    row("f4", "FINAL_COPY", "Final copy for the library", { state: "locked_as_submitted", downloadHref: null }),
    row("f5", "CONFERENCE_CERT", "Conference presentation certification", { state: "returned", downloadHref: null, returnReason: d3 ? "The certificate has no date. Ask the conference office for a dated copy." : null }),
    row("f6", "JOURNAL_PUB", "Journal publication copy or acceptance", { downloadHref: null }),
  ];
  const rows = final
    ? finalRows
    : working
    ? [
        { ...firstDay[0]!, state: "locked_as_submitted" as const },
        { ...firstDay[1]!, state: "verified" as const },
        { ...firstDay[2]!, state: "locked_as_submitted" as const },
        { ...firstDay[3]!, state: "returned" as const, returnReason: d3 ? "The Adviser's signature is missing on page 2. Sign it and scan the whole form again." : null },
        firstDay[4]!,
      ]
    : firstDay;
  return (
    <>
      <LabHeader title="S3 · Documents (R7a.4)" round="R7a · UX-P-07a" states={["first day", "working (Verified, locked, Returned)", "completed milestones", "advising forms", "gap D-3 (Return reason, History tab)", "loading"]} />
      <OptionGroups
        base="/lab/screens/S3"
        groups={[
          {
            label: "State",
            links: [
              { label: "First day", query: query({ state: "first-day" }), current: !working },
              { label: "Working", query: query({ state: undefined }), current: working && !final },
              { label: "Final (clearance evidence)", query: query({ state: "final" }), current: final },
            ],
          },
          {
            label: "Gap D-3",
            note: "Approved (D-3). The live page shows the Return reason and the History tab, with one documentHistory read for each record.",
            links: [
              { label: "Without (live)", query: query({ d3: undefined }), current: !d3 },
              { label: "With (mock)", query: query({ d3: "1" }), current: d3 },
            ],
          },
        ]}
      />
      <ThemeStack>
        <div className="mx-auto w-full max-w-[960px]">
          <DocumentsView
            identity={{ title: "Latency-aware task scheduling for campus edge networks", degreeLevel: "masters", milestone: final ? "Final" : working ? "Pre-Final" : "Proposal" }}
            rows={rows}
            completed={working ? [{ label: "Proposal", rows: firstDay.map((r) => ({ ...r, state: "verified" as const })) }] : []}
            advising={[
              { formCode: "TDW_01", label: "Concept Paper Adviser Endorsement Form", state: working ? "locked_as_submitted" : "not_started" },
              { formCode: "TDW_04", label: "Adviser Appointment and Acknowledgement Form", state: "not_started" },
              { formCode: "TDW_02", label: "Advising Contract", state: "not_started" },
            ]}
            renderUpload={(r, kind) => (
              <Button type="button" variant="outline" size="sm" className="h-(--row-action-h)">
                {kind === "copy" ? "Upload copy" : r.state === "returned" ? "Upload new scan" : "Upload scan"}
              </Button>
            )}
            history={
              d3
                ? [
                    {
                      id: "i4",
                      formCode: "TDW_07",
                      label: "Request for Proposal Defense",
                      events: [
                        { at: "Mon 4 Jan 2027, 10:12 PHT", text: "Scan uploaded. Locked as submitted.", reason: null },
                        { at: "Wed 6 Jan 2027, 15:40 PHT", text: "Returned by the Coordinator.", reason: "The Adviser's signature is missing on page 2. Sign it and scan the whole form again." },
                      ],
                    },
                  ]
                : undefined
            }
          />
        </div>
      </ThemeStack>
      <div className="mt-6">
        <ThemeStack>
          <Demo title="Loading: the S3 preset (R7a.4)">
            <div className="w-full max-w-[960px]">
              <PageLoadingBlocks kind="documents" label="Loading the documents" />
            </div>
          </Demo>
        </ThemeStack>
      </div>
    </>
  );
}
