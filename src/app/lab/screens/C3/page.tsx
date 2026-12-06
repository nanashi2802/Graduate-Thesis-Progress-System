// /lab/screens/C3 (Task R7d.17, design/screens/C3.md): the real committees view with mock actions.
// Query: ?state=first-day|board|sheet|upload|ready|appointed. "upload": no scan yet, so the Coordinator uploads (issue #132). The live page uses the same view.
import { Suspense } from "react";
import type { CommitteeRow, PoolMember, SeatRow } from "@/app/coordinator/committees/rows";
import { LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";
import { C3Demo } from "../../_mock/r7d-demos";

const STATES = ["first-day", "board", "sheet", "upload", "ready", "appointed"] as const;
type State = (typeof STATES)[number];

const record = (form: string) => [{ id: `r-${form}`, label: `${form} · Scan uploaded` }];
const seat = (id: string, name: string, status: SeatRow["status"], designation: SeatRow["designation"] = "none"): SeatRow => ({ id, memberUserId: `u-${id}`, name, status, designation, ndaLinked: false, ndaOptions: record("TDW 05") });
const POOL: PoolMember[] = [
  { id: "p1", name: "Lea Ramos (mock)", seats: 3, freeSlots: 2 },
  { id: "p2", name: "Noel Garcia (mock)", seats: 1, freeSlots: 5 },
];
const BASE: CommitteeRow = {
  id: "m1",
  thesisId: "t1",
  student: "Bea Santos (mock)",
  adviser: "Rey Lim (mock)",
  milestone: "proposal",
  committeeId: "c1",
  required: 2,
  seats: [seat("s1", "Ana Cruz (mock)", "accepted", "lead_panel_member"), seat("s2", "Carlo Diaz (mock)", "declined")],
  formLinked: false,
  formOptions: [],
  uploadItems: { form: "i-tdw06", nda: "i-tdw05" },
  appointed: false,
  advanced: false,
  appointBlocked: "The number of seats does not match the size for the degree level.",
  advanceBlocked: null,
  proposeBlocked: null,
  adviserFlag: "Rey Lim (mock) advises 6 active Students, over the advisee limit.",
};
const WAITING: CommitteeRow = { ...BASE, id: "m2", thesisId: "t2", student: "Dino Aquino (mock)", milestone: "final", committeeId: null, required: 3, seats: [], appointBlocked: "Propose the seats first.", adviserFlag: null };
const READY: CommitteeRow = {
  ...BASE,
  seats: [
    { ...seat("s1", "Ana Cruz (mock)", "accepted", "lead_panel_member"), ndaLinked: true },
    seat("s3", "Noel Garcia (mock)", "accepted"),
    seat("s2", "Carlo Diaz (mock)", "declined"),
  ],
  formOptions: record("TDW 06"),
  appointBlocked: null,
  adviserFlag: null,
};
// Both seats accepted, and no scan of the NDAs or the TDW 06 exists yet: each shows the upload.
const UPLOAD: CommitteeRow = {
  ...BASE,
  seats: [
    { ...seat("s1", "Ana Cruz (mock)", "accepted", "lead_panel_member"), ndaOptions: [] },
    { ...seat("s3", "Noel Garcia (mock)", "accepted"), ndaOptions: [] },
  ],
  appointBlocked: "Upload the appointment form first.",
  adviserFlag: null,
};
const APPOINTED: CommitteeRow = {
  ...READY,
  seats: [
    { ...seat("s1", "Ana Cruz (mock)", "accepted", "lead_panel_member"), ndaLinked: true },
    { ...seat("s3", "Noel Garcia (mock)", "accepted"), ndaLinked: true },
  ],
  formLinked: true,
  appointed: true,
  advanced: true,
  appointBlocked: "The committee is already appointed.",
  proposeBlocked: "The committee is already appointed.",
};

export default function Page(props: PageProps<"/lab/screens/C3">) {
  return (
    <Suspense fallback={null}>
      <Variant {...props} />
    </Suspense>
  );
}

async function Variant({ searchParams }: PageProps<"/lab/screens/C3">) {
  const p = flat(await searchParams);
  const state: State = STATES.includes(p.state as State) ? (p.state as State) : "board";
  const rows = { "first-day": [], board: [BASE, WAITING], sheet: [BASE, WAITING], upload: [UPLOAD, WAITING], ready: [READY, WAITING], appointed: [APPOINTED] }[state];
  const selected = state === "sheet" || state === "upload" || state === "ready" || state === "appointed" ? "t1" : null;
  const view = <C3Demo rows={rows} pool={POOL} selected={selected} />;
  return (
    <>
      <LabHeader title="C3 · Committees (R7d.17)" round="R7d · gate 2 · UX-P-07d2" states={["first day", "the board", "the appoint sheet", "upload the scans", "ready to appoint", "an appointed committee"]} />
      <OptionGroups base="/lab/screens/C3" groups={[{ label: "State", links: STATES.map((s) => ({ label: s, query: `?state=${s}`, current: state === s })) }]} />
      {/* An open sheet covers the page, so it renders once. */}
      {selected ? view : <ThemeStack>{view}</ThemeStack>}
    </>
  );
}
