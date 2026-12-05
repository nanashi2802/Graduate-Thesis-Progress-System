// Each portal is open to its role only (FR-ACC-02). Portal layouts wrap their routes in it.
// This gate is for the screen only. The data layer still checks access on every read (NFR-01).
// R7a.8 (issue #85): while the role check runs, the shell shows at once with a loading content region, not a blank page.
import { Suspense, type ReactNode } from "react";
import { signOut } from "@/app/(auth)/login/actions";
import { AccessDeniedPage } from "@/components/patterns/access-denied";
import { checkRole } from "@/server/auth/session";
import type { UserRole } from "@/server/data/schema";
import { RoleShellFallback } from "./shell-fallback";

async function Gate({ role, children }: { role: UserRole; children: ReactNode }) {
  const check = await checkRole(role);
  // The refusal shows with no portal shell, so this is the page's one `main`.
  if (!check.ok) {
    return (
      <main className="px-4">
        <AccessDeniedPage homeHref={check.home} signOutAction={signOut} />
      </main>
    );
  }
  return children;
}

export function RoleGate({ role, children }: { role: UserRole; children: ReactNode }) {
  return (
    <Suspense fallback={<RoleShellFallback role={role} />}>
      <Gate role={role}>{children}</Gate>
    </Suspense>
  );
}
