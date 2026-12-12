// Puts the Neon branch `prod` back to the start of the demo (owner, 12 Dec 2026). Run: pnpm db:reset-demo --yes
// It needs the Neon CLI (signed in), Node.js 22.18 or newer, and .env.prod-seed (git-ignored).
// WARNING: it discards every row on `prod`. It is for the time before the release only. It stops if it finds an account
// that is not from the demo cast. The address, the sign-in settings and the stored files of the branch stay.
import { execFileSync } from "node:child_process";
import { Pool } from "@neondatabase/serverless";
import { assertDemoTarget, assertOnlyDemoUsers } from "../../tests/demo/target.ts";

const PROJECT = "little-firefly-45033720";
const SNAPSHOT = "demo-snapshot";
const LIZA = "liza.navarro@demo.thesisko.test";

process.loadEnvFile(".env.prod-seed");
assertDemoTarget(process.env);
const inbox = process.env.DEMO_INBOX_EMAIL?.trim().toLowerCase() || undefined;

async function withDb(work) {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL_UNPOOLED });
  pool.on("error", () => {}); // the restore closes open connections
  try {
    return await work(pool);
  } finally {
    await pool.end();
  }
}
const run = (cmd, args, env = process.env) => execFileSync([cmd, ...args].join(" "), { shell: true, encoding: "utf8", env });
const neon = (...args) => run("neon", [...args, "--project-id", PROJECT]);

// The same guard as the seed, for the unpooled address that this script writes to.
assertDemoTarget({ ...process.env, DATABASE_URL: process.env.DATABASE_URL_UNPOOLED });
const branches = JSON.parse(neon("branches", "list", "-o", "json"));
const prod = branches.find((b) => b.name === "prod");
const snapshot = branches.find((b) => b.name === SNAPSHOT);
if (!prod || !snapshot) throw new Error(`demo reset stopped: the branch ${prod ? SNAPSHOT : "prod"} does not exist.`);

const users = await withDb(async (db) => (await db.query('select full_name as name, email from app.app_user union select name, email from neon_auth."user"')).rows);
assertOnlyDemoUsers(users);
if (!process.argv.includes("--yes")) {
  console.log(`Ready: prod goes back to ${SNAPSHOT}. All changes since then are lost. Nothing is changed yet. Run again with --yes.`);
  process.exit(0);
}

// Neon keeps the old branch when `prod` has a child branch. Then it needs a name for it.
const hasChild = branches.some((b) => b.parent_id === prod.id);
const keep = hasChild ? ["--preserve-under-name", `prod-before-${new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "")}`] : [];
neon("branches", "restore", "prod", snapshot.id, ...keep);

for (let left = 10; ; left--) {
  try {
    await withDb((db) => db.query("select 1"));
    break;
  } catch (e) {
    if (!left) throw e;
    await new Promise((ok) => setTimeout(ok, 3000));
  }
}

// The snapshot has the schema of its day. A fix that came later can have a migration.
run("pnpm", ["exec", "drizzle-kit", "migrate"]);

await withDb(async (pool) => {
  const db = await pool.connect();
  try {
    await db.query("begin");
    // Gate 1b of Juan is 3 days ago again, so the 7-day rule shows (BR-09). Fake data only; the table is append-only (INV-08).
    await db.query("alter table app.gate_action disable trigger gate_action_append_only");
    const dated = await db.query("update app.gate_action set created_at = now() - interval '3 days' where milestone_instance_id in (select id from app.milestone_instance where status = 'COMMITTEE_ENDORSED')");
    await db.query("alter table app.gate_action enable trigger gate_action_append_only");
    if (!dated.rowCount) throw new Error("Juan's Gate 1b was not found");
    // The old notices are read, so a new one stands out in the recording.
    await db.query("update app.notification set read_at = now() where read_at is null");
    if (inbox) {
      // Liza signs in with this address and gets the email of the demo (FR-NTF-02).
      for (const table of ["app.app_user", 'neon_auth."user"']) {
        const r = await db.query(`update ${table} set email = $1 where email = $2`, [inbox, LIZA]);
        if (r.rowCount !== 1) throw new Error(`Liza was not found in ${table}`);
      }
    }
    await db.query("commit");
  } catch (e) {
    await db.query("rollback");
    throw e;
  } finally {
    db.release();
  }
  const { rows } = await pool.query(`select u.full_name, m.milestone_code, m.status from app.milestone_instance m
    join app.thesis_instance t on t.id = m.thesis_instance_id join app.app_user u on u.id = t.student_user_id order by 1, m.opened_at`);
  console.table(rows);
});
console.log(`Done. ${inbox ? "Liza has the inbox address from DEMO_INBOX_EMAIL." : "DEMO_INBOX_EMAIL is not set, so Liza gets no email."} Each window must sign in again.`);
