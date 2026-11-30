// /lab/screens/DENIED (issue #94, option A): the Access Denied page for each refusal of a signed-in user.
// The live page keeps its old markup until the owner approves this look (issue #94 step 1).
// The role gate wraps the portal shell, so the live page shows with no sidebar and no top bar: the frame here is plain.
import { AccessDeniedPage } from "@/components/patterns/access-denied";
import { Demo, LabHeader, ThemeStack } from "../../_mock/panels";

export default function Page() {
  return (
    <>
      <LabHeader
        title="Access Denied (issue #94, option A)"
        round="Issue #94 · owner approval of the look"
        states={[
          "a user with a dashboard (another role): Go to my dashboard and Sign in with another account",
          "a sign-in with no dashboard (deactivated account, or no account): Sign in with another account and the Coordinator line (BR-18)",
          "the old banner, for comparison",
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
        <ThemeStack>
          <Demo title="Before: the live banner today (the reason names the role)">
            <div className="mx-auto flex max-w-lg flex-col gap-4">
              <div role="presentation" className="rounded-md border border-destructive/40 p-4">
                <p className="text-lg font-semibold">Access Denied</p>
                <p className="text-sm">This page is for another role.</p>
              </div>
              <span className="inline-flex h-9 w-fit items-center rounded-control border border-border px-3 text-sm">Sign out</span>
            </div>
          </Demo>
        </ThemeStack>
      </div>
    </>
  );
}
