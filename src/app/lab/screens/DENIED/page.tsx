// /lab/screens/DENIED (issue #94, option A): the Access Denied page for each refusal of a signed-in user.
// The role gate wraps the portal shell, so the live page shows with no sidebar and no top bar: the frame here is plain.
import { AccessDeniedPage, RECORD_REASON } from "@/components/patterns/access-denied";
import { Demo, LabHeader, ThemeStack } from "../../_mock/panels";

export default function Page() {
  return (
    <>
      <LabHeader
        title="Access Denied (issue #94, option A)"
        round="Issue #94 · live in the role gate"
        states={[
          "a user with a dashboard (another role): Go to my dashboard and Sign in with another account",
          "a sign-in with no dashboard (deactivated account, or no account): Sign in with another account and the Coordinator line (BR-18)",
          "a record refusal (the right role, a record of another thesis) with its reason (R8.6, UX-P-08)",
        ]}
      />
      <div className="flex flex-col gap-6">
        <ThemeStack>
          <Demo title="A user with a dashboard (another role). The text is the same for each role; only the link changes.">
            <div className="w-full">
              <AccessDeniedPage homeHref="/lab/screens/DENIED" />
            </div>
          </Demo>
        </ThemeStack>
        <ThemeStack>
          <Demo title="A sign-in with no dashboard: a deactivated account, or a sign-in with no account">
            <div className="w-full">
              <AccessDeniedPage homeHref={null} />
            </div>
          </Demo>
        </ThemeStack>
        <div id="r86" />
        <ThemeStack>
          <Demo title="A record refusal (R8.6): the right role opens a record of another thesis. The reason takes the place of the generic line.">
            <div className="w-full">
              <AccessDeniedPage homeHref="/lab/screens/DENIED" reason={RECORD_REASON.manuscript} />
            </div>
          </Demo>
        </ThemeStack>
        <Demo title="The reasons of the 7 record pages (UX-P-08)">
          <ul className="flex flex-col gap-1 text-sm">
            {Object.entries(RECORD_REASON).map(([k, v]) => (
              <li key={k}>
                <span className="font-mono text-xs text-muted-foreground">{k}</span> {v}
              </li>
            ))}
          </ul>
        </Demo>
      </div>
    </>
  );
}
