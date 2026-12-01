// /lab/screens/LOGIN (R7d, issue #89): the real LOGIN view and reset shell, for gate R7d before the live /login changes.
// Query: ?state=none|no_account|deactivated|account_not_linked|other|reset. Use the theme switch and resize the window
// to see dark mode and the phone layout (< 768 px).
import { Suspense } from "react";
import { AuthShell } from "@/app/(auth)/_components/auth-shell";
import { loginErrorMessage } from "@/app/(auth)/login/messages";
import { ResetForm } from "@/app/(auth)/login/reset/reset-form";
import { LoginView } from "@/app/(auth)/login/view";
import { LabHeader, OptionLinks, flat } from "../../_mock/panels";

const STATES = ["none", "no_account", "deactivated", "account_not_linked", "other", "reset"] as const;
type State = (typeof STATES)[number];

export default function Page(props: PageProps<"/lab/screens/LOGIN">) {
  return (
    <Suspense fallback={null}>
      <Variant {...props} />
    </Suspense>
  );
}

async function Variant({ searchParams }: PageProps<"/lab/screens/LOGIN">) {
  const q = flat(await searchParams);
  const state: State = STATES.includes(q.state as State) ? (q.state as State) : "none";
  return (
    <>
      <LabHeader title="LOGIN" round="R7d · issue #89" states={[...STATES]} />
      <OptionLinks base="/lab/screens/LOGIN" links={STATES.map((s) => ({ label: s, query: `?state=${s}`, current: s === state }))} />
      <div className="overflow-hidden rounded-card border border-border">
        {state === "reset" ? (
          <AuthShell>
            <h1 className="font-serif text-2xl font-semibold text-foreground">Set a password</h1>
            <div className="mt-8">
              <ResetForm token="lab" />
            </div>
          </AuthShell>
        ) : (
          <LoginView redirectError={state === "none" ? null : loginErrorMessage(state === "other" ? "something_else" : state)} />
        )}
      </div>
    </>
  );
}
