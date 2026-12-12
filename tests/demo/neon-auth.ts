// The Neon Auth side of the demo seed. Steps 1 and 2 of scripts/seed-dev.mjs, with the demo password.
import { randomBytes, randomUUID, scrypt } from "node:crypto";
import { sql } from "drizzle-orm";
import type { CreateAuthUser } from "@/server/data/accounts";
import type { Db } from "@/server/data/db";

const password = () => process.env.DEMO_SEED_PASSWORD!;

// The Better Auth password format: hex salt, colon, hex scrypt key.
function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  return new Promise((ok, fail) =>
    scrypt(pw.normalize("NFKC"), salt, 64, { N: 16384, r: 16, p: 1, maxmem: 128 * 16384 * 16 * 2 }, (e, k) => (e ? fail(e) : ok(`${salt}:${k.toString("hex")}`))),
  );
}

async function post(path: string, body: unknown, cookie?: string) {
  const res = await fetch(`${process.env.NEON_AUTH_BASE_URL}/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://localhost:3000", ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status} ${await res.text()}`);
  return res;
}

/** The first Coordinator cannot come from the app (open sign-up is off), so this writes the sign-in. Role `admin`: AD-A-006. */
export async function bootstrapCoordinator(db: Db, p: { fullName: string; email: string }): Promise<{ authUserId: string; createAuth: CreateAuthUser }> {
  const id = randomUUID();
  const hash = await hashPassword(password());
  await db.transaction(async (tx) => {
    await tx.execute(sql`insert into neon_auth."user" (id, name, email, "emailVerified", "createdAt", "updatedAt", role)
      values (${id}, ${p.fullName}, ${p.email}, true, now(), now(), 'admin')`);
    await tx.execute(sql`insert into neon_auth.account (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt")
      values (${randomUUID()}, ${id}, 'credential', ${id}, ${hash}, now(), now())`);
  });
  const signIn = await post("sign-in/email", { email: p.email, password: password() });
  const cookie = signIn.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  return {
    authUserId: id,
    createAuth: async ({ name, email }) => {
      const res = await post("admin/create-user", { email, password: password(), name, role: "user", data: { emailVerified: true } }, cookie);
      return { authUserId: ((await res.json()) as { user: { id: string } }).user.id };
    },
  };
}
