# Database Branches, Demo Personas and Demo Files Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give production, development and the demo their own Neon branches. Seed the demo branch with a fixed cast of fictional personas whose thesis records are filled in step by step, with small demo files.

**Architecture:** A schema-only Neon branch `base` holds the migrated, empty schema. `prod` and `demo` are children of `base`. `dev` stays as it is. Before each demo, `demo` resets to `base`. A seed then runs the flow helpers (`tests/support/flow.ts`) for each Student, from account creation to the Student's story point. Each step goes through the real data layer with persona content (threads, replies, consultations, sheets, revision items) and real files. The cast and the content live in `demo/`. A Python tool makes the file kit from the same cast, and the kit is committed.

**Tech Stack:** Neon CLI (`neon` 8.x), Vercel CLI, Drizzle migrations, Vitest (demo config), Python 3 with Pillow, PyMuPDF and python-docx (tool only, not app dependencies).

**Spec:** The owner's requests of 11 and 12 Dec 2026 in this session, and the owner's persona table (Juan Dela Cruz, Engr. Liza Navarro, Dr. Elena C. Reyes, Engr. Marco V. Santos, Dr. Clara M. Mendoza, Dr. Arturo S. Cruz). The rules come from `AGENTS.md` §10 and §11, BR-01, BR-11, BR-15, BR-19, INV-08, INV-09 and NFR-10.

## Global Constraints

- Free tiers only (`AGENTS.md` §10). Neon Free: 1 GB database, 100 CU-hours, limited branches (`spec/PRD.md` §11). Each compute scales to zero.
- Personas are fictional (`AGENTS.md` §11). No real student, no real faculty name and no real manuscript. The owner checks the names against the department roster.
- Persona emails end in `.test`. Use `@demo.thesisko.test`.
- **No forced advance.** The seed changes a status only through the data-layer function that a screen calls. The one exception is the existing clock move on `gate_action` (BR-09 needs 7 days), which `tests/support/flow.ts` already does.
- Each demo file is 300 KB or smaller. The whole kit is 20 MB or smaller (157 files for the Students, plus the blank forms). NFR-10 types only: a manuscript is a PDF, a scan is a PDF, JPG or PNG, and a blank form is a `.doc` or `.docx`.
- Each scan and each manuscript page carries the mark `DEMO — NOT A VALID FORM` (BR-01).
- Show no grade and no grade equivalent (BR-15). Seeded rubric scores are plain numbers.
- The seed writes files only under `FILE_KEY_PREFIX=demo/` (INV-09: keys are write-once).
- The seed never runs against `prod` or `dev`.
- No co-author or AI attribution line in any commit (`AGENTS.md` §2). Commit only when the owner says so.
- The existing flow tests (`tests/unit/flow/milestone{1,2,3}.test.ts`) must pass with no change to their assertions.

## Branch layout (target)

| Neon branch | Parent | Used by | Data |
| :---- | :---- | :---- | :---- |
| `base` | `main`, schema-only | Parent of `prod` and `demo` | Empty. Migrated. |
| `prod` | `base` | Vercel Production | Real data after release |
| `demo` | `base` | Vercel Preview of git branch `demo` | Personas. Reset before each demo. |
| `dev` | `main` (exists) | Local `.env.local`, Vercel Preview, Vercel Development | Tests and `pnpm db:seed-dev` |
| `main` | root | Nobody | History up to 12 Dec 2026 |

Migrations: run them on `dev` first. On a release to git `main`, run them on `base` and `prod`. Before a demo, `scripts/demo-reset.sh` runs them on `base`, then resets `demo`.

## Demo cast

From the owner's table, plus one Master's Student for each stage. Engr. Liza Navarro stays Doctoral, as in the owner's table. Names marked *(new)* were revised on 12 Dec 2026. The owner checks them against the department roster.

**Faculty and staff**

