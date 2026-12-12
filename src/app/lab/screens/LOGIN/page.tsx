// /lab/screens/LOGIN (Task R7d.6, design/screens/LOGIN.md, issues #88 and #89, UX-X-04 per R7d-g A): the real LOGIN and
// reset views with mock actions. Query: ?state=default|not-linked|unknown-error|forgot|reset|reset-no-token.
// "Sign in" answers with the wrong-password error after 600 ms; "Send reset link" with the sent message.
// The live page keeps its old markup until gate 1 is approved (R7d.11).
import { Suspense } from "react";
import { loginErrorMessage } from "@/app/(auth)/login/errors";
import { Demo, LabHeader, OptionGroups, ThemeStack, flat } from "../../_mock/panels";
import { LoginDemo, ResetDemo } from "../../_mock/r7d-demos";

const STATES = ["default", "not-linked", "unknown-error", "forgot", "reset", "reset-no-token"] as const;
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
  const state: State = STATES.includes(q.state as State) ? (q.state as State) : "default";
  const urlError = state === "not-linked" ? loginErrorMessage("account_not_linked") : state === "unknown-error" ? loginErrorMessage("state_mismatch") : null;
  return (
    <>
      <LabHeader
        title="LOGIN · Sign in and Set a password (R7d.6)"
        round="R7d · gate 1 · UX-P-07d1"
        states={[
          "default (Sign in answers with the wrong-password error)",
          "Google account not linked (#88)",
          "unknown error value (#88, general message)",
          "Forgot password open (Send reset link answers with the sent message)",
          "reset with a token (Save password answers with the expired-link error)",
          "reset with no token",
        ]}
      />
      <OptionGroups
        base="/lab/screens/LOGIN"
        groups={[
          { label: "State", links: STATES.map((s) => ({ label: s, query: `?state=${s}`, current: state === s })) },
        ]}
      />
      <ThemeStack>
        <Demo title={state}>
          <div className="w-full">
            {state === "reset" || state === "reset-no-token" ? (
              <ResetDemo key={state} token={state === "reset" ? "lab-token" : ""} />
            ) : (
              <LoginDemo key={state} urlError={urlError} forgotOpen={state === "forgot"} />
            )}
          </div>
        </Demo>
      </ThemeStack>
    </>
  );
}
