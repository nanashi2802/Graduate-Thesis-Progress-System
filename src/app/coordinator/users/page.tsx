// `/coordinator/users` (C9) (R7d.9): the user accounts (FR-ACC-05, FR-ACC-06, BR-03).
// The R7d loader, live since R7d.11 (gate 1 approved 4 Dec 2026).
// The data call is the old page's (`listUsers`), and the 3 actions are the old ones. A refused role makes no data
// call (`pageContext`, issue #58); the data layer checks the role and the own-account limits again (NFR-01).
import { accountRights } from "@/server/data/accounts";
import { listEmailProblems } from "@/server/data/notifications";
import { listUsers } from "@/server/data/users";
import { pageContext } from "../_lib/action";
import { addUserAction, resetPasswordAction, setActiveAction, updateUserAction } from "./actions";
import { emailProblemLine } from "./copy";
import { roleFilter } from "./filters";
import { UsersView } from "./view";

export default async function Page({ searchParams }: PageProps<"/coordinator/users">) {
  const ctx = await pageContext();
  if (!ctx) return null;
  // Issue #91: the failed emails (FR-NTF-07) and the account rights (BR-18).
  const [users, problems, rights, sp] = await Promise.all([listUsers(ctx), listEmailProblems(ctx), accountRights(ctx), searchParams]);
  return (
    <UsersView
      base="/coordinator/users"
      filter={roleFilter(sp)}
      selfId={ctx.actor.userId}
      users={users.map((u) => {
        const problem = problems.get(u.id);
        return {
          id: u.id,
          fullName: u.fullName,
          email: u.email,
          role: u.role,
          isActive: u.isActive,
          privacy: u.anonymizedAt ? "deleted" : u.notInUseAt ? "blocked" : undefined,
          hasSignIn: u.authUserId !== null,
          emailProblem: problem && emailProblemLine(problem),
        };
      })}
      blockedReason={rights.canManage ? undefined : rights.reason}
      onAdd={addUserAction}
      onUpdate={updateUserAction}
      onSetActive={setActiveAction}
      onResetPassword={resetPasswordAction}
    />
  );
}
