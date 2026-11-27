// /lab/screens/S2 (Task R7a.3): the real S2 view (src/app/student/pr/[prId]/view.tsx) with mock slots and data.
// Query: ?state=first-day|working|ready|returned|locked, ?pdf=error, ?commit=n, ?page=n. R7a-a A: A2 and P2 stay on
// PrWorkspace. The live page keeps its old markup until gate UX-P-07a.
import { Suspense } from "react";
import { PageLoadingBlocks } from "@/components/patterns/loading";
import { Demo, LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";
import { commitsFor, threadsFor } from "../../_mock/r5-data";
import { S2Demo } from "../../_mock/r7-demos";

const STATES = ["first-day", "working", "ready", "returned", "locked"] as const;
type State = (typeof STATES)[number];

export default function Page(props: PageProps<"/lab/screens/S2">) {
  return (
    <Suspense fallback={<PageLoadingBlocks kind="workspace" label="Loading the lab page" />}>
      <Variant {...props} />
    </Suspense>
  );
}

async function Variant({ searchParams }: PageProps<"/lab/screens/S2">) {
  const q = flat(await searchParams);
  const state: State = STATES.includes(q.state as State) ? (q.state as State) : "working";
  const pdf = q.pdf === "error" ? "error" : "file";
  const commits = state === "first-day" ? [] : commitsFor("student");
  const selected = commits.find((c) => String(c.ordinal) === q.commit) ?? commits.at(-1) ?? null;
  const threads = state === "first-day" ? [] : threadsFor("student");
  const status = state === "ready" ? "READY" : state === "locked" ? "COMMITTEE_ENDORSED" : "DRAFT";
  const query = (patch: Record<string, string | undefined>) => {
    const next = { state, pdf: pdf === "error" ? "error" : undefined, ...patch };
    const s = Object.entries(next)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => `${k}=${v}`)
      .join("&");
    return s ? `?${s}` : "";
  };
  return (
    <>
      <LabHeader title="S2 · Manuscript workspace (R7a.3)" round="R7a · UX-P-07a" states={["first day", "working", "Ready", "returned", "locked", "PDF load error", "loading"]} />
      <OptionGroups
        base="/lab/screens/S2"
        groups={[
          { label: "State", links: STATES.map((s) => ({ label: s, query: query({ state: s }), current: state === s })) },
          {
            label: "PDF",
            links: [
              { label: "Loads", query: query({ pdf: undefined }), current: pdf === "file" },
              { label: "Load error", query: query({ pdf: "error" }), current: pdf === "error" },
            ],
          },
        ]}
      />
      <ThemeStack>
        <S2Demo
          identity={{ title: "Latency-aware task scheduling for campus edge networks", degreeLevel: "masters", milestone: "Proposal" }}
          status={status}
          returnReason={state === "returned" ? "Chapter 3 does not give the sample size. Add it and the method to pick the sites." : null}
          locked={state === "locked"}
          commits={commits.map((c) => ({ ...c, uploader: "You" }))}
          selectedId={selected?.id ?? null}
          readyId={state === "ready" || state === "locked" ? (commits.at(-1)?.id ?? null) : null}
          threads={threads}
          readyBlock={state === "first-day" ? "Upload a commit first." : undefined}
          canUpload={state === "first-day" || state === "working" || state === "returned"}
          pdf={pdf}
          page={q.page ? Number(q.page) : undefined}
        />
      </ThemeStack>
      <div className="mt-6">
        <ThemeStack>
          <Demo title="Loading: the workspace preset (R5.7)">
            <div className="w-full">
              <PageLoadingBlocks kind="workspace" label="Loading the manuscript" />
            </div>
          </Demo>
        </ThemeStack>
      </div>
    </>
  );
}
