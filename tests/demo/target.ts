// The demo seed writes to one Neon branch only: `prod`, before the release (owner, 12 Dec 2026). The IDs are not secret.
const ENDPOINT = "ep-super-king-b3e9gms6";
const BRANCH = "br-quiet-bonus-b3bgutfe";

type Env = Record<string, string | undefined>;

/** Throws before the first write when a value points to another branch, or when the seed would send emails. */
export function assertDemoTarget(env: Env): void {
  const host = (v: string | undefined) => (v && URL.canParse(v) ? new URL(v).hostname : "");
  const no = (why: string) => {
    throw new Error(`demo seed stopped: ${why}. Check .env.prod-seed.`);
  };
  if (env.SEED_TARGET !== "prod") no("SEED_TARGET is not prod");
  if (!new RegExp(`^${ENDPOINT}(-pooler)?\\.`).test(host(env.DATABASE_URL))) no("DATABASE_URL is not the prod branch");
  if (!host(env.NEON_AUTH_BASE_URL).startsWith(`${ENDPOINT}.`)) no("NEON_AUTH_BASE_URL is not the prod branch");
  if (!host(env.S3_ENDPOINT).startsWith(`${BRANCH}.`)) no("S3_ENDPOINT is not the prod branch");
  if (env.FILE_KEY_PREFIX !== "demo/") no("FILE_KEY_PREFIX is not demo/");
  if ((env.DEMO_SEED_PASSWORD ?? "").length < 12) no("DEMO_SEED_PASSWORD is shorter than 12 characters");
  if (env.RESEND_API_KEY) no("RESEND_API_KEY is set, so the seed would send emails");
}

/** The Student who gets the real inbox address for the email step of the demo (`DEMO_INBOX_EMAIL`). */
export const INBOX_STUDENT = "Engr. Liza Navarro, PECE";

/** The reset discards every row of `prod`. It stops when the branch holds an account that is not from the demo cast. */
export function assertOnlyDemoUsers(users: { name: string; email: string }[]): void {
  if (!users.length) throw new Error("demo reset stopped: the branch has no account, so it is not the demo.");
  const others = users.filter((u) => !u.email.toLowerCase().endsWith("@demo.thesisko.test") && u.name !== INBOX_STUDENT);
  if (others.length) throw new Error(`demo reset stopped: prod has ${others.length} account(s) outside the demo cast. They can be real. Ask the owner.`);
}
