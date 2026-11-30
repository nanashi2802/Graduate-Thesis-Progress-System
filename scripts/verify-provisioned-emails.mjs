// One-time fix for accounts made before issue #88 (D-23, FR-ACC-01, FR-ACC-05).
// Run: node scripts/verify-provisioned-emails.mjs            (dry run: lists only, changes nothing)
//      node scripts/verify-provisioned-emails.mjs --apply    (writes the change)
// Needs DATABASE_URL in .env.local, or in the environment for another database.
//
// Better Auth links a Google sign-in to an existing user only when the local email is verified
// (`requireLocalEmailVerified`, default on). Accounts made by the Coordinator before the fix in
// `src/server/auth/admin.ts` have `emailVerified = false`, so their Google sign-in fails with
// `account_not_linked`. This script sets `emailVerified = true` only for Neon Auth users that have
// an `app_user` row, which only the Coordinator makes. A Neon Auth user with no account stays as it is.
// It prints counts and masked addresses only. It is safe to run again: a second run finds nothing.
import { neon } from "@neondatabase/serverless";

try {
  process.loadEnvFile(".env.local");
} catch {}
const { DATABASE_URL } = process.env;
if (!DATABASE_URL) {
  console.error("Set DATABASE_URL in .env.local or in the environment.");
  process.exit(1);
}
const apply = process.argv.includes("--apply");
const sql = neon(DATABASE_URL);

const mask = (email) => email.replace(/^(.).*(@.*)$/, "$1***$2");

const pending = await sql`
  select a.email, a.role, a.is_active
  from neon_auth."user" u
  join app.app_user a on a.auth_user_id = u.id::text
  where u."emailVerified" = false
  order by a.created_at`;

console.log(`${apply ? "Apply" : "Dry run"}: ${pending.length} Coordinator-made account(s) without a verified email.`);
for (const r of pending) console.log(`  ${mask(r.email)}  ${r.role}${r.is_active ? "" : " (deactivated)"}`);

if (!apply) {
  if (pending.length) console.log("Nothing changed. Run again with --apply to set emailVerified = true.");
  process.exit(0);
}

const updated = await sql`
  update neon_auth."user" u
  set "emailVerified" = true, "updatedAt" = now()
  from app.app_user a
  where a.auth_user_id = u.id::text and u."emailVerified" = false
  returning u.id`;
console.log(`Updated ${updated.length} account(s).`);
