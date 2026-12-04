// `/coordinator/users` (C9): users, roles and email addresses (FR-ACC-05, FR-ACC-06, BR-03).
import { accountRights } from "@/server/data/accounts";
import { listEmailProblems } from "@/server/data/notifications";
import { listUsers } from "@/server/data/users";
import { pageContext } from "../_lib/action";
import { PageHeader, Section } from "../_lib/page-header";
import { emailProblemLine } from "./copy";
import { AddUserForm, EditUserForm, ROLE_LABEL } from "./user-forms";

export default async function Page() {
  const ctx = await pageContext();
  if (!ctx) return null; // The portal layout shows Access Denied.
  const [users, emailProblems, rights] = await Promise.all([listUsers(ctx), listEmailProblems(ctx), accountRights(ctx)]);
  // Issue 7: only the account manager adds users or changes sign-in addresses (BR-18).
  const blockedReason = rights.canManage ? undefined : rights.reason;
  return (
    <div className="mx-auto flex flex-col gap-12">
      <PageHeader
        title="Users"
        detail="Each account has one role. A role cannot change after the account acts in it. Deactivate the account and make a new one instead."
      />
      <Section title="Add a user">
        <AddUserForm blockedReason={blockedReason} />
      </Section>
      <Section title={`All users (${users.length})`}>
        <ul className="flex flex-col">
          {users.map((u) => (
            <li key={u.id} className="flex flex-col gap-3 border-b border-border py-4">
              <p className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">{u.fullName}</span> · {ROLE_LABEL[u.role]}
                {u.isActive ? "" : " · Deactivated"}
              </p>
              {emailProblems.has(u.id) ? (
                <p className="text-sm font-medium text-tone-returned-fg">{emailProblemLine(emailProblems.get(u.id)!)}</p>
              ) : null}
              <EditUserForm user={u} self={u.id === ctx.actor.userId} emailBlockedReason={blockedReason} />
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