| Account | Role | Rank | Seats in the demo |
| :---- | :---- | :---- | :---- |
| Dr. Arturo S. Cruz | Coordinator | Program Chair and GS Secretary | All theses |
| Dr. Elena C. Reyes, PECE | Adviser | Professor VI | Adviser of Katrina, Juan, Bea and Liza |
| Engr. Rafael G. Buenaventura, PECE *(new)* | Adviser | Associate Professor II | Adviser of Gabriel, Hannah and Nathaniel |
| Engr. Marco V. Santos, PECE, Ph.D. | Panel Member | Associate Professor IV | Lead Panel Member of Juan, Bea and Liza (M1, M2). Panel Chair of Liza (M3). |
| Dr. Clara M. Mendoza | Panel Member | Professor III | Cognate specialist. Member for Juan, Bea, Hannah, Liza, and Nathaniel (M3). |
| Dr. Josefina T. Valdez *(new)* | Panel Member | Professor II | Lead Panel Member of Gabriel, Hannah and Nathaniel. Member for Liza (M3). |
| Engr. Noel B. Katigbak, PECE *(new)* | Panel Member | Assistant Professor IV | Member for Gabriel, Nathaniel, and Liza (M3) |
| Dr. Isidro L. Panganiban *(new)* | Panel Member | Associate Professor I | Panel Chair of Nathaniel (M3). Member for Liza (M1, M2). Lead Panel Member of Liza (M3). |

Seats (`seatCount`): Milestones 1 and 2 need 2 Panel Members for a Master's Student and 3 for a Doctoral Student. The Final Panel needs 4 and 5. So the demo needs 5 Panel Members.

**Students (one for each stage)**

| Student | Degree | Thesis | Story point (`story`) | Status and records |
| :---- | :---- | :---- | :---- | :---- |
| Katrina M. Almonte *(new)* | MSCpE | *Smart Irrigation Scheduling with LoRa Soil Sensors* | `m1_review` | Milestone 1 `READY`. v1 and 3 advising copies. 3 open Adviser threads. 1 consultation. |
| Juan Dela Cruz | MSCpE | *EchoWood* | `m1_gate1b` | Milestone 1 `COMMITTEE_ENDORSED`. v1 and v2. All threads resolved. TDW 05 and 06 verified. Gate 1b dated 10 days ago, so a date proposal works live. |
| Bea L. Tolentino *(new)* | MSCpE | *Vision-Based Jeepney Passenger Counting on Edge Devices* | `m1_defense_day` | Milestone 1 `DEFENSE_SCHEDULED`, started 10 minutes before the seed run. TDW 03, 07 and OR verified. Sheets open. |
| Gabriel P. Evangelista *(new)* | MSCpE | *Low-Power Air Quality Mesh for Public Schools* | `m2_review` | Milestone 1 `CERTIFIED` with v3 linked to the accepted revision items. Milestone 2 `READY`: v1 with open Adviser threads. |
| Hannah D. Quiambao *(new)* | MSCpE | *Fall Detection for Elderly Care Using mmWave Radar* | `m2_defense_held` | Full Milestone 1. Milestone 2 `DEFENSE_HELD`, verdict "approved with revisions", 3 signed sheets verified, Minutes issued, 4 revision items, none linked. |
| Nathaniel C. Sarmiento *(new)* | MSCpE | *Predictive Maintenance of Water Pumps with Vibration Analytics* | `m3_review` | Full Milestones 1 and 2. Milestone 3 `COMMITTEE_APPOINTED`: v1 and v2, TDW 11, 4 NDAs. Gate 1b waits. |
| Engr. Liza Navarro, PECE | D.Eng - CpE | *Urban Estero Telemetry* | `m3_clearance` | Full Milestones 1 and 2. Milestone 3 `FINAL_APPROVED`. 5 of 7 clearance items done. The final copy waits for the Coordinator. The journal publication is missing. |

**Rules that shape these stories** (found in the code, they correct the first draft):

- A Student cannot upload while the status is `READY` (`uploadBlock`). So v2 follows an Adviser Return with a reason.
- A revision commit is possible only after the defense closes, because the manuscript is locked (BR-07). The close of Milestone 2 also opens Milestone 3. So Hannah stops before the close, and her revision items are not linked.
- A Panel Member cannot post a thread on Milestone 3 before Defense Day (FR-REV-04). So Nathaniel has Adviser threads only.
- Panel Members lose manuscript access when the final copy is verified (BR-21). So Liza's final copy stays unverified, and Marco can still open the manuscript.

**Seeded files** (commits plus scans)

| Student | M1 | M2 | M3 | Total |
| :---- | ----: | ----: | ----: | ----: |
| Katrina | 4 | | | 4 |
| Juan | 8 | | | 8 |
| Bea | 11 | | | 11 |
| Gabriel | 16 | 1 | | 17 |
| Hannah | 16 | 8 | | 24 |
| Nathaniel | 16 | 9 | 7 | 32 |
| Liza | 18 | 10 | 19 | 47 |
| **All** | | | | **143** |

