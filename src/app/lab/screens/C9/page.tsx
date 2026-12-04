// /lab/screens/C9 (Task R7d.9, design/screens/C9.md): the real user accounts view with mock actions.
// Query: ?state=first-day|working|add|edit|edit-self, plus the view's own ?r= (role chip).
// An email with "taken" gets the duplicate error. The live page keeps its old markup until gate 1 (R7d.11).
import { Suspense } from "react";
import { roleFilter } from "@/app/coordinator/users/filters";
import type { C9User } from "@/app/coordinator/users/view";
import { LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";
import { C9Demo } from "../../_mock/r7d-demos";

const STATES = ["first-day", "working", "add", "edit", "edit-self"] as const;
type State = (typeof STATES)[number];
const ME: C9User = { id: "me", fullName: "Maria Coordinator (mock)", email: "coordinator@example.test", role: "coordinator", isActive: true, hasSignIn: true };
const USERS: C9User[] = [
  ME,
  { id: "u1", fullName: "Dr. Rosa Villanueva (mock)", email: "rosa.villanueva@example.test", role: "adviser", isActive: true, hasSignIn: true },
  { id: "u2", fullName: "Engr. Paolo Cruz (mock)", email: "paolo.cruz@example.test", role: "adviser", isActive: true, hasSignIn: true },
  { id: "u3", fullName: "Dr. Lea Mercado (mock)", email: "lea.mercado@example.test", role: "panel_member", isActive: true, hasSignIn: true },
  { id: "u4", fullName: "Engr. Tomas Rivera (mock)", email: "tomas.rivera@example.test", role: "panel_member", isActive: false, hasSignIn: true },
  { id: "u5", fullName: "Ana Reyes (mock)", email: "ana.reyes@example.test", role: "student", isActive: true, hasSignIn: true },
];

export default function Page(props: PageProps<"/lab/screens/C9">) {
  return (
    <Suspense fallback={null}>
      <Variant {...props} />
    </Suspense>
  );
}

async function Variant({ searchParams }: PageProps<"/lab/screens/C9">) {
  const p = flat(await searchParams);
  const state: State = STATES.includes(p.state as State) ? (p.state as State) : "working";
  const props = {
    base: `/lab/screens/C9?state=${state}`,
    filter: roleFilter(p),
    selfId: "me",
    users: state === "first-day" ? [ME] : USERS,
    sheet: state === "add" ? ("add" as const) : state === "edit" ? { edit: "u1" } : state === "edit-self" ? { edit: "me" } : undefined,
  };
  return (
    <>
      <LabHeader
        title="C9 · Users (R7d.9)"
        round="R7d · gate 1 · UX-P-07d1"
        states={["first day (Add faculty)", "working (role chips, status, Edit)", "Add faculty side sheet", "Edit side sheet", "Edit your own account (role and Deactivate blocked with the reason)"]}
      />
      <OptionGroups base="/lab/screens/C9" groups={[{ label: "State", links: STATES.map((s) => ({ label: s, query: `?state=${s}`, current: state === s })) }]} />
      {props.sheet ? (
        <C9Demo {...props} />
      ) : (
        <ThemeStack>
          <C9Demo {...props} />
        </ThemeStack>
      )}
    </>
  );
}
