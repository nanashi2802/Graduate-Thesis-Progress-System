// The shell of one portal (R2.8, DESIGN.md §5.1): the AppShell pattern with the role's sidebar, the top bar and
// the notification center. Wrap it inside `RoleGate`, so only the right role gets here. Server only.
// The sidebar facts come from data functions that exist and check access (approved at UX-P-02):
// Student studentTracker + submissionFor, Adviser adviserDashboard, Panel Member panelDashboard. Coordinator: none.
import { loadAdviserDashboard, loadPanelDashboard, loadStudentTracker, loadSubmission } from "@/app/_lib/dashboards";
import "server-only";
import { cache, Suspense, type ReactNode } from "react";
import { endSession } from "@/app/(auth)/login/actions";
import { ROLE_LABEL, ShellTopBarFallback, SidebarFallback } from "@/app/_components/shell-fallback";
import { ShellTopBar } from "@/app/_components/shell-top-bar";
import { markAllReadAction, markReadAction, openNotificationAction, savePreferencesAction } from "@/app/_lib/notification-actions";
import { adviserNavFacts, panelNavFacts, studentNavFacts } from "@/app/_lib/nav-facts";
import { AppShell } from "@/components/patterns/app-shell";
import { BrandMark } from "@/components/patterns/brand-mark";
import { LiveSidebar } from "@/components/patterns/sidebar";
import { NO_FACTS, navFor, type NavFacts } from "@/components/patterns/sidebar/nav";
import { getSessionState } from "@/server/auth/session";
import type { DataContext } from "@/server/data/access";
import { getDb } from "@/server/data/db";
import { listEmailProblems, listMyNotifications, unreadCount } from "@/server/data/notifications";
import { listMyPreferences } from "@/server/data/preferences";
import type { UserRole } from "@/server/data/schema";
import { getUser } from "@/server/data/users";

const LABEL: Record<UserRole, string> = ROLE_LABEL;

// A failed fact read never breaks the shell: the sidebar then shows the items with no facts (locked or open).
async function factsFor(role: UserRole, ctx: DataContext): Promise<NavFacts> {
  try {
    if (role === "student") {
      const t = await loadStudentTracker(ctx.db, ctx.actor);
      const prId = t ? await loadSubmission(ctx.db, ctx.actor, t.current.milestoneId).then((s) => s.pr.id, () => null) : null;
      return studentNavFacts(t, prId);
    }
    if (role === "adviser") return adviserNavFacts(await loadAdviserDashboard(ctx.db, ctx.actor));
    if (role === "panel_member") return panelNavFacts(await loadPanelDashboard(ctx.db, ctx.actor));
  } catch {
    return NO_FACTS;
  }
  return NO_FACTS;
}

// R7a.8 (issue #85): React `cache()` makes one fact read and one top-bar read for each request, though the shell
// renders the sidebar twice (the aside and the drawer). The data functions check access as before (NFR-01).
const loadFacts = cache(async (role: UserRole): Promise<NavFacts> => {
  const state = await getSessionState();
  if (state.status !== "ok") return NO_FACTS;
  return factsFor(role, { db: getDb(), actor: state.actor });
});

async function SidebarWithFacts({ role, label }: { role: UserRole; label: string }) {
  return <LiveSidebar items={navFor(role, await loadFacts(role))} label={`${label} menu`} />;
}

async function TopBarWithData({ label }: { label: string }) {
  const state = await getSessionState();
  if (state.status !== "ok") return null;
  const ctx = { db: getDb(), actor: state.actor };
  const [user, notifications, unread, preferences, emailProblems] = await Promise.all([
    getUser(ctx, state.actor.userId),
    listMyNotifications(ctx, { limit: 10 }),
    unreadCount(ctx),
    listMyPreferences(ctx),
    listEmailProblems(ctx, { ownOnly: true }),
  ]);
  const failed = emailProblems.get(state.actor.userId);
  return (
    <ShellTopBar
      userName={user?.fullName ?? label}
      email={user?.email ?? ""}
      roleLabel={label}
      notifications={notifications}
      unread={unread}
      preferences={preferences}
      emailProblem={user && failed ? { email: user.email, ...failed } : null}
      actions={{ markRead: markReadAction, markAllRead: markAllReadAction, openNotification: openNotificationAction, savePreferences: savePreferencesAction, signOut: endSession }}
    />
  );
}

// R7a.8 (issue #85): the brand, the top bar frame and the sidebar items render at once. The sidebar facts and the
// top-bar data stream in their own Suspense boundaries, so the page and its loading.tsx do not wait for them.
export async function RoleShell({ role, children }: { role: UserRole; children: ReactNode }) {
  const state = await getSessionState();
  if (state.status !== "ok") return <>{children}</>; // The role gate already blocks this case.
  const label = LABEL[role];
  return (
    <AppShell
      brand={<BrandMark variant="text" />}
      roleLabel={label}
      nav={
        <Suspense fallback={<SidebarFallback role={role} />}>
          <SidebarWithFacts role={role} label={label} />
        </Suspense>
      }
      topBar={
        <Suspense fallback={<ShellTopBarFallback />}>
          <TopBarWithData label={label} />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}
