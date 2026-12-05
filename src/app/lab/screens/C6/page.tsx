// /lab/screens/C6 (Task R7d.15, design/screens/C6.md): the real defense view with mock actions and fake sheet scans.
// Query: ?state=not-ready|return|ready|closed, plus the view's own ?sheet=. The live page uses the same view.
import { Suspense } from "react";
import type { SheetRow } from "@/app/coordinator/defense/[defenseId]/view";
import { LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";
import { C6Demo } from "../../_mock/r7d-demos";

const STATES = ["not-ready", "return", "ready", "closed"] as const;
type State = (typeof STATES)[number];

const sheet = (id: string, name: string, over: Partial<SheetRow> = {}): SheetRow => ({
  entryId: id,
  memberId: `u-${id}`,
  name: `${name} (mock)`,
  actionTaken: "approved",
  total: 88,
  hasScan: true,
  match: "pending",
  verifyBlocked: null,
  uploadBlocked: null,
  comments: [{ section: "general_observations", body: "State the sampling method in Chapter 3 (mock)." }],
  ...over,
});
const VERIFIED = { match: "matched", verifyBlocked: "This sheet is verified. It cannot change.", uploadBlocked: "This sheet is verified. It cannot change." } as const;
const WAITING = [
  sheet("e1", "Prof. Ana Cruz"),
  sheet("e2", "Engr. Rey Lim", { actionTaken: "approved_with_revisions", total: 79, ...VERIFIED }),
  sheet("e3", "Dr. Lea Ramos", { comments: [], entryId: null, actionTaken: null, total: null, hasScan: false, verifyBlocked: "The member has not saved the sheet yet.", uploadBlocked: "The member has not saved the sheet yet." }),
];
const ALL = [sheet("e1", "Prof. Ana Cruz", VERIFIED), sheet("e2", "Engr. Rey Lim", { total: 91, ...VERIFIED }), sheet("e3", "Dr. Lea Ramos", { total: 85, ...VERIFIED })];

export default function Page(props: PageProps<"/lab/screens/C6">) {
  return (
    <Suspense fallback={null}>
      <Variant {...props} />
    </Suspense>
  );
}

async function Variant({ searchParams }: PageProps<"/lab/screens/C6">) {
  const p = flat(await searchParams);
  const state: State = STATES.includes(p.state as State) ? (p.state as State) : "not-ready";
  const done = state === "ready" || state === "closed";
  return (
    <>
      <LabHeader title="C6 · Defense (R7d.15)" round="R7d · gate 2 · UX-P-07d2" states={["not ready", "writing a Return", "ready to close", "closed, with Certification"]} />
      <OptionGroups base="/lab/screens/C6" groups={[{ label: "State", links: STATES.map((s) => ({ label: s, query: `?state=${s}`, current: state === s })) }]} />
      <ThemeStack>
        <C6Demo
          base="/lab/screens/C6"
          scheduleHref="/lab/screens/C5"
          identity={{ title: "A mock study of thesis tracking in a college", student: "Bea Santos (mock)", degreeLevel: "masters" }}
          milestone="Proposal"
          attemptId="a1"
          attemptNo={1}
          milestoneId="m1"
          when={new Date("2027-01-20T01:00:00Z")}
          room="Room 204 (mock)"
          form="TDW 08"
          verdict={done ? "approved" : null}
          sheets={done ? ALL : WAITING}
          selected={p.sheet ?? null}
          minutes={state === "closed" ? { body: "The panel approved the proposal. It asked for 2 changes in Chapter 3.", issuedAt: new Date("2027-01-21T02:00:00Z") } : null}
          minutesBlocked={null}
          closed={state === "closed"}
          closeBlocked={state === "ready" ? null : state === "closed" ? "The stage is closed." : "A sheet is not verified."}
          certify={state === "closed" ? { blocked: null } : null}
          initialReturn={state === "return"}
        />
      </ThemeStack>
    </>
  );
}
