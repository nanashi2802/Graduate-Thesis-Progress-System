// The signed-in actor and the role check for each portal (FR-ACC-02, NFR-01). Server only.
import { safeNext } from "@/lib/safe-next";
import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import type { Actor } from "@/server/data/access";
import { removeUnknownGoogleUser, resolveActor } from "@/server/data/actors";
import { getDb } from "@/server/data/db";
import type { UserRole } from "@/server/data/schema";
import { getAuth } from "./neon-auth";

export type SessionState =
  | { status: "signed_out" }
  | { status: "no_account"; authUserId?: string }
  | { status: "ok"; actor: Actor };

// One session read per request: the role gate, the shell and the page share it (React cache).
export const getSessionState = cache(async (): Promise<SessionState> => {
  await connection(); // Per request: never prerender a session read.
  const { data } = await getAuth().getSession();
  const user = data?.user;
  if (!user) return { status: "signed_out" };
  return stateFor(user);
});

async function stateFor(user: { id: string; email: string; emailVerified?: boolean }): Promise<SessionState> {
  const actor = await resolveActor(getDb(), { authUserId: user.id, email: user.email,
    emailVerified: user.emailVerified === true,
  });
  return actor ? { status: "ok", actor } : { status: "no_account", authUserId: user.id };
}

export const PORTAL: Record<UserRole, string> = {
  student: "/student/dashboard",
  adviser: "/adviser/dashboard",
  panel_member: "/panel/dashboard",
  coordinator: "/coordinator/dashboard",
};

// `home` is the user's own home page, or null for a user with no dashboard (issue #94). A refusal carries no reason.
export type RoleCheck = { ok: true; actor: Actor } | { ok: false; home: string | null };

// A route is open to its role only. Other users get the Access Denied page.
// A signed-out user goes to /login.
export async function checkRole(role: UserRole): Promise<RoleCheck> {
  const state = await getSessionState();
  if (state.status === "signed_out") redirect("/login");
  return roleDecision(state, role);
}

// For a page under a portal: the actor when the role matches, else a non-ok state, so the page
// makes no data call after the gate refused the user (issue #58). The data layer still checks (NFR-01).
export async function getRoleState(role: UserRole): Promise<SessionState> {
  const state = await getSessionState();
  if (state.status !== "ok") return state;
  return roleDecision(state, role).ok ? state : { status: "no_account" };
}

export function roleDecision(state: Exclude<SessionState, { status: "signed_out" }>, role: UserRole): RoleCheck {
  if (state.status === "no_account" || !state.actor.isActive || state.actor.isBlocked) return { ok: false, home: null };
  if (state.actor.role !== role) return { ok: false, home: PORTAL[state.actor.role] };
  return { ok: true, actor: state.actor };
}

// Where a new sign-in goes (D-23). A sign-in with no app account, or a deactivated or blocked one,
// is signed out at once, so it keeps no session. A server action passes the user from the
// sign-in result, because the new session cookie is not readable in the same request.
// Issue #93: `next` (the link the user opened) wins when it is a safe path in the user's own portal (`safeNext`).
export async function afterSignInPath(user?: { id: string; email: string; emailVerified?: boolean }, next?: unknown): Promise<string> {
  const state = user ? await stateFor(user) : await getSessionState();
  if (state.status === "signed_out") return "/login";
  if (state.status === "no_account" || !state.actor.isActive || state.actor.isBlocked) {
    await getAuth().signOut();
    if (state.status === "no_account" && state.authUserId) {
      // AD-A-005. A failure must not hide the reason: `removeStrayAuthUser` is the fallback.
      await removeUnknownGoogleUser(getDb(), state.authUserId).catch((e) => {
        console.error("The Neon Auth user of a sign-in with no account was not removed.", e instanceof Error ? e.message : "");
      });
    }
    // A blocked account has its own message (FR-PRV-04). Deactivated is checked first: it is the older state.
    const error = state.status === "no_account" ? "no_account" : !state.actor.isActive ? "deactivated" : "blocked";
    return `/login?error=${error}`;
  }
  const home = PORTAL[state.actor.role];
  return safeNext(next, home.slice(0, home.indexOf("/", 1))) ?? home;
}
