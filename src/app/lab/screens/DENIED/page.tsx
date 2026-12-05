// /lab/screens/DENIED (issue #94, option A): the Access Denied page for each refusal of a signed-in user.
// The role gate wraps the portal shell, so the live page shows with no sidebar and no top bar: the frame here is plain.
import { AccessDeniedPage } from "@/components/patterns/access-denied";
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
      </div>
    </>
  );
}