The kit also holds 14 files for live uploads: Katrina v2; Juan TDW 03, TDW 07, OR; Bea three signed TDW 08 sheets and the certification; Gabriel v2; Hannah v3; Nathaniel TDW 03, TDW 12, OR; Liza the journal publication.

Each Student reaches its stage only through the steps before it. Each step writes the records the screens show.

## Earlier milestones: what a Student still sees

Records are never deleted (BR-19), so all Milestone 1 data stays in the database when Milestone 2 opens. What the Student can open from the screens differs:

| Record of an earlier milestone | Can the Student see it? | Where |
| :---- | :---- | :---- |
| Documents (scans, verification state, history) | Yes | `/student/documents`, History tab. It lists the deliverables of each earlier milestone. |
| Defense results (verdict, each member's rubric total and Action Taken) | The page works, but no screen links to it | `/student/defense/[defenseId]` reads any attempt of the Student's thesis. The dashboard links only the defense of the current milestone (`tracker.ts`, `defense` field). |
| Commits and threads (Submission PR) | The page works, but no screen links to it | `/student/pr/[prId]` reads any milestone of the thesis. The dashboard links only the current submission. |
| Grades | Never | BR-15: no grade and no grade equivalent. The Student sees rubric totals as plain numbers and the verdict, only after every sheet is verified (BR-11). |

`[CONFIRM]` Task 5 below adds links to the earlier defense results and Submission PRs. It is optional. It changes the Student screens, so the owner decides it separately.

## Review Focus

1. **The seed runs against the wrong branch** (a copied `.env.local`, for example). Expected: the seed stops before its first write. Task 3 tests `assertDemoTarget`.
2. **A kit file is missing or too large for a slot the seed asks for.** Expected: the seed stops with the missing path. The kit test fails on any file over 300 KB or of a wrong type. Tasks 2 and 3.
3. **The seed runs twice on the same `demo` branch without a reset.** Expected: it stops with "demo branch is not empty: run scripts/demo-reset.sh". Task 3 tests it.
4. **A story stops at the wrong place**, for example Juan's Gate 1b is not old enough, so the live date proposal fails. Expected: each `stopAt` point has a test that checks the status and the one action the demo does next. Task 3.
5. **The Defense Day persona's sheets are closed at demo time.** Expected: the defense starts 10 minutes before the seed run. Task 3 tests it.

---

### Task 1: Neon branches and Vercel environment variables (owner approves each step)

This task changes live services. Ask the owner before each numbered step.

**Owner update 2, 12 Dec 2026 (evening): three Students, a snapshot, and a recording on the live site.** This note wins over all text below.

- The cast is 3 Students (Juan, Gabriel, Liza) and 7 staff. Dr. Reyes advises all three. `prod` holds 72 files. The 7-Student version is in the branch `prod-seven-students`.
- `demo-snapshot` is the clean start. `pnpm db:reset-demo --yes` restores `prod` from it, runs new migrations, moves Juan's Gate 1b to 3 days ago, marks old notices as read, and gives Liza the address in `DEMO_INBOX_EMAIL` (`.env.prod-seed`). It stops if `prod` has an account from outside the cast.
- The address, sign-in settings and stored files of `prod` do not change in a reset.
- `sendEmail` skips `@demo.thesisko.test`, so the live demo sends no email that bounces.
- Still to do: merge `dev` into `main`, then point Vercel Production to `prod` (tell the owner first), and Preview and local work to `dev`.

**Owner update, 12 Dec 2026: one empty branch, `prod`, replaces `base` and `demo`.** The later steps are: separate production from `dev`, then seed `prod` with the demo data. This note wins where the steps below, Task 3 or Task 4 name `base` or `demo` as a branch. Revise those steps before you run them.

- Done: `prod` (`br-quiet-bonus-b3bgutfe`, endpoint `ep-super-king-b3e9gms6`), schema-only from `main`. All 51 tables have 0 rows. The counts of triggers, indexes, constraints, functions and enums match `main`.
- Done: the reference rows are copied from `main`: `app.milestone_template` (3), `app.template_version` (3), `app.template_required_item` (21), `app.rubric_indicator` (14) and `drizzle.__drizzle_migrations` (20). Copy them again before a new seed on an empty branch.
- Done: Neon Auth is on, with open sign-up off and the 4 trusted domains of `main`. A new branch has open sign-up on by default, so turn it off each time. The private bucket `thesis-files` has the CORS rule of `main`.
- Done: the demo seed ran on `prod` (7 Students, 8 staff, 143 files). The values are in `.env.prod-seed` (git-ignored).
- Differences from Tasks 2 and 3: the story runner is a new file, `tests/support/story.ts`, so `flow.ts` and its tests did not change. The kit has one blank form, not 13, because the app has the originals. The files for live uploads are in `demo/files/<student>/live/`. The seed refuses every target except `prod`, and it refuses a branch that has users.
- Still to do (owner approves first): point Vercel Production to `prod`. Change `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `NEON_AUTH_BASE_URL`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY`, then redeploy. Point Preview and local work to `dev`. On 12 Dec 2026, Production and Preview both used `main`.
- Still to do (owner): set the Google client and the Resend sender of `main` on Neon Auth of `prod`. It uses the shared Neon defaults now.

**Files:**
- Create: `.env.demo` (git-ignored, from `.env.example`)
- Modify: `.env.local` (point to `dev`; the values are in `.env.dev-branch`)
- Modify: `.env.example` (add `DEMO_SEED_PASSWORD`, `SEED_TARGET`, `DEMO_ENDPOINT_ID`, `BASE_DATABASE_URL_UNPOOLED` and a comment on the branch layout)

- [ ] **Step 1: Check the branch count.** Run `neon branches list --project-id little-firefly-45033720`. The Free plan must allow 3 more branches. If not, ask the owner which old branch to delete (`agent-a`, `agent-b` or `pre-0016-backup`).
- [ ] **Step 2: Make `base`.** Run `neon branches create --project-id little-firefly-45033720 --name base --parent main --schema-only`. Expected: the `app` and `neon_auth` tables exist, and `select count(*) from neon_auth."user"` returns 0. If the Free plan refuses schema-only branches, stop and report to the owner. Do not delete rows from a copy of `main`: the append-only triggers (BR-19) block deletes and truncates.
- [ ] **Step 3: Make `prod` and `demo`** with `--parent base`. Record each endpoint ID and Neon Auth base URL in the memory note `neon-project.md`.
- [ ] **Step 4 (owner, Neon console): turn on Neon Auth for `prod` and `demo` if it is off.** Settings: email and password, OTP verification, sign-up off, Google on (D-23). Trusted domains: `prod` gets `https://thesisko-pup.vercel.app` and `https://thesisko-tau.vercel.app`. `demo` gets the URL of the `demo` preview.
- [ ] **Step 5: Make the first Coordinator on `prod`.** The owner gives the name and email. Use the bootstrap step of `scripts/seed-dev.mjs` (step 1 only) with `DATABASE_URL` set to `prod`.
- [ ] **Step 6: Set the Vercel variables** with `vercel env add`. Do not print a value.

| Variable | Production | Preview (all) | Preview, branch `demo` | Development |
| :---- | :---- | :---- | :---- | :---- |
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `NEON_AUTH_BASE_URL` | `prod` | `dev` | `demo` | `dev` |
| `FILE_KEY_PREFIX` | `prod/` | `dev/` | `demo/` | `dev/` |

- [ ] **Step 7: Check.** Open `https://thesisko-pup.vercel.app` after a redeploy. Expected: only the new Coordinator can sign in. `coordinator@example.test` is refused.
- [ ] **Step 8: Log the decision.** Add a row to the `spec/PRD.md` decision log (next `D-` ID, "Owner"). It names the branch layout and the migration order.

### Task 2: Persona cast, story content and demo file kit

**Files:**
- Create: `demo/cast.json`
- Create: `demo/content.json`
- Create: `scripts/demo/make_demo_files.py`
- Create: `demo/files/<persona-slug>/<slot>.<ext>` and `demo/files/blank-forms/<FORM_CODE>.docx` (generated, committed)
- Create: `demo/DEMO_SCRIPT.md` (the presenter's steps: who signs in, which page, which file)
- Test: `tests/unit/demo/kit.test.ts`

**Interfaces:**
- Produces: `demo/cast.json`. Tasks 3 and 4 read it.

```ts
type Person = { fullName: string; email: string; rank: string };
type Story = "m1_review" | "m1_gate1b" | "m1_defense_day" | "m2_review" | "m2_defense_held" | "m3_review" | "m3_clearance";
type Cast = {
  coordinator: Person;
  advisers: Person[];                     // 2
  panelMembers: Person[];                 // 5
  students: (Person & {
    slug: string;                         // folder name in demo/files
    adviser: number;                      // index into advisers
    committee: { lead: number; members: number[] };                  // Milestones 1 and 2, indexes into panelMembers: 1 other member (Master's) or 2 (Doctoral)
    finalPanel?: { chair: number; lead: number; members: number[] }; // Milestone 3: 2 other members or 3
    degreeLevel: "masters" | "doctoral";
    programStartTerm: string;             // "2025-1"
    title: string;
    story: Story;
  })[];
};
```

- Produces: `demo/content.json`, the text of each Student's records. Task 3 reads it. One entry for each `slug` and milestone:

```ts
type MilestoneContent = {
  adviserThreads: { page: number; body: string; reply: string }[];   // 2 to 4
  panelThreads: { page: number; body: string; reply: string }[];     // 2 to 4
  changeNote: string;                                                 // note of commit v2
  consultations: { topic: string; recommendations: string }[];        // 1 to 3
  sheetComments: { member: "adviser" | "lead" | "chair" | "member"; body: string }[];
  verdict: "approved" | "approved_with_revisions";
  revisionItems: string[];                                            // when verdict has revisions
};
type Content = Record<string /* slug */, Partial<Record<"proposal" | "pre_final" | "final", MilestoneContent>>>;
```

- Produces: the slot name rule. A slot is `<milestone>/<item>`. `<milestone>` is `proposal`, `pre_final` or `final`. `<item>` is `manuscript-v1`, `manuscript-v2`, `manuscript-v3`, or a form code (`TDW_06`, `OR`, `CERTIFICATION`, `FINAL_COPY`). A form with one paper for each person adds a number: `TDW_05-1`, `TDW_08-2`. The file is `demo/files/<slug>/<milestone>/<item>.<ext>`. Manuscripts are `.pdf`. Scans are `.jpg`.

- [ ] **Step 1: Write `demo/cast.json`** from the Demo cast section. Emails: `<first>.<last>@demo.thesisko.test`, for example `juan.delacruz@demo.thesisko.test`.
- [ ] **Step 2: Write `demo/content.json`.** The text must fit each thesis title and read like real committee work, for example "p. 14: the sample size of 40 jeepney trips is too small for the 95% claim." Keep each body under 300 characters. Fill the milestones each Student passes or reaches.
- [ ] **Step 3: Write the failing test** `tests/unit/demo/kit.test.ts`:
  - `cast is fictional and safe`: every email matches `/@demo\.thesisko\.test$/`. No `fullName` contains "Fake". Emails are unique.
  - `cast fills every seat`: the committee has 2 Panel Members (Master's) or 3 (Doctoral). Each Student at `m3_*` has a Final Panel of 4 or 5. No person sits twice on one committee.
  - `content covers each story`: each Student has `MilestoneContent` for every milestone up to its story point.
  - `every kit file is allowed and small`: for each file under `demo/files/`, `uploadProblem({ kind, sha256: "0".repeat(64), size, contentType })` returns `null` (kind `manuscript`, `scan` or `form` from the slot), and `size <= 300 * 1024`.
  - `the kit is 20 MB or smaller`.
  - `every student has the slots of its story`: take the form codes from the template required items in `db/migrations/0003_*.sql` and later migrations. The number of files for each Student equals the Seeded files table plus its live uploads.
- [ ] **Step 4: Run** `pnpm test tests/unit/demo/kit.test.ts`. Expected: FAIL, no files.
- [ ] **Step 5: Write `scripts/demo/make_demo_files.py`.** Base it on `spec/spikes/fake_scans.py` (form text from `docs/reference/tdw-forms/text/`, fake ink marks). Rules:
  - Manuscripts: 4 to 6 pages. Title page with the persona name, title and degree. Each later version changes at least one visible paragraph and says "Revised (v2)" on the title page. The pages that the threads cite exist.
  - Scans: 1 page, grayscale JPG, about 100 DPI, quality about 60. The persona name is filled in. The signatures are scribbles.
  - Every page has the diagonal mark `DEMO — NOT A VALID FORM`.
  - Blank forms: one `.docx` for each code in `BLANK_FORMS` (`src/server/data/blank-forms.ts`), with the form title and "Demo copy".
  - `random.seed(7)`, so each run makes the same files.
- [ ] **Step 6: Run** `python -I scripts/demo/make_demo_files.py`, then `pnpm test tests/unit/demo/kit.test.ts`. Expected: PASS. If a file is too large, lower the DPI or the JPG quality.
- [ ] **Step 7: Write `demo/DEMO_SCRIPT.md`.** For each persona: the sign-in email, the page to open, what the audience sees, and the live action with its file. Examples: Juan proposes a defense date. Marco encodes Bea's sheet. Dr. Reyes returns Katrina's v1, and Katrina uploads v2. Dr. Cruz verifies one of Liza's clearance items.
- [ ] **Step 8: Commit** (owner says when): `demo: persona cast, story content and file kit (NFR-10, BR-01, BR-15)`.

### Task 3: Story runner and the demo seed

**Files:**
- Modify: `tests/support/flow.ts` (options, content, stop points)
- Modify: `tests/unit/flow/milestone3.test.ts` (move the Milestone 3 steps into `runMilestone3` in `flow.ts`; the assertions stay)
- Create: `tests/demo/target.ts`
- Create: `tests/demo/kit-files.ts`
- Create: `tests/demo/neon-auth.ts`
- Replace: `tests/demo/seed-demo.test.ts`
- Modify: `tests/demo/vitest.demo.config.ts` (load `.env.demo`)
- Modify: `package.json` (script `db:seed-demo`)
- Test: `tests/unit/demo/target.test.ts`, `tests/unit/flow/stories.test.ts`

**Interfaces:**
- Consumes: `demo/cast.json`, `demo/content.json` and the slot rule (Task 2).
- Produces, in `tests/support/flow.ts`:

```ts
type AppUserRow = typeof s.appUser.$inferSelect;
export type FileMeta = { sha256: string; size: number; contentType: string };
export type FlowCast = {
  coordinator: AppUserRow; adviser: AppUserRow; lead: AppUserRow; members: AppUserRow[];
  finalPanel?: { chair: AppUserRow; lead: AppUserRow; members: AppUserRow[] };
  student: { fullName: string; email: string; degreeLevel: "masters" | "doctoral"; programStartTerm: string; title: string };
  createAuth: () => Promise<{ authUserId: string }>;
};
export type FlowOptions = {
  cast?: FlowCast;                        // default: makeUser and the current fake names
  content?: Content[string];              // default: the current one-line fake texts
  files?: FilePort;                       // default: the current fake port
  fileMeta?: (slot: string) => FileMeta;  // default: { sha256: SHA, size: 100, contentType: "application/pdf" }
  stopAt?: Story;                         // default: run to the end of the milestone
  defenseStartsAt?: Date;                 // default: `${proposedDate}T02:00:00Z`
};
export async function runMilestone1(db: Db, opts?: FlowOptions): Promise<M1Result>;
export async function runMilestone2(db: Db, opts?: FlowOptions): Promise<M2Result>;
export async function runMilestone3(db: Db, opts?: FlowOptions): Promise<M3Result>;
export async function runStory(db: Db, story: Story, opts: FlowOptions): Promise<void>;
```

- Produces, in `tests/demo/target.ts`: `assertDemoTarget(env: NodeJS.ProcessEnv): void`. It throws unless `SEED_TARGET === "demo"`, `FILE_KEY_PREFIX === "demo/"`, and `DATABASE_URL` contains `DEMO_ENDPOINT_ID`.
- Produces, in `tests/demo/kit-files.ts`: `kitFor(slug: string): { fileMeta(slot: string): FileMeta; files: FilePort }`. `files.createUploadLink` calls the real `createUploadLink` from `src/server/files/storage.ts`, then PUTs the kit bytes whose SHA-256 matches `req.sha256` to the link URL with the link headers. `files.checkStoredFile` is the real one. `fileMeta` throws `missing demo file <path>` for an absent slot.
- Produces, in `tests/demo/neon-auth.ts`: `bootstrapCoordinator(p: Person): Promise<{ authUserId: string; cookie: string }>` and `createAuthUser(cookie: string, p: Person): Promise<{ authUserId: string }>`. Port them from steps 1 and 2 of `scripts/seed-dev.mjs`. The password is `DEMO_SEED_PASSWORD`.

**Stop points.** Each story runs the steps below in order and returns at its point. Steps marked *new* are not in `flow.ts` today.

| Step | Data-layer calls | Stop point after it |
| :---- | :---- | :---- |
| Advising copies *(new)* | `requestAdvisingCopyUpload`, `confirmScanUpload`, for TDW 01, 04, 02 | |
| Commit v1, Ready | `requestCommitUpload`, `confirmCommitUpload`, `markCommitReady`, `transitionMilestone` to `READY` | |
| Adviser threads *(new: from content)*, consultation 1 | `postThread`; `publishSlots`, `requestBooking`, `decideBooking`, log entry | `m1_review` |
| Adviser Return *(new)*, replies, v2, Ready | `transitionMilestone` to `RETURNED` with a reason, `replyToThread`, `confirmCommitUpload` with `addressesThreadIds`, `resolveThread`, `markCommitReady` | |
| Gate 1a, appointment, panel threads, Gate 1b | as today, for each seat of the committee | |
| Consultation 2, clock move to 10 days | as today | `m1_gate1b` |
| Date, TDW 03, 07, OR, confirm | as today, `startsAt = defenseStartsAt` | `m1_defense_day` |
| Sheets, verdict, revision items *(new)*, close | `saveSheet`, `recordVerdict`, `addRevisionItems`, `closeDefense` | |
| v3, accepted revisions, certification, data gathering | `confirmCommitUpload`, `linkRevisionToCommit`, `acceptRevision`, `CERTIFIED`, `approveDataGathering` | |
| Milestone 2: v1, Ready, Adviser threads | `runMilestone2` | `m2_review` |
| Milestone 2: Return, v2, gates, defense held, sheets verified, Minutes, 4 revision items | `runMilestone2`, before `closeDefense` | `m2_defense_held` |
| Milestone 2: close, v3, accepted revisions | `runMilestone2` | |
| Milestone 3: v1, Adviser threads, Return, v2, Gate 1a, Final Panel appointed | `runMilestone3` | `m3_review` |
| Milestone 3: gates, defense, close, Gate 2, `FINAL_APPROVED`, IPMO, RPO, copyright and conference certificate done, final copy uploaded | `runMilestone3` | `m3_clearance` |

- [ ] **Step 1: Write the failing test** `tests/unit/demo/target.test.ts`:
  - `refuses without SEED_TARGET=demo`: `expect(() => assertDemoTarget({ ...good, SEED_TARGET: undefined })).toThrow(/demo/)`.
  - `refuses a non-demo prefix`: `FILE_KEY_PREFIX: "prod/"` throws.
  - `refuses a URL of another endpoint`: `DATABASE_URL` with `ep-floral-violet-b3ftv724` throws.
  - `accepts the demo target`: `good` does not throw.
- [ ] **Step 2: Run** `pnpm test tests/unit/demo/target.test.ts`. Expected: FAIL, module not found. Implement `assertDemoTarget`. Run again. Expected: PASS.
- [ ] **Step 3: Move the Milestone 3 steps** from `tests/unit/flow/milestone3.test.ts` into `runMilestone3` in `flow.ts`. Run `pnpm test tests/unit/flow`. Expected: PASS with no assertion changed.
- [ ] **Step 4: Write the failing test** `tests/unit/flow/stories.test.ts`. For each story, run `runStory` on PGlite with the content of one demo Student, then check the state and the next demo action:
  - `m1_review`: status `READY`. 3 open threads. `transitionMilestone(adviser, mid, "ADVISER_ENDORSED")` is refused with code `open_threads` (INV-20).
  - `m1_gate1b`: Gate 1b complete. `proposeDefenseDate(student, mid, isoDay(-8))` succeeds (BR-09).
  - `m1_defense_day`: status `DEFENSE_SCHEDULED`. The attempt start is in the past. `saveSheet` by the Lead Panel Member succeeds.
  - `m2_review`: Milestone 1 `CERTIFIED`, with its verdict `approved_with_revisions` and its revision items accepted. Milestone 2 has open threads.
  - `m2_defense_held`: status `DEFENSE_HELD`. `listRevisionItems` shows 4 items with no linked commit. `closeDefense` by the Coordinator succeeds and opens Milestone 3.
  - `m3_review`: status `COMMITTEE_APPOINTED`. The Final Panel has 4 accepted seats. `postThread` by a Panel Member is refused.
  - `m3_clearance`: status `FINAL_APPROVED`. `clearanceView` shows 5 rows done. `final_copy` has evidence and is not done. `journal_pub` has no evidence. Run it with 3 Panel Members in Milestones 1 and 2 and 5 in the Final Panel.
- [ ] **Step 5: Run** `pnpm test tests/unit/flow/stories.test.ts`. Expected: FAIL, `runStory` not defined.
- [ ] **Step 6: Implement the options, the new steps and `runStory`** in `flow.ts`. Every upload gets its meta from `fileMeta(slot)`. The manuscript upload uses the key of the link from `requestCommitUpload`. Do not build the key by hand. With no `content`, the texts stay as they are today, so the old tests still pass.
- [ ] **Step 7: Run** `pnpm test tests/unit/flow`. Expected: PASS, the old and the new tests.
- [ ] **Step 8: Write `tests/demo/seed-demo.test.ts`.** Order:
  1. `assertDemoTarget(process.env)`.
  2. Stop with `demo branch is not empty: run scripts/demo-reset.sh` if `app.app_user` has any row.
  3. Make the Neon Auth users and app accounts of the Coordinator, the Advisers and the Panel Members (`neon-auth.ts`, then insert into `app.app_user`, as `seed-dev.mjs` does).
  4. For each Student: `runStory(db, student.story, { cast, content, ...kitFor(slug), defenseStartsAt })`. For `m1_defense_day`, `defenseStartsAt` is 10 minutes before now. `createAuth` calls `createAuthUser`.
  5. Print one line for each persona: the email and the home page.
- [ ] **Step 9: Point** `tests/demo/vitest.demo.config.ts` at `.env.demo`. Add `"db:seed-demo": "vitest run --config tests/demo/vitest.demo.config.ts"` to `package.json`.
- [ ] **Step 10: Run** `pnpm lint`, `pnpm typecheck` and the full `pnpm test`. Expected: all pass.
- [ ] **Step 11: Commit** (owner says when): `demo: story runner and persona seed (FR-ACC-04, FR-REV-02, FR-DEF-01, INV-08, INV-09, INV-20)`.

### Task 4: Reset script, demo deploy and the check

**Files:**
- Create: `scripts/demo-reset.sh`
- Modify: `AGENTS.md` §12 command table (the owner approves this edit, `AGENTS.md` §3)

- [ ] **Step 1: Write `scripts/demo-reset.sh`.** Steps: read `.env.demo` (it holds `BASE_DATABASE_URL_UNPOOLED`). Run `DATABASE_URL_UNPOOLED=$BASE_DATABASE_URL_UNPOOLED pnpm db:migrate`. Run `neon branches reset demo --parent --project-id little-firefly-45033720`. Run `pnpm db:seed-demo`. Stop on the first error (`set -euo pipefail`). Never print a secret.
- [ ] **Step 2: Run** `scripts/demo-reset.sh`. Expected: one line for each persona. Run it again. Expected: the same result, so the reset works.
- [ ] **Step 3 (owner approves): push the git branch `demo`** from `dev` (fast-forward only). Wait for the Vercel preview.
- [ ] **Step 4: Check in the browser** with `demo/DEMO_SCRIPT.md`. Expected:
  - Dr. Reyes sees Katrina in the Gate 1a queue, and Juan and Bea in the roster.
  - Juan proposes a defense date, and it is accepted.
  - Marco sees Bea's defense sheets open.
  - Gabriel's Documents History tab shows the Milestone 1 scans with the DEMO mark.
  - Liza's clearance page shows done and waiting items.
  - The production site shows none of these accounts.
- [ ] **Step 5: Add to `AGENTS.md` §12:** `Reset and seed the demo branch | scripts/demo-reset.sh` and the migration order line.
- [ ] **Step 6: Update the memory note** `neon-project.md` with the branch IDs, endpoints and the migration order.
- [ ] **Step 7: Commit** (owner says when): `demo: reset script and command docs`.

### Task 5 (optional, `[CONFIRM]` owner): links to earlier milestone records for the Student

Do this task only if the owner approves it. It changes the Student screens (FR-DEF-11, FR-DEF-12, FR-REV-02).

**Files:**
- Modify: `src/server/data/tracker.ts` (add `earlier: { code: MilestoneCode; prId: string; attemptIds: string[] }[]`)
- Modify: `src/app/student/dashboard/page.tsx` or `src/app/student/process/page.tsx` (a short "Earlier milestones" list)
- Test: `tests/unit/data/tracker.test.ts`

- [ ] **Step 1: Write the failing test** in `tests/unit/data/tracker.test.ts`: `lists earlier milestones with their PR and attempts`. After `runMilestone1` (Milestone 2 open), the Student's tracker `earlier` has one row with `code: "proposal"`, the Milestone 1 PR ID and one attempt ID. Another Student's tracker does not list it (NFR-01).
- [ ] **Step 2: Run** `pnpm test tests/unit/data/tracker.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `earlier`** in `tracker.ts` with the existing access check. Render it as links to `/student/pr/[prId]` and `/student/defense/[attemptId]`. Results stay hidden until BR-11 allows them. The existing defense page already does that.
- [ ] **Step 4: Run** `pnpm lint`, `pnpm typecheck` and `pnpm test`. Expected: PASS.
- [ ] **Step 5: Commit** (owner says when): `feat: Student links to earlier milestone records (FR-DEF-11, FR-REV-02, NFR-01)`.
