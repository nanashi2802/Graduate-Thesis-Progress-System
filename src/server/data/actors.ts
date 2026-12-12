// Map a Neon Auth user to an app account (D-23, AD-A-005). Server only.
import "server-only";
import { and, eq, isNull, or, sql } from "drizzle-orm";
import type { Actor } from "./access";
import type { Db } from "./db";
import { appUser } from "./schema";

export type AuthIdentity = { authUserId: string; email: string; emailVerified: boolean };

// The app account is the `app_user` row that the Coordinator made (FR-ACC-04, FR-ACC-05).
// A Neon Auth user with no such row has no account. Sign-in never makes one (D-23).
// The first sign-in links the row to the Neon Auth user id by the email address,
// only when Neon Auth has verified that address (FR-ACC-05, NFR-01).
export async function resolveActor(db: Db, identity: AuthIdentity): Promise<Actor | null> {
  const email = identity.email.toLowerCase();
  const rows = await db
    .select()
    .from(appUser)
    .where(
      or(
        eq(appUser.authUserId, identity.authUserId),
        identity.emailVerified ? and(isNull(appUser.authUserId), eq(appUser.email, email)) : undefined,
      ),
    );
  const row = rows.find((r) => r.authUserId === identity.authUserId) ?? rows[0];
  if (!row) return null;
  if (row.authUserId === null) {
    await db
      .update(appUser)
      .set({ authUserId: identity.authUserId })
      .where(and(eq(appUser.id, row.id), isNull(appUser.authUserId)));
  }
  return { userId: row.id, role: row.role, isActive: row.isActive, isBlocked: row.notInUseAt !== null };
}

// Neon Auth has no switch to stop a Google sign-up (AD-A-005), so a Google sign-in with no app account makes
// a Neon Auth user. Sign-in calls this to remove it. There is no actor here: the caller passes only the id from
// the verified session, and the query removes nothing that an account names (FR-ACC-06, NFR-01).
// A user with a password stays: the Coordinator makes that user just before the `app_user` row (FR-ACC-05).
export async function removeUnknownGoogleUser(db: Db, authUserId: string): Promise<void> {
  await db.execute(sql`
    delete from neon_auth."user" nu
    where nu.id::text = ${authUserId}
      and not exists (select 1 from app.app_user au where au.auth_user_id = nu.id::text)
      and not exists (select 1 from neon_auth.account a where a."userId"::text = nu.id::text and a."providerId" = 'credential')`);
}
