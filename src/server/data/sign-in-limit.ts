// The app's own login rate limit (FR-ACC-01, NFR-01, issue #57). Server only.
// Neon Auth gets every email sign-in from the server, so it sees one address for all users.
// This limit counts attempts for each email address and for each client address instead.
// It runs before any user is known, so it takes no actor: it reads and writes only its own table.
import "server-only";
import { createHash } from "node:crypto";
import { and, count, eq, gt, inArray, lt, or } from "drizzle-orm";
import type { Db } from "./db";
import { signInAttempt, type SignInPurpose } from "./schema";

export const SIGN_IN_WINDOW_MS = 15 * 60 * 1000;
// One account: 5 attempts in 15 minutes. One client address: 20 (many users can share one).
export const MAX_ATTEMPTS_PER_EMAIL = 5;
export const MAX_ATTEMPTS_PER_IP = 20;

export type SignInKey = { email: string; ip: string | null };

// What the Neon Auth call gave: a user, or the HTTP status of its error.
export type AttemptResult<U> = { user: U } | { status: number };

export type SignInOutcome<U> =
  | { kind: "ok"; user: U }
  | { kind: "wrong" } // wrong email address or password
  | { kind: "limited" } // too many attempts: Neon Auth was not called
  | { kind: "unavailable" }; // Neon Auth failed (5xx or network): the attempt does not count

const hash = (value: string) => createHash("sha256").update(value).digest("hex");
const emailBucket = (email: string) => hash(`email:${email.trim().toLowerCase()}`);
const ipBucket = (ip: string) => hash(`ip:${ip}`);
const userBucket = (userId: string) => hash(`user:${userId}`);

async function attemptsSince(db: Db, purpose: SignInPurpose, bucket: string, now: Date): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(signInAttempt)
    .where(
      and(
        eq(signInAttempt.purpose, purpose),
        eq(signInAttempt.bucket, bucket),
        gt(signInAttempt.createdAt, new Date(now.getTime() - SIGN_IN_WINDOW_MS)),
      ),
    );
  return row?.n ?? 0;
}

// Run one email sign-in under the limit.
export function withSignInLimit<U>(
  db: Db,
  key: SignInKey,
  attempt: () => Promise<AttemptResult<U>>,
  now = new Date(),
): Promise<SignInOutcome<U>> {
  const email = { bucket: emailBucket(key.email), max: MAX_ATTEMPTS_PER_EMAIL };
  const ip = key.ip !== null ? [{ bucket: ipBucket(key.ip), max: MAX_ATTEMPTS_PER_IP }] : [];
  return withLimit(db, "sign_in", email, ip, attempt, now);
}

// Issue 10: the current-password check in Account settings, for one signed-in user. It has its own
// count, so wrong passwords there never lock the email sign-in on /login, and the reverse.
export function withAccountCheckLimit<U>(
  db: Db,
  userId: string,
  attempt: () => Promise<AttemptResult<U>>,
  now = new Date(),
): Promise<SignInOutcome<U>> {
  return withLimit(db, "account_check", { bucket: userBucket(userId), max: MAX_ATTEMPTS_PER_EMAIL }, [], attempt, now);
}

type Counter = { bucket: string; max: number };

// The attempt rows are written BEFORE the count and the Neon Auth call. So requests sent at the
// same time each see the rows of the others, and at most `max` for one account reach Neon Auth.
// `account` is the count that a correct password clears. `shared` counts (a client address) stay.
async function withLimit<U>(
  db: Db,
  purpose: SignInPurpose,
  account: Counter,
  shared: Counter[],
  attempt: () => Promise<AttemptResult<U>>,
  now: Date,
): Promise<SignInOutcome<U>> {
  const counters = [account, ...shared];
  const rows = await db
    .insert(signInAttempt)
    .values(counters.map(({ bucket }) => ({ bucket, purpose, createdAt: now })))
    .returning({ id: signInAttempt.id });
  const ids = rows.map((r) => r.id);
  const release = () => db.delete(signInAttempt).where(inArray(signInAttempt.id, ids));

  let limited = false;
  for (const c of counters) {
    if ((await attemptsSince(db, purpose, c.bucket, now)) > c.max) {
      limited = true;
      break;
    }
  }
  if (limited) {
    // A refused attempt does not count, so a user who waits is not locked out longer.
    await release();
    return { kind: "limited" };
  }

  let result: AttemptResult<U>;
  try {
    result = await attempt();
  } catch (e) {
    await release();
    throw e;
  }
  if ("user" in result) {
    // A correct password clears the count of this account for this purpose, and this attempt's own rows.
    await db
      .delete(signInAttempt)
      .where(or(and(eq(signInAttempt.purpose, purpose), eq(signInAttempt.bucket, account.bucket)), inArray(signInAttempt.id, ids)));
    return { kind: "ok", user: result.user };
  }
  if (result.status === 429) {
    // Neon Auth's own limit (on the server address). It says nothing about this password.
    await release();
    return { kind: "limited" };
  }
  if (result.status >= 500) {
    // A Neon Auth outage must not lock users out.
    await release();
    return { kind: "unavailable" };
  }
  // Keep the table small: rows older than the window count for nothing.
  await db.delete(signInAttempt).where(lt(signInAttempt.createdAt, new Date(now.getTime() - SIGN_IN_WINDOW_MS)));
  return { kind: "wrong" };
}

// The client address. Vercel sets `x-real-ip` and overwrites `x-forwarded-for`, so a client cannot fake it there.
export function clientIp(headers: { get(name: string): string | null }): string | null {
  const real = headers.get("x-real-ip")?.trim();
  if (real) return real;
  const first = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return first || null;
}
