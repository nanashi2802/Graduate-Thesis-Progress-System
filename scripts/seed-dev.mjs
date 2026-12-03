// Fake users for local development and the sign-in test (P0-E03, AD-A-006).
// Run: pnpm db:seed-dev. Needs DATABASE_URL, NEON_AUTH_BASE_URL and DEV_SEED_PASSWORD in .env.local.
// Fake data only (AGENTS.md §11). Every address ends in @example.test.
//
// 1. The first Coordinator cannot come from the app, because open sign-up is off and no
//    Neon API key is in use. So this script writes it into the Neon Auth tables (Neon Auth
//    role `admin`). Do this on a development branch only.
// 2. All other users come through `admin/create-user` with the Coordinator's session,
//    the same path the app uses (FR-ACC-05).
// 3. `stranger@example.test` gets a Neon Auth user but no app account. It acts as a Google
//    user that the Coordinator did not add (D-23).
// 4. One fake defense today for the Defense Day pages (R7c-d, step 3 below).
import { randomBytes, randomUUID, scrypt } from "node:crypto";
import { neon } from "@neondatabase/serverless";

try {
  process.loadEnvFile(".env.local");
} catch {}
const { DATABASE_URL, NEON_AUTH_BASE_URL: base, DEV_SEED_PASSWORD: password } = process.env;
if (!DATABASE_URL || !base || !password) {
  console.error("Set DATABASE_URL, NEON_AUTH_BASE_URL and DEV_SEED_PASSWORD in .env.local.");
  process.exit(1);
}
const sql = neon(DATABASE_URL);
const origin = "http://localhost:3000";

// The Better Auth password format: hex salt, colon, hex scrypt key.
function hashPassword(pw) {
  const salt = randomBytes(16).toString("hex");
  return new Promise((ok, fail) =>
    scrypt(pw.normalize("NFKC"), salt, 64, { N: 16384, r: 16, p: 1, maxmem: 128 * 16384 * 16 * 2 }, (e, k) =>
      e ? fail(e) : ok(`${salt}:${k.toString("hex")}`),
    ),
  );
}

async function authPost(path, body, cookie) {
  const res = await fetch(`${base}/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin, ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status} ${await res.text()}`);
  return res;
}

async function upsertAppUser(authUserId, name, email, role) {
  // An earlier test run can link the sign-in to an app account with another address. Keep that account: an insert
  // would break the unique sign-in link.
  const [linked] = await sql`select email from app.app_user where auth_user_id = ${authUserId}`;
  if (linked && linked.email !== email) return;
  await sql`insert into app.app_user (auth_user_id, full_name, email, role)
    values (${authUserId}, ${name}, ${email}, ${role})
    on conflict (email) do update set auth_user_id = excluded.auth_user_id, role = excluded.role, is_active = true`;
}

// 1. Bootstrap Coordinator.
const coordinatorEmail = "coordinator@example.test";
let [coord] = await sql`select id from neon_auth."user" where email = ${coordinatorEmail}`;
if (!coord) {
  coord = { id: randomUUID() };
  await sql`insert into neon_auth."user" (id, name, email, "emailVerified", "createdAt", "updatedAt", role)
    values (${coord.id}, 'Fake Coordinator', ${coordinatorEmail}, true, now(), now(), 'admin')`;
  await sql`insert into neon_auth.account (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt")
    values (${randomUUID()}, ${coord.id}, 'credential', ${coord.id}, ${await hashPassword(password)}, now(), now())`;
}
await upsertAppUser(coord.id, "Fake Coordinator", coordinatorEmail, "coordinator");

const signIn = await authPost("sign-in/email", { email: coordinatorEmail, password });
const cookie = signIn.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");

// 2. Users through the Coordinator path.
const users = [
  ["Fake Student", "student@example.test", "student"],
  ["Fake Adviser", "adviser@example.test", "adviser"],
  ["Fake Panel Member", "panel@example.test", "panel_member"],
  ["Fake Stranger", "stranger@example.test", null],
  ["Fake Defense Student", "defense.student@example.test", "student"],
];
for (const [name, email, role] of users) {
  let [u] = await sql`select id from neon_auth."user" where email = ${email}`;
  if (!u) {
    const res = await authPost("admin/create-user", { email, password, name, role: "user" }, cookie);
    u = (await res.json()).user;
  }
  if (role) await upsertAppUser(u.id, name, email, role);
  console.log(`${email}: ${role ?? "no app account"}`);
}
console.log(`${coordinatorEmail}: coordinator (Neon Auth admin)`);

