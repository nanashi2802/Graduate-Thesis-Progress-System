// `/coordinator/users` (C9) (R7d.9): the user accounts (FR-ACC-05, FR-ACC-06, BR-03).
// The R7d loader, live since R7d.11 (gate 1 approved 4 Dec 2026).
// The data call is the old page's (`listUsers`), and the 3 actions are the old ones. A refused role makes no data
// call (`pageContext`, issue #58); the data layer checks the role and the own-account limits again (NFR-01).
import { listUsers } from "@/server/data/users";
import { pageContext } from "../_lib/action";
import { addUserAction, setActiveAction, updateUserAction } from "./actions";
import { roleFilter } from "./filters";
import { UsersView } from "./view";

export default async function Page({ searchParams }: PageProps<"/coordinator/users">) {
  const ctx = await pageContext();
  if (!ctx) return null;
  const [users, sp] = await Promise.all([listUsers(ctx), searchParams]);
  return (
    <UsersView
      base="/coordinator/users"
      filter={roleFilter(sp)}
      selfId={ctx.actor.userId}
      users={users.map((u) => ({ id: u.id, fullName: u.fullName, email: u.email, role: u.role, isActive: u.isActive }))}
      onAdd={addUserAction}
      onUpdate={updateUserAction}
      onSetActive={setActiveAction}
    />
  );
}