// 3. One fake Proposal defense today (R7c-d, UX-P-07c), for the live check of P4 and A5. The Student is
//    `defense.student@example.test`. The Adviser is the account of `adviser@example.test`. The account of
//    `panel@example.test` is the Lead Panel Member, so it holds the verdict seat (FR-DEF-07). The appointment form
//    and both NDAs are verified (BR-08). The defense started 10 minutes before the run, so the sheets are open.
//    The script writes no row into an append-only table, and it skips this step when the thesis exists.
const appUserOf = async (email) =>
  (await sql`select u.id from app.app_user u join neon_auth."user" n on u.auth_user_id = n.id::text where n.email = ${email}`)[0]?.id;
const [studentId, adviserId, panelId, coordId] = await Promise.all(
  ["defense.student@example.test", "adviser@example.test", "panel@example.test", coordinatorEmail].map(appUserOf),
);
if (!studentId || !adviserId || !panelId || !coordId) throw new Error("defense: a seed sign-in has no app account.");
const [seeded] = await sql`select id from app.thesis_instance where student_user_id = ${studentId}`;
if (seeded) {
  console.log("defense: the fake defense thesis exists, skipped");
} else {
  const [tv] = await sql`select tv.id from app.template_version tv join app.milestone_template mt on mt.id = tv.milestone_template_id
    where mt.code = 'proposal' order by tv.version_no desc limit 1`;
  const [chair] = await sql`select id from app.app_user where role = 'panel_member' and is_active and id <> ${panelId} order by email limit 1`;
  const itemOf = async (code) =>
    (await sql`select id from app.template_required_item where template_version_id = ${tv.id} and form_code = ${code} limit 1`)[0]?.id ?? null;
  const [tdw05, tdw06] = await Promise.all([itemOf("TDW_05"), itemOf("TDW_06")]);
  const [thesisId, milestoneId, apptId, ndaLead, ndaChair, committeeId, attemptId] = Array.from({ length: 7 }, () => randomUUID());
  const start = new Date(Date.now() - 10 * 60 * 1000);
  const phtDate = new Date(start.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
  await sql.transaction([
    sql`insert into app.thesis_instance (id, student_user_id, adviser_user_id, title, degree_level, program_start_term, writing1_course, created_by_user_id)
      values (${thesisId}, ${studentId}, ${adviserId}, 'Fake Thesis for the Defense Day Check', 'masters', '2025-1', 'RSH_641', ${coordId})`,
    sql`insert into app.milestone_instance (id, thesis_instance_id, template_version_id, milestone_code, status)
      values (${milestoneId}, ${thesisId}, ${tv.id}, 'proposal', 'DEFENSE_SCHEDULED')`,
    sql`insert into app.document_record (id, milestone_instance_id, template_required_item_id, form_code, state)
      values (${apptId}, ${milestoneId}, ${tdw06}, 'TDW_06', 'verified')`,
    sql`insert into app.document_record (id, milestone_instance_id, template_required_item_id, form_code, subject_user_id, state)
      values (${ndaLead}, ${milestoneId}, ${tdw05}, 'TDW_05', ${panelId}, 'verified'), (${ndaChair}, ${milestoneId}, ${tdw05}, 'TDW_05', ${chair.id}, 'verified')`,
    sql`insert into app.committee (id, thesis_instance_id, kind, appointment_document_id, appointed_at)
      values (${committeeId}, ${thesisId}, 'evaluation_committee', ${apptId}, now())`,
    sql`insert into app.committee_member (committee_id, member_user_id, designation, status, nda_document_id, appointed_at)
      values (${committeeId}, ${panelId}, 'lead_panel_member', 'accepted', ${ndaLead}, now()), (${committeeId}, ${chair.id}, 'panel_chair', 'accepted', ${ndaChair}, now())`,
    sql`insert into app.defense_attempt (id, milestone_instance_id, attempt_no, proposed_date, scheduled_start_at, room_or_link, status)
      values (${attemptId}, ${milestoneId}, 1, ${phtDate}, ${start.toISOString()}, 'Room 501 (fake)', 'scheduled')`,
  ]);
  console.log(`defense: Proposal defense ${attemptId} today, /panel/defense/${attemptId}`);
}
