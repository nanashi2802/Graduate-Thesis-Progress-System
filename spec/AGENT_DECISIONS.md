# AGENT DECISIONS — autonomous build mode log

**Rule:** `AGENTS.md` §13.3. The agents write here. The human reads it to check and undo decisions.
**Undo a decision:** run `git log --grep <ID>` to find its commits, then `git revert` them. Check later decisions that cite its ID.

## Phase summaries

(`agent-a` adds one summary at the end of each phase, newest first: the decisions made, the risky ones, and what the human must check.)

### FR coverage check (P3-E07-T03, 24 Nov 2026)
The command found 35 FR IDs that no commit, source file or test cites by ID.
- **Role alias rows (no work):** FR-ADM-01 to 04, FR-ADV-01 to 03, FR-PAN-01 to 04, FR-STU-01 to 05, FR-SYS-01 to 04.
- **Built under other IDs (Must):** FR-CMT-05 (NDA and form open the manuscript, `scope.ts` `canReadManuscript`, INV-24, INV-33, BR-08), FR-DEF-02 (endorsement form: only partly built. The code sets the Prepared state, `documents.ts`. The prefilled PDF waits for the form pack, FR-DOC-05, Phase 4), FR-REV-06 (only the author resolves a thread, `manuscript.ts`, BR-05), FR-SCH-03 (meeting link after Confirmed, `consultations.ts`), FR-WFL-14 and FR-RPT-01 (gate record and append-only audit insert, FR-SYS-04, INV-08). The commits cite BR or INV IDs, not these FR IDs.
- **Phase 4 (§6):** FR-REV-09 (AD-A-037), FR-DOC-09, FR-NTF-10, FR-REV-14, FR-RPT-02, FR-RPT-03, FR-RPT-04.
- **Deferred (§9):** FR-AIA-01 (AI features) and FR-REV-10 (the paused pre-check).
- **Human must check:** the Must rows above are traced by file, not by FR ID. Confirm FR-SCH-03 and FR-CMT-05 in the browser. FR-REV-09 and FR-DEF-02 are only partly built (see AD-A-037 and the FR-DEF-02 note).

### Phase 3 (Track A, 23 Nov 2026)
- **Made:** AD-A-028 (Defense Day window), AD-A-029 and AD-A-030 (clearance), AD-A-031 (Gate 1b rule for a new Final Panel member). The Milestone 3 flow test runs from the open of Milestone 3 to CLEARED.
- **Risky:** AD-A-029 (copyright must be REGISTERED before CLEARED, a Student with APPLIED copyright is blocked; confirm with the Coordinator).
- **Human must check:** AD-A-031 skips INV-21 (FR-WFL-04, a Must) for a new Final Panel member; agent-r prefers that a new member marks the items accepted. The browser runs of all three flow tests still wait for a seeded sign-in (AD-A-025).

## Decisions

Copy this block for each decision. Newest last. IDs: `AD-A-nnn` for `agent-a`, `AD-B-nnn` for `agent-b`.

```markdown
### AD-A-001 — <short name>
- **Task:** <task ID>
- **Options:** <option 1>; <option 2>
- **Decision and reason:** <the option, with spec IDs>
- **Risk:** low / medium / high, and why
- **Undo:** <what to revert or change>
```

### AD-A-001 — Query and migration tool: Drizzle ORM and drizzle-kit
- **Task:** P0-E02-T01
- **Options:** Drizzle ORM + drizzle-kit (SQL migration files); Kysely + hand-written SQL migrations; Prisma; plain `@neondatabase/serverless` with raw SQL.
- **Decision and reason:** Drizzle ORM with the `@neondatabase/serverless` driver, and drizzle-kit for migrations. The migrations are plain SQL files in `db/migrations/`, so a human can read and edit them, and triggers and grants for append-only tables (`ERD.md` §1, BR-19) go in as custom SQL. Drizzle gives typed queries for the one server-side data layer (NFR-01). It has no engine binary and no paid service, and it runs on Vercel functions (PRD §11.2). Prisma needs an engine and is heavier. Kysely needs a separate migration runner.
- **Risk:** low. The schema is standard Postgres. The SQL files stay valid with any other tool.
- **Undo:** revert the commits with AD-A-001. Keep `db/migrations/*.sql` and run them with another runner.

### AD-A-002 — Data-layer tests run on PGlite, not on Neon
- **Task:** P0-E02-T02, P0-E02-T03
- **Options:** tests on a Neon branch (needs a secret in CI); tests on PGlite (Postgres compiled to WASM, in memory); mock the database.
- **Decision and reason:** PGlite (`@electric-sql/pglite`, dev dependency only). The tests apply the real migration files, so they test the real SQL. CI needs no secret (`ci.yml` says it needs none), and the public repository holds no database URL (AGENTS.md §11). Mocks would not test access checks against real rows (NFR-01).
- **Risk:** low. PGlite is real Postgres 17, but it lacks some extensions. Neon-only behavior (Neon Auth schema) needs a manual check on Neon.
- **Undo:** revert the commits with AD-A-002. Point the test helper at a Neon branch URL.

### AD-A-003 — Neon branch for agent-a in Phase 0
- **Task:** P0-E02-T02
- **Options:** make a Neon branch `agent-a` now (AGENTS.md §13.8); use the URL in `.env.local` (branch `main`) until agent-b also needs the database.
- **Decision and reason:** Use the existing `.env.local` URL for Phase 0. §13.8 asks for own branches only "when both builders need the database". In Phase 0, agent-b works on Vercel, email and the spike report, not on the database. No Neon API key or `neonctl` sign-in is available to make a branch. The first migration adds only the `app` schema, one enum and one empty table.
- **Risk:** medium. A migration runs on the database of branch `main`. Before Phase 1, the human (or agent-a, with a Neon API key) must make branches `agent-a` and `agent-b` and put their URLs into each worktree `.env.local`.
- **Undo:** on Neon `main`, run `DROP SCHEMA app CASCADE; DROP SCHEMA drizzle CASCADE;`.

### AD-A-004 — Neon Auth SDK package: `@neon/auth`
- **Task:** P0-E03-T01
- **Options:** `@neon/auth` 0.8 (the Neon docs reference page); `@neondatabase/auth` 0.7 beta (the older name in the neon-js guide)
- **Decision and reason:** `@neon/auth`. The Neon docs for the Next.js server SDK use it, and it is the newer version. It wraps Better Auth (PRD §11.2: "Neon Auth (managed Better Auth)"). The server makes the instance on first use, so `next build` works in CI with no secrets.
- **Risk:** low. The SDK is pre-1.0, so its API can change. The SDK is used only in `src/server/auth/` and the login form.
- **Undo:** revert the commits with AD-A-004.

### AD-A-005 — The app account is the `app_user` row, not the Neon Auth user
- **Task:** P0-E03-T02, P0-E03-T03
- **Options:** block unknown Google users in the Neon Auth settings; block them in the app
- **Decision and reason:** Block in the app. Neon Auth has `disableSignUp` for email and password (it is on), but the Neon project settings show no such switch for the shared Google provider. So a Google sign-in with a new email can make a row in `neon_auth.user`. The app treats only an `app_user` row that the Coordinator made as an account (FR-ACC-04, FR-ACC-05, D-23). After each sign-in, a user with no `app_user` row, or a deactivated one, is signed out at once and sees the reason. The first sign-in links `app_user.auth_user_id` by the email address. A linked row never moves to another Neon Auth user.
- **Risk:** medium. A stray `neon_auth.user` row can stay for a Google user who has no account. It has no access, because each portal and each data-layer call needs an `app_user` row. The human must check with a real Google user (P0-E03-T03, open item). Linking by email trusts the email that Neon Auth gives. For Google, Google verifies the email.
- **Undo:** revert the commits with AD-A-005. If Neon adds a Google sign-up switch, turn it on as well.
- **Update (12 Dec 2026, owner, pull request #144):** a stray user held its address, so the Coordinator could not make an account with it or change an email to it. The app now deletes a stray user with SQL in `neon_auth."user"`: at sign-in after the sign-out, and before the Coordinator uses the address. A stray user has no `app_user` row and no password. **Risk:** medium. The delete is permanent: a revert does not bring the users back, but the person can sign in with Google again. The SQL depends on the Neon Auth tables and on ON DELETE CASCADE, so a Neon change can break it. At sign-in a failed delete is only logged, but in a Coordinator action it stops the action. A user with a password and no account (a save that stopped halfway) still holds its address, and only a manual delete in Neon clears it.

### AD-A-006 — Coordinator path and the bootstrap Coordinator
- **Task:** P0-E03-T02
- **Options:** the Neon REST API (`POST /projects/{id}/branches/{id}/auth/users`, needs a Neon API key); the Better Auth admin plugin (`admin/create-user`, needs an admin session); write the users into the Neon Auth tables
- **Decision and reason:** The app makes users with `admin/create-user` and the signed-in Coordinator's session (`src/server/auth/admin.ts`, `createAccount`). The Coordinator's Neon Auth user has the role `admin`. This needs no extra secret. The first Coordinator cannot come from the app, and no Neon API key is available. So `pnpm db:seed-dev` writes the fake bootstrap Coordinator into `neon_auth.user` and `neon_auth.account` (Better Auth scrypt password format), then makes the other fake users through `admin/create-user`. Fake users use `@example.test` and the password in `DEV_SEED_PASSWORD` (`.env.local` only).
- **Risk:** medium. The direct write depends on the Neon Auth table shape, and it is for a development branch only. For the pilot, the human makes the first real Coordinator in the Neon console (Auth, Users) and selects "Make admin". `neonCreateAuthUser` is not yet run live from the app. P1-E03 runs it from `/coordinator/users`.
- **Undo:** revert the commits with AD-A-006. Remove the fake users in the Neon console.

### AD-A-007 — Storage client: AWS SDK for JavaScript v3
- **Task:** P0-E04-T01
- **Options:** `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner`; a small S3 signer such as `aws4fetch`; hand-written SigV4
- **Decision and reason:** The AWS SDK. Neon Object Storage is S3-compatible (PRD §11.2), and the SDK signs `If-None-Match`, `x-amz-checksum-sha256`, size and type into the link. Tests on Neon storage proved each guard (`spec/BUILD_PLAN.md` §2.7). It is used only in `src/server/files/` and one script. No paid service.
- **Risk:** low. The SDK is large, but only server code loads it.
- **Undo:** revert the commits with AD-A-007. Replace `storage.ts` with another signer.

### AD-A-008 — CORS rule and test key prefix on `thesis-files`
- **Task:** P0-E04-T02
- **Options:** keep the bucket rule `*` (it allowed all origins and DELETE); allow only the app origins
- **Decision and reason:** Only `http://localhost:3000`, `https://thesisko-tau.vercel.app` and `https://thesisko-*-yushinbjornmatsuda-9110s-projects.vercel.app` (AD-B-001). Methods GET, HEAD and PUT. No DELETE, because the app never deletes (BR-19). The rule is in `scripts/set-storage-cors.mjs` (`pnpm storage:cors`). Test files use the new `FILE_KEY_PREFIX` (`agent-a` in this worktree, AGENTS.md §13.8).
- **Risk:** low. The preview pattern lets any preview of this Vercel project use the bucket, which is intended. A new domain needs a new rule. CORS does not stop a holder of a valid signed link outside a browser; the short link life does.
- **Undo:** edit the origin list and run `pnpm storage:cors` again.
- **Update (6 Dec 2026, owner):** the production address is now `https://thesisko-pup.vercel.app`. The rule and the script add it and keep `https://thesisko-tau.vercel.app`, which Vercel still serves. Production `APP_URL` names the new address. Neon Auth trusted domains need the new address too (owner, Neon console).
- **Update (11 Dec 2026, owner):** the production domain is now `thesisko-pup.me` (D-36). The rule on the bucket and the script add `https://thesisko-pup.me` and `https://www.thesisko-pup.me`. They keep the two `vercel.app` addresses.

### AD-A-009 — Spike screen `/coordinator/spike-files` and the PDF viewer
- **Task:** P0-E04-T03
- **Options:** a test-only route; a spike screen in the Coordinator portal
- **Decision and reason:** A spike screen in the Coordinator portal, so the portal gate and the server-side Coordinator check (NFR-01) protect it. It is not in `SITEMAP.md`. P1-E06 removes it when commit uploads exist. The viewer uses `react-pdf` (PRD §11.2) and `pdfjs-dist` at the same version, with `disableAutoFetch` and `disableStream`, so pdf.js reads only the byte ranges of the page in view (PRD §11.3 rule 2).
- **Risk:** low. Spike code only.
- **Undo:** delete `src/app/coordinator/spike-files/`.
- **Status:** removed in P3-E07-T06 (issue #55). The route signed a read link for any key (INV-24).
### AD-B-001 — Vercel project name, settings and origins
- **Task:** P0-E05-T01
- **Options:** name `thesisko` (same as the Neon project); a longer name from the repository
- **Decision and reason:** Project `thesisko` in the personal Hobby scope. Vercel gave the production domain `thesisko-tau.vercel.app`, because `thesisko.vercel.app` is taken. Framework preset `nextjs`. Node.js `24.x` (the current LTS; `package.json` asks for 22 or newer). The Git production branch stays `main` (`AGENTS.md` §13.8). CORS origins sent to `agent-a`: the production origin, `https://thesisko-*-yushinbjornmatsuda-9110s-projects.vercel.app` for previews, and `http://localhost:3000`.
- **Risk:** low. The domain name can change later with a custom domain. Then the CORS rule must change too.
- **Undo:** Rename or delete the Vercel project. Update the CORS rule on `thesis-files`.
- **Update (11 Dec 2026, owner):** the project has the custom domain `thesisko-pup.me` (D-36). The CORS rule has it (AD-A-008).

### AD-B-002 — Resend through its REST API, with no SDK
- **Task:** P0-E05-T04
- **Options:** add the `resend` package; call `https://api.resend.com/emails` with `fetch`
- **Decision and reason:** `fetch`. One POST is all Phase 0 needs. It adds no dependency (`AGENTS.md` §10) and needs no change to `package.json`.
- **Risk:** low. P2-E04 can add the SDK if batch sends or webhooks need it.
- **Undo:** Replace `sendEmail` in `src/server/notify/email.ts`.

### AD-B-003 — Daily job time and access
- **Task:** P0-E05-T02, P0-E05-T03
- **Options:** schedule `0 0 * * *`; another hour
- **Decision and reason:** `0 0 * * *`. Hobby runs it between 00:00 and 00:59 UTC, which is 08:00 to 08:59 PST, at the start of the work day (NFR-11). The route accepts only `Authorization: Bearer <CRON_SECRET>`. With no `CRON_SECRET`, it refuses every request (fail closed).
- **Risk:** low.
- **Undo:** Change `vercel.json`.

### AD-B-004 — Test email through `NOTIFY_TEST_TO`
- **Task:** P0-E05-T04
- **Options:** a separate test route; an optional variable that makes the daily job send one email
- **Decision and reason:** The optional variable `NOTIFY_TEST_TO` in `.env.example`. It adds no new route to secure. It proves the cron and the email in one run. The email holds the event, the next action, the deadline and a link only (FR-NTF-02, `AGENTS.md` §10). Remove the variable in Vercel after the spike.
- **Risk:** low. In Vercel, `NOTIFY_TEST_TO` is `delivered@resend.dev`, the Resend test address. It proves the send and puts no personal address in Vercel. With `onboarding@resend.dev`, Resend sends only to that address or to the account owner.
- **Undo:** Remove the variable, and remove the test branch in `src/server/notify/daily.ts`.
- **Update (11 Dec 2026, owner):** Production sends from the verified domain `mail.thesisko-pup.me` (D-36), so it can send to any address. Preview still uses `onboarding@resend.dev`.

### AD-B-005 — Start the P1-E04 domain part before the Phase 1 gates
- **Task:** P1-E04-T01, P1-E04-T02
- **Options:** wait for the Phase 1 gates (`BUILD_PLAN.md` §1: ERD v1.1 approved, spike report accepted); write the pure code now as look-ahead work
- **Decision and reason:** Write it now. §8 says Track B starts Phase 1 with this part, and the code has no database, no route and no dependency. It follows ERD v1.1 §7.1 as written. If the human changes the ERD, only `src/server/domain/` and its tests change.
- **Risk:** low. The code is pure and nothing calls it yet.
- **Undo:** Revert the commits with this ID. Delete `src/server/domain/`.

### AD-B-006 — Return purpose for the Coordinator (BR-13)
- **Task:** P1-E04-T02
- **Options:** trust the Coordinator with no check; ask the Coordinator to pick a purpose (`compliance`, `eligibility`) when they Return
- **Decision and reason:** `checkReturn` takes a `purpose`. A Coordinator Return must be `compliance` or `eligibility` (BR-13, INV-19). The Adviser and Panel Members can Return for content. ERD v1.1 has no column for the purpose. `agent-a` decides whether `gate_action` stores it (P1-E04 wiring). Until then the purpose is a UI choice only.
- **Risk:** medium. The purpose is not stored, so an audit cannot show it. The human must check whether BR-13 needs it on the record.
- **Undo:** Remove the `purpose` check in `src/server/domain/gates.ts`.

### AD-B-007 — `DEFENSE_HELD` needs the verdict
- **Task:** P1-E04-T01
- **Options:** set `DEFENSE_HELD` at the start time and the verdict later; set `DEFENSE_HELD` when the Lead Panel Member or Panel Chair records the verdict
- **Decision and reason:** The verdict. ERD §7.1 gives the actor as the Lead Panel Member or Panel Chair with guard INV-15, which is the verdict rule. So the verdict and the status change happen together. A Disapproved verdict then moves the milestone back to `DRAFT` (system step, FR-WFL-09), and `CLOSED` refuses a Disapproved attempt.
- **Risk:** low. It matches ERD §7.1 and §7.2 (`defense_attempt` stays `held` when Disapproved).
- **Undo:** Change the `DEFENSE_SCHEDULED` to `DEFENSE_HELD` guard in `src/server/domain/milestone.ts`.

### AD-A-010 — The auth proxy blocks admin, sign-up and delete paths
- **Task:** P0-E03 (fix from the agent-r review of #4)
- **Options:** pass every path to Neon Auth; block the paths the browser never needs
- **Decision and reason:** `/api/auth/admin/*`, `/api/auth/sign-up/email` and `/api/auth/delete-user` return 404 (`src/server/auth/blocked-paths.ts`). The Coordinator's Neon Auth role is `admin` (AD-A-006), so without the block the browser could call remove-user or impersonate. That breaks "accounts are deactivated, never deleted" (FR-ACC-06, ERD §1, BR-19). Sign-up is off anyway (D-23). The server still calls `admin/create-user` directly with the SDK.
- **Risk:** medium. The block covers only this app's proxy. The Neon Auth base URL is public, so a Coordinator session token sent straight to Neon Auth could still call admin paths. Only the Coordinator has that token. P1-E03 must check whether the session cookie works on the Neon Auth host directly, and log the result.
- **Undo:** revert the commits with AD-A-010.

### AD-B-008 — Shared UI parts get the epic ID P1-E14
- **Task:** P1-E14 (Track B, Phase 1 step 2)
- **Options:** put the tasks under P1-E11 (dashboards); add a new epic P1-E14
- **Decision and reason:** A new epic P1-E14. `spec/BUILD_PLAN.md` §8 names the work, but §3 has no epic for it. P1-E11 waits for P1-E10, and the shared parts are needed earlier by P1-E05 to P1-E09. The ID rule of §0 needs an epic ID for each task.
- **Risk:** low. It is a label in the plan only.
- **Undo:** Move the tasks of §3.2 into another epic and rename the IDs in the commit messages.

### AD-B-009 — Apply the DESIGN.md v0.1 tokens and fonts now
- **Task:** P1-E14-T01
- **Options:** wait for the owner to close DESIGN.md D-01 (gold hex) and D-02 (IBM Plex Sans, warm neutrals); apply the draft values now
- **Decision and reason:** Apply the draft values now: PUP Gold `#F4C430`, Source Serif 4, IBM Plex Sans and IBM Plex Mono through `next/font/google` (self-hosted at build, NFR-06), and the warm neutral ramp. Every screen from P1-E03 on needs the tokens. All values sit in `src/app/globals.css` and `src/app/layout.tsx`, so a later change is one place.
- **Risk:** low. D-01 and D-02 are still `[CONFIRM]`. If the owner picks other values, only the token values change.
- **Undo:** Change the values in `src/app/globals.css` (`@theme` and `:root`) and the fonts in `src/app/layout.tsx`.

### AD-B-010 — Component tests render to static HTML, with no new test library
- **Task:** P1-E14-T02 to T05
- **Options:** add `@testing-library/react` and `jsdom`; render with `react-dom/server` `renderToStaticMarkup` in the Node test environment
- **Decision and reason:** `renderToStaticMarkup`. The shared parts are mostly markup: labels, tones, `aria-disabled`, `aria-describedby`. Static HTML checks these with no new dependency (AGENTS.md §10) and no change to `package.json`, which `agent-a` owns. Click behavior comes from Base UI `focusableWhenDisabled`, and the P1-E13 end-to-end tests cover it.
- **Risk:** low. Interaction tests come later with Playwright.
- **Undo:** Add the test library in a later task. The static tests stay valid.

### AD-A-011 — Start Phase 1 before the §1 gates are signed
- **Task:** P1-E01
- **Options:** wait for the human to approve ERD v1.1, BR-21 and INV-33, DESIGN D-01 and D-02, and the P0 spike report (`BUILD_PLAN.md` §1); build on the drafts now
- **Decision and reason:** Build now on `ERD.md` v1.1 as written, with the BR-21 / INV-33 default (access ends at the `final_copy` record). AGENTS.md §13.3 says to decide the §1 gates. AD-B-005 and AD-B-009 already did the same for the domain code and the design tokens. The P0 report (P0-E06) is not done yet. The only Phase 1 schema input from it is the 50 MB limit (AS-11), which stays as the proposed value in one constant.
- **Risk:** medium. If the human changes the ERD, the migrations need a new migration on top (never an edit of an applied one).
- **Undo:** revert the commits with AD-A-011, or add a migration that changes the tables.

### AD-A-012 — Phase 1 table set, with triggers in a custom migration
- **Task:** P1-E01-T01 to T05
- **Options:** all ERD tables now; only the tables each epic needs; the Phase 1 tables now
- **Decision and reason:** The Phase 1 tables now (`BUILD_PLAN.md` §3.3 scope). P1-E01 says "all Phase 1 tables". Later tables wait for their epics, so the schema has no unused tables. Drizzle writes tables, keys and checks. Rules that need a trigger (INV-02, INV-03, INV-05, INV-08, INV-26, INV-34) go into one custom SQL migration. INV-08 uses triggers that refuse UPDATE, DELETE and TRUNCATE, not grants, because the app and the migrations use the same Neon role now.
- **Risk:** low. Triggers are plain Postgres. A separate app role with INSERT and SELECT only is still a good second layer later.
- **Undo:** revert the commits with AD-A-012.

### AD-B-011 — The Coordinator records a seat's Accepted or Declined status
- **Task:** P1-E05-T01
- **Options:** the Panel Member accepts or declines in the system; the Coordinator records the member's answer
- **Decision and reason:** The Coordinator. FR-CMT-03 lists only screen C3 (Coordinator). The Dean assigns on paper (FR-CMT-04), so the answer comes to the office, not to the system. The pure check `checkSeatStatus` takes the actor role, so a later change is one line.
- **Risk:** low. If the owner wants members to answer in the system, add `panel_member` (own seat only) to the check and a P1 screen action.
- **Undo:** Change `checkSeatStatus` in `src/server/domain/committee.ts`.

### AD-B-012 — Document states follow ERD §7.2 strictly, with three actors
- **Task:** P1-E07-T01
- **Options:** allow `not_started` to `scan_uploaded` for documents with no prefill (for example the OR); keep the ERD path, where each document passes `prepared`
- **Decision and reason:** Keep the ERD path. The data layer sets `prepared` (actor `system`) when it opens a deliverable that has no prefilled form. The actors are `system` (prefill, lock on upload), `uploader` (the Student, or the Coordinator for TDW 05, 06 and 11, FR-CMT-04) and `coordinator` (received, verified, mismatch, Return). A strict path is easier to loosen later than to tighten.
- **Risk:** low. The data layer must write the `prepared` step for the OR and other blank uploads. P1-E07 wiring must do this.
- **Undo:** Add a `not_started` to `scan_uploaded` row in `src/server/domain/documents.ts`.

### AD-B-013 — What "done" means for each checklist item (FR-DOC-08)
- **Task:** P1-E07-T03
- **Options:** every item must be `verified`; scans count once locked, and only the appointment form, the NDAs and the OR must be `verified`
- **Decision and reason:** The second option. FR-DOC-08 says "TDW 07 scan" and "OR verified", so it treats the scan and the OR differently. The appointment form and the NDAs must be verified because BR-08 opens the manuscript only after they are recorded. A scan in `mismatch` still counts, because BR-12 says a mismatch never stops a defense. TDW 03 counts once locked.
- **Risk:** medium. The owner may want TDW 03 or the defense-form scan verified before the date is confirmed. Then the date waits for the Coordinator's paper check.
- **Undo:** Change `submitted(...)` to `verified(...)` for that item in `src/server/domain/checklist.ts`.
- **Update (7 Dec 2026, owner, issue #132):** the Coordinator uploads TDW 05, 06 and 11 and scans the signed paper, so a separate Verify of their own scan checks nothing. A Coordinator upload of these forms now asks for the confirmation "The scan matches the signed paper" and goes straight to `verified` (FR-DOC-06, BR-19). The checklist rule above does not change. Risk: a wrong file uploaded by mistake is final, as with a wrong Verify. Code: `confirmScanUpload` in `src/server/data/documents.ts`.

### AD-B-014 — Event texts live in code until FR-NTF-10
- **Task:** P1-E12-T01
- **Options:** store the email texts in the ERD template table (`event_code`, `version_no`) now; keep fixed texts in `src/server/notify/events.ts` now
- **Decision and reason:** Fixed texts in code. FR-NTF-10 (edit and version the wording) is priority C and sits in Phase 4 (`spec/BUILD_PLAN.md` §6). FR-NTF-02 needs fixed templates with no free text, and constants meet it. A test checks that no text holds a verdict, score or link word (FR-NTF-03, BR-15).
- **Risk:** low. When Phase 4 adds FR-NTF-10, the constants become the first template version.
- **Undo:** Load the texts from the template table in `buildNotificationEmail`.

### AD-B-015 — Reminder days that FR §3 leaves open (B2, B6)
- **Task:** P2-E04-T01 (look-ahead)
- **Options:** for B2 and B6, any days, because FR §3 gives none
- **Decision and reason:** B2 fires 7 days before the target date and 1 day after it. B6 fires 90 and 30 days before the residency end date. Each rule fires on exact days, so one daily run sends each reminder once with no extra state. All days sit in `REMINDER_DAYS` in `src/server/notify/reminders.ts`. B1 is not open: FR §3 sets it to 7 days before the defense. The code follows FR §3, and the deadline in the email is the printed-copies due date. The B1 text is "Printed copies are due soon", so it stays true when the due days change.
- **Correction (22 Nov 2026, after the agent-r review of #8):** the first version sent B1 7 days before the due date (14 days before the defense). That broke FR-NTF-06, and no B1 was sent when the date was confirmed less than 14 days ahead.
- **Risk:** low. B2 stays off until a target date exists (G24). B6 uses the unverified residency limit (R7).
- **Undo:** Change `REMINDER_DAYS`, or move the days into `template_version`.

### AD-B-016 — One pure module for the TDW 08, TDW 10 and TDW 13 sheet rules
- **Task:** P2-E02-T01 (look-ahead). P1-E09 (`agent-a`) and P3-E01 use it too.
- **Options:** each epic writes its own sheet rules (P1-E09 TDW 08, P2-E02 TDW 10, P3-E01 TDW 13); one pure module in `src/server/domain/evaluation.ts` for all three forms now
- **Decision and reason:** One module now. The three forms share INV-14, INV-16, BR-11 and FR-DEF-07. Only the score part differs (TDW 10 has comment boxes only). `src/server/domain/` belongs to `agent-b`, and P1-E09 is the next user of the rules. The expected sheets come from the appointed members, plus the Adviser at Proposal and Pre-Final (FR-DEF-06). A substitute takes the absent member's sheet (FR-CMT-06). So the count follows FR §3 when the committee has its template size. Scores are from 0 to the line weight (ERD `evaluation_score.score`). The total is the plain sum, with no grade equivalent (BR-15).
- **Risk:** low. `agent-a` can wire it in P1-E09 or keep its own rules. The verdict and the close stay in `milestone.ts`.
- **Undo:** revert the commits with AD-B-016.

### AD-B-017 — The Final Panel has one seat more than its size: the Panel Chair
- **Task:** P1-E13-T01 (look-ahead). It changes `seatCount` in `src/server/domain/committee.ts` (P1-E05-T01).
- **Options:** store 4 / 5 in the Final template and relabel the C8 field; or keep the FR §3 and ERD value (3 / 4, "besides the Chair") and add the Chair seat in `seatCount`
- **Decision and reason:** Keep the spec value. FR §3 defines the Final size as the Panel Members besides the Chair (3 / 4), and the ERD `template_version` gives the same values. FR-CMT-01 needs a Panel Chair seat. So `seatCount` returns the size + 1 at Final. Then the seats match the FR §3 Final sheet count (4 / 5). The Proposal size (2 / 3) already counts every seat. The seed uses 3 / 4. Printed copies are 5 / 6 for each milestone, because FR §3 gives only the Proposal count (`[CONFIRM]` Pre-Final and Final).
- **Correction (22 Nov 2026, after the agent-r review of #12):** the first version stored 4 / 5 and asked for a new C8 label. That changed the meaning of an FR §3 parameter. A Coordinator who entered 3 would get `wrong_size` on every valid Final Panel.
- **Risk:** low. The default templates (P1-E03, migration 0003) must store 3 / 4 for Final.
- **Undo:** revert the commits with AD-B-017.

### AD-A-013 — Row access: who counts as a Panel Member of a thesis, and when access ends
- **Task:** P1-E02-T01, T02
- **Options:** any `committee_member` row gives thesis read (ERD §8 literal); only seats that are not `declined`, plus substitutes. For INV-33: wait for `clearance_item` (P3-E04); use one function that answers "not ended" until P3-E04 adds the table.
- **Decision and reason:** A `declined` seat gives no access. A declined member never joins the committee (FR-CMT-03), so no reason exists to show them the thesis. Manuscript read uses agent-b's `memberAccess` (P1-E05-T01) with facts from the database: appointment form `verified`, the member's NDA `verified`. `manuscriptAccessEnded` returns false until P3-E04 adds `clearance_item`. P3-E04 must change only this one function.
- **Risk:** medium. Until P3-E04, a Panel Member keeps manuscript read after the `final_copy` record. No `final_copy` record can exist before P3-E04, so the gap is not reachable in the app.
- **Undo:** revert the commits with AD-A-013.

### AD-A-014 — The audit insert keeps no long text
- **Task:** P1-E02-T03
- **Options:** free JSON in `audit_record.detail`; a flat object of short values only
- **Decision and reason:** A flat object. Each value is a string of 200 characters or fewer, a number, a boolean or null. NFR-03 needs who, what and when, not content. The limit stops a caller from copying manuscript text or comments into the audit table, which is never deleted (BR-19). `recordAudit` takes the transaction of the write, so the audit row and the change commit together.
- **Risk:** low. A later event that needs more detail can point to its own row by `target_id`.
- **Undo:** revert the commits with AD-A-014.

### AD-A-015 — Default templates ship as a migration, with values for the gaps
- **Task:** P1-E03-T01
- **Options:** a seed script the Coordinator runs; a data migration that every database gets
- **Decision and reason:** A migration (`0003_default_templates.sql`). FR-TPL-02 says the system ships the templates, so each new database must have them. Sizes: Proposal and Pre-Final 2 (Master's) and 3 (Doctoral) Panel Members; Final 3 and 4 Panel Members besides the Panel Chair (ERD, FR §3, AD-B-017 as corrected). `seatCount` adds the Panel Chair. Printed copies: 5 and 6 for all three, because the Unified Process gives the count only for Proposal (G16). Rubric A1 to B3 on Proposal and Final only. Pre-Final (TDW 10) has no scores.
- **Risk:** medium. The Pre-Final and Final copy counts are a guess (G16). The Coordinator can change them in C8, which makes version 2.
- **Undo:** revert the commits with AD-A-015, or save a new template version in C8.

### AD-A-016 — Role change and deactivation rules for users (C9)
- **Task:** P1-E03-T04
- **Options:** allow any role change; allow a role change only while the user has no thesis, seat or record that depends on the role
- **Decision and reason:** The second option. BR-03 makes roles exclusive, and INV-02 and INV-03 check the role only when the row is written. A role change after that would leave a Student row on an Adviser, for example. So the data layer refuses a role change when any row names the user. The Coordinator deactivates the account and makes a new one instead. A Coordinator cannot deactivate their own account, so at least one active Coordinator stays.
- **Risk:** low. A typo in the role is fixed the same day, before any row names the user.
- **Undo:** revert the commits with AD-A-016.

### AD-B-018 — Appointment board: data functions first, paper links, and when "Appointed" is allowed
- **Task:** P1-E05-T02
- **Options:** for "Appointed": need the appointment form and each NDA linked, or need them verified; for the scope: build the C3 screen in the same task, or split it out
- **Decision and reason:** `markAppointed` needs the seats to pass `checkAppointment`, the TDW 06 or TDW 11 record linked, and an NDA record linked for each active seat. It does not need them verified. FR-CMT-04 says "upload ... then mark the member Appointed", and verification is a separate Coordinator step (FR-DOC-04). Manuscript access still needs both records verified (`memberAccess`, BR-08), so no member reads early. Seats are proposed and appointed only while the milestone is `ADVISER_ENDORSED` (after Gate 1a, FR-CMT-01). The milestone status change to `COMMITTEE_APPOINTED` stays in the P1-E04 wiring (`agent-a`). A refused rule returns `{ ok: false, code, reason }` so the screen can show the reason (BR-18). A wrong actor throws `AccessDeniedError` (NFR-01). Workload is the count of seats that are not declined. Availability is the count of future `available` defense slots (FR-CMT-02). The C3 screen is a new task, P1-E05-T04, because the scan upload comes from P1-E07-T02.
- **Risk:** low. If the owner wants verified paper before "Appointed", add two state checks in `markAppointed`.
- **Undo:** revert the commits with AD-B-018.
- **Update (7 Dec 2026, owner, issue #132):** C3 has no Link step. The upload of a TDW 05 on a seat, or of the TDW 06 or TDW 11, records it on the seat or the committee in the same transaction as the upload (`linkNda` and `linkAppointmentForm` keep their checks and run inside it). A refused link rolls back the whole upload, so no scan is left locked with no seat. The Link select and the two link actions on C3 are gone.

### AD-A-017 — The outside status table comes with P1-E04, not P2-E01
- **Task:** P1-E04-T03 (the milestone facts need `ipmo`, `rpo` and `ethics`). Plan §3.10 owns the work.
- **Options:** facts read fixed "not submitted" values until P2-E01; the table and its write function now, the Coordinator screen in P2-E01
- **Decision and reason:** Table `outside_status_event` (ERD §4.1) and `setOutsideStatus` now (migrations 0004, 0005). INV-20 and INV-22 read IPMO and RPO, and the TDW 08 checklist reads the ethics status. A fixed value would make those guards untestable. The screen, the notices and the Milestone 2 gate flow stay in P2-E01.
- **Risk:** low. INV-27 is a database check and a trigger (role) plus a data-layer check. The table is append-only (INV-08).
- **Undo:** revert the commits with AD-A-017 (the migrations too, before any database has them).

### AD-A-018 — Gate rows and the Return rule in `transitionMilestone`
- **Task:** P1-E04-T04, T05
- **Options:** one `gate_action` row for every status change; a gate row only where ERD §7.1 names a gate, an audit row for the rest
- **Decision and reason:** Every change writes an audit row (NFR-03). A `gate_action` row is added for Gate 1a, the date confirmation, the stage close, the certification, the Final approval and the clearance close. A Return writes a `returned` gate row with the reason, then moves the milestone to DRAFT in the same transaction (INV-18). The Return also unlocks the manuscript and clears the Ready mark (BR-07 names only the close as an unlock, so this is a decision; without it a Return at DATE_PROPOSED blocks Gate 1b for good). Gate 1b rows before the last `returned` gate row do not count, so a new round starts from zero. The Student marks Ready again. Gate 1b and Gate 2 have one row for each person, so they have their own functions and the status moves when the last person endorses.
- **Risk:** low (was medium before the review of #17). A Return at DATE_PROPOSED discards the locked state and the earlier endorsements. The Return reason tells the Student why.
- **Undo:** revert the commits with AD-A-018.

### AD-B-019 — Document data layer: the file store as a parameter, and how a scan key is checked
- **Task:** P1-E07-T02
- **Options:** for the store: import `src/server/files/storage.ts` directly, or take the two calls as a parameter; for the key: store each signed key until the upload is confirmed (new table), sign a token with a new secret, or check the key shape and that no file row uses it yet
- **Decision and reason:** `requestScanUpload` and `confirmScanUpload` take a `FilePort` (`createUploadLink`, `checkStoredFile`). The app passes `storage.ts`. Tests pass a fake, so unit tests never call S3. `confirmScanUpload` accepts only a `scan/` key that no `document_file` row uses yet, and only when the stored hash and size match (NFR-02). It needs no new table and no new secret. The key holds a random UUID, and only the uploader receives it. The uploader role comes from `template_required_item.uploader_role` (TDW 05, 06 and 11 default to the Coordinator, FR-CMT-04). The record goes to Prepared when the first upload is asked for. The prefilled PDF comes with the form pack (FR-DOC-05, Phase 4). A Mismatch also needs a reason, because the ERD check on `document_event` asks for one. The S3 and C4 screens are a new task, P1-E07-T04.
- **Risk:** low. A user who learns another user's unconfirmed key within the 5-minute link time could attach that file to their own record. It stays a locked, audited record, and the Coordinator can Return it. If this matters, add a pending-upload table.
- **Undo:** revert the commits with AD-B-019.

### AD-A-019 — Comment contexts A and B: who posts, and when
- **Task:** P1-E06-T02
- **Options:** let each role with thread access post in any open stage; follow Unified §2.12 to the letter with one window for each context
- **Decision and reason:** Follow §2.12. Context A: only the Adviser, while the status is DRAFT or READY (before Gate 1a, and after a Return). Context B: only an accepted Panel Member of the Evaluation Committee, in Milestones 1 and 2, from the appointment until Gate 1b (`COMMITTEE_APPOINTED` in M1, `ADVISER_ENDORSED` in M2). A Panel Member does not see context A threads. The Student and the Adviser reply, and so do reviewers. The Coordinator only reads. Context C (Defense Day) comes with P3-E02. A Student upload in READY is refused, so the Adviser reads a fixed commit. A new commit clears the Ready mark (INV-06), which also closes the stale mark risk of AD-A-018 for new uploads.
- **Risk:** low. A Panel Member with no verified appointment form or NDA cannot read or post (INV-24, BR-08).
- **Undo:** revert the commits with AD-A-019.

### AD-A-020 — Slots: weekly copies, a link rule, and the log belongs to the newest milestone
- **Task:** P1-E08-T01 to T03
- **Options:** store one slot with a recurrence rule and expand it on read; write one row for each week. One log entry for each milestone chosen by the Student; the newest milestone of the thesis
- **Decision and reason:** One row for each week (up to 16 slots in one publish), with `recurrence_rule` = `weekly:N` as a label. A row per slot keeps booking and INV-28 simple: each slot has its own status. A slot lasts 8 hours at most, starts in the future, and cannot overlap another slot of the same owner. The log entry goes to the newest milestone of the thesis when the Adviser drafts it, because `consultation_log_entry` needs a milestone and the Adviser has no milestone picker (ERD §4.1). The TDW 03 scan upload stays in P1-E07 (`documents.ts`). A Panel Member does not read the consultation log.
- **Correction (22 Nov 2026, after the agent-r review of #17):** the common free time (FR-SCH-08) now uses the committee of the newest milestone: the Evaluation Committee and the Adviser at Milestones 1 and 2, the Final Panel only at Milestone 3 (the Adviser completes no sheet at the Final, FR-DEF-06).
- **Risk:** low. A consultation held between two milestones lands on the newer one, which is the milestone the Student works on.
- **Undo:** revert the commits with AD-A-020.

### AD-B-020 — Notification rows now, the `email_log` row with P2-E04
- **Task:** P1-E12-T02
- **Options:** ask `agent-a` for the `email_log` and `notification_preference` tables now; write the notification rows and report each email result now, and write `email_log` when P2-E04 adds the table
- **Decision and reason:** The second option. `spec/BUILD_PLAN.md` §3.6 puts `email_log` and `notification_preference` in P2-E04, and migrations belong to `agent-a`. `notifyEvent` writes the `notification` rows first (INV-30), then sends each immediate email through an `EmailPort` parameter, as AD-B-019 does for files. It catches each failure and returns `sent`, `failed` or `skipped` for each recipient. P2-E04 writes one `email_log` row from each result. The turned-off set is a parameter until the preference table exists. Reminders and digests get no email here (FR-NTF-04, FR-NTF-06). The caller turns the recipient tokens of the catalog into user IDs, because that needs the thesis context of each event.
- **Risk:** low. Until P2-E04, a failed email leaves no log row. The result tells the caller, and the notification row stays.
- **Undo:** revert the commits with AD-B-020.

### AD-B-021 — "Mark Appointed" and the milestone status move are two steps
- **Task:** P1-E05-T04 (follow-up to AD-B-018 and the agent-r note on #20)
- **Options:** make `markAppointed` call `transitionMilestone` in one step; give the move its own action and try it once after "Mark Appointed"
- **Decision and reason:** Two steps. The rule for ADVISER_ENDORSED to COMMITTEE_APPOINTED (`agent-a`, `milestone-facts.ts`) needs `committee.appointedAt`, a verified appointment form and a verified NDA for each seat (BR-08). AD-B-018 lets "Appointed" come when the paper is linked, before it is verified. So the move is often refused right after "Mark Appointed". `advanceMilestone` runs `transitionMilestone` after the appointment commits, as `agent-a` advised (no nested transaction). The "Mark Appointed" action tries it once. On a refusal the appointment stays and the screen shows the reason. A second button on C3 moves the milestone after the Coordinator verifies the paper on C4. Its blocked reason comes from `checkTransition` (BR-18).
- **Risk:** low. A Coordinator can leave a committee Appointed while the milestone stays ADVISER_ENDORSED until the paper is verified. The reason on the screen says why.
- **Undo:** revert the commits with AD-B-021.

### AD-B-022 — A signed form links to the newest commit when its record is made
- **Task:** P1-E07-T02 (bug found by `agent-a` for P1-E13)
- **Options:** link at the first upload request to the newest commit of the milestone; ask the caller for a commit; link at the confirm step
- **Decision and reason:** Link at the first upload request, to the newest commit of the milestone's `submission_pr`. INV-34 (`document_record_signed_commit`) refuses a CERTIFICATION or SIGNED_FINAL_MANUSCRIPT record with no linked commit, and the record is made at that request. With no commit, the request is refused with `no_commit` and a reason (BR-18). The unique index `document_record_one_signed` keeps one record for each milestone, so a second request reuses it and keeps the first commit. The default templates (migration 0003) hold no Certification item. The Coordinator adds it on the template screen. `agent-a` decides whether the P1-E10 flow needs it in the migration.
- **Risk:** low. If the Student uploads a newer commit after the first request, the record stays on the older commit. A Return and a new upload do not move it.
- **Undo:** revert the commits with AD-B-022.

### AD-A-021 — Defense: one open attempt, nested transactions, substitutes, and the Disapproved step
- **Task:** P1-E09-T01 to T04
- **Options:** a new `defense_attempt` row for each proposal; reuse the open `proposed` attempt after a Return. Force the proposed date into the common free time (FR-SCH-08); show the free time only. The status change as a separate call after the attempt write; the attempt write and the status change in one transaction
- **Decision and reason:**
  - One open attempt: a Return leaves the attempt `proposed`, and the next proposal changes its date. A new attempt starts only after a held defense (Disapproved, FR-DEF-12).
  - The date is checked against Gate 1b (INV-12) and not against the common free time. Availability slots can be sparse, and the Coordinator confirms the date anyway (FR-DEF-03). **Replaced 13 Dec 2026 by `spec/PRD.md` D-37 (owner): the server also refuses a day that is not common.**
  - Each action writes the attempt row and calls `transitionMilestone` inside one transaction. A refusal rolls the attempt write back. This uses a nested transaction (a savepoint). It works on PGlite (tests). The Neon WebSocket pool also supports savepoints.
  - The expected sheets use `expectedEvaluators` of agent-b (AD-B-016): the Adviser except at the Final, each accepted member, a substitute in place of the absent member. `milestone-facts.ts` reads it, so INV-16 and the sheet form agree.
  - A mismatch of a signed sheet keeps the sheet open (BR-12): the member corrects it, the Coordinator uploads a new scan. A matched sheet locks (INV-14).
  - A Disapproved verdict: `markDefenseHeld` moves to DEFENSE_HELD, then the system step to DRAFT with a `returned` gate row `stage_close`, the manuscript unlocked, the Ready mark cleared and the reason "Disapproved at the defense." (FR-WFL-09, like AD-A-018).
  - Sheets, scans and Minutes follow the status of the attempt (`scheduled` or `held`), not the milestone status. A Disapproved defense is back in DRAFT at once, and its late sheets and Minutes still come (correction after the agent-r review of #22). `issueMinutes` takes the attempt id.
  - Minutes are issued once (BR-19). The Student sees verdict, sheets and Minutes only when every expected sheet is verified (BR-11).
- **Risk:** medium. The nested transaction needs a check on the Neon pool in the end-to-end test (P1-E13). Printed copies (FR-DEF-04, `printed_copy_receipt`) are not in this task. The P1-E07 documents or a later task own them.
- **Undo:** revert the commits with AD-A-021.

### AD-A-022 — Certification reuses the rule table. Data gathering is one Adviser action
- **Task:** P1-E10-T01, T02
- **Options:** a new `certify` function; the existing `transitionMilestone(CERTIFIED)` of the Coordinator
- **Decision and reason:** Reuse `transitionMilestone`. ERD §7.1 already holds the guard: every revision item accepted by the Adviser and each member, and the verified `CERTIFICATION` document with its linked commit (INV-34). It writes the `certification` gate row. `approveDataGathering` is one Adviser action after CERTIFIED, for the Proposal only, once (a `data_gathering` gate row and `data_gathering_approved_at`). Revision items and their acceptance screens are P2-E03 (FR-REV-13 has priority S). Without items, the Certification needs only the verified document. `documents.ts` (agent-b) must set `linked_commit_id` when it makes the `CERTIFICATION` record: the database refuses a record without it. I told agent-b.
- **Risk:** low. Until P2-E03 a Coordinator cannot enter revision items, so a Proposal with revisions can be certified without tracking them. Phase 1 runs the Approved case.
- **Undo:** revert the commits with AD-A-022.

### AD-A-023 — The signed-paper items join the default templates (migration 0006)
- **Task:** P1-E10-T01 (found by agent-b while fixing INV-34 in `documents.ts`, AD-B-022)
- **Options:** a Coordinator adds the item in C8 (makes version 2); a data migration adds the item to version 1; a seed script
- **Decision and reason:** A migration (`0006_default_signed_items.sql`). The `CERTIFICATION` item (Proposal) and the `SIGNED_FINAL_MANUSCRIPT` item (Final) are part of the process (FR-WFL-06, INV-34). A template without them blocks CERTIFIED and FINAL_APPROVED, so no Coordinator should have to add them first. Uploader: the Student. Not needed for the date confirmation. The migration adds the item to version 1 only where it is missing, and no milestone has used these items before. A later template version made in C8 must keep the item, so the C8 form must show it (agent-b screen C8).
- **Risk:** low. A running milestone on version 1 gets the new item, which is the intended default.
- **Undo:** revert the commits with AD-A-023. Delete the two rows by hand if a database already ran the migration.

### AD-A-024 — One PR workspace screen for the three roles
- **Task:** P1-E06-T03 (S2, A2, P2)
- **Options:** three separate screens; one shared server component with role-based actions
- **Decision and reason:** One component, `src/app/_components/pr-workspace.tsx`, with three thin pages under `/student/pr/[prId]`, `/adviser/pr/[prId]` and `/panel/pr/[prId]` (SITEMAP). The three screens share the viewer, the commit list and the thread panel (SITEMAP S2, A2, P2 "shared split screen"). The role decides the actions: the Student uploads and marks Ready, the Adviser endorses at Gate 1a and Returns, the Adviser and the Panel Member post threads and endorse at Gate 1b. Every blocked action shows its reason (BR-18) from the data layer (`checkTransition`, `gate1bBlock`, `threadPostBlock`). The Adviser Return from this screen has the purpose "content". The screen has no automated browser test yet: P1-E13 covers it.
- **Risk:** low. The data layer checks every action again (NFR-01).
- **Undo:** revert the commits with AD-A-024.

### AD-B-023 — The app shell wraps each portal, and the notification center is a panel with no route
- **Task:** P1-E12-T04 (new)
- **Options:** build the shell and the notification center now; wait for a shell task. For the center: a route page `/notifications`, or a panel in the top bar.
- **Decision and reason:** Build the shell now. No role page had navigation, so a user could not reach C3 to C5, S3 or A3 from the dashboard. The four portal layouts (`src/app/{student,adviser,panel,coordinator}/layout.tsx`, made in P0-E03) now wrap `RoleGate` around `RoleShell`. The shell follows DESIGN.md §5.1: a maroon rule, a 56 px top bar, a 240 px sidebar, and a menu in the top bar below 1024 px. The sidebar lists only the routes that exist. Routes with an id in the path open from the dashboards. UTP §3.7 says the notification center is a panel with no route, and SITEMAP counts 30 routes. So it is a `details` panel in the top bar. It needs no script and shows the 10 newest rows, with Mark read and Mark all read.
- **Risk:** low. The layouts belong to nobody in the §13.1 table, and `agent-a` made them. I told `agent-a`. A later route needs one line in `role-shell.tsx`.
- **Undo:** revert the commits with AD-B-023.

### AD-A-025 — The Milestone 1 exit test runs on the data layer. The browser run is blocked
- **Task:** P1-E13-T03
- **Options:** only a Playwright run through the screens; a Vitest flow through the real data layer on PGlite now, and the browser run when a seeded sign-in exists
- **Decision and reason:** `tests/unit/flow/milestone1.test.ts` runs one fake Student from account creation to CERTIFIED with the Coordinator, the Adviser, two Panel Members and the Student. It calls the same functions the screens call (accounts, committees, documents, manuscript, gates, consultations, defense, certification). It checks the rules of every step on the real migrations. The browser run needs a Neon Auth session for each role (`DEV_SEED_PASSWORD`, `NEON_AUTH_BASE_URL`) and a seeded Neon branch. An agent cannot sign in on its own (AGENTS.md §13.5: a step that needs a human sign-in). The test moves the clock once: it switches off the `gate_action` append-only trigger for one statement to age the Gate 1b rows, because the date rule (BR-09) needs 7 days. No production code does this.
- **Risk:** medium. The screens have no browser test. A wrong link, a client-side error or a server action wiring mistake would show only in a browser. `pnpm build` passes and each screen shows the refusal reason from the data layer. The human runs `pnpm db:seed-dev`, sets the password and runs `pnpm test:e2e` to close this.
- **Undo:** delete the flow test.

### AD-A-026 — Revision items: who, when, and what the Student sees
- **Task:** P2-E03-T01 to T03
- **Options:** items for any verdict and any held attempt; items only for Approved with Revisions on a held or closed attempt. The Student sees items at once; the Student sees them with the results (BR-11)
- **Decision and reason:** The Coordinator enters items after the defense is held with the verdict Approved with Revisions, at Proposal and Pre-Final only (FR-REV-13). An Approved defense has nothing to revise, and a Disapproved one gets a new attempt. The Student sees the items when every expected sheet is verified, like the Minutes they come from (BR-11). The Coordinator, the Adviser and the committee see them at once. The Student links each item to a commit on the same milestone, and a member accepts only an item with a linked commit. Each member accepts for themselves, once (BR-05). An accepted item no longer changes its link. The Adviser and each accepted Panel Member are the accepting group, the same group as `revisionItemsAllAccepted` in the facts. There are at most 50 items for a defense. The screens: the list with Link and Accept sits on the PR workspace (S2, A2, P2). The entry form (`RevisionItemsForm`) and the outside setters (`OutsideSetters`) are components for the Coordinator screens C6, C4 and C7 of `agent-b`.
- **Risk:** low. The Certification already waits for every item (INV-21).
- **Undo:** revert the commits with AD-A-026.

### AD-A-027 — Milestones 2 and 3 open inside the action that makes them due
- **Task:** P2-E05-T01 (found while writing the Milestone 2 flow test: no function opened Milestone 2 or 3, FR-WFL-01)
- **Options:** a daily job that opens due milestones; the Coordinator opens them; the system opens them in the same transaction as the step that makes them due
- **Decision and reason:** In the same transaction. `approveDataGathering` (Adviser, FR-WFL-11) opens Milestone 2. `closeDefense` of Milestone 2 opens Milestone 3. `openMilestone` in `milestones.ts` uses the newest template version of that milestone (FR-TPL-04), starts in DRAFT, writes an audit row, and does nothing if the milestone exists (INV-04, safe to repeat). FR-WFL-01 says "the system must open", so no human step is added, and a failed open rolls back the step that caused it.
- **Risk:** low. A thesis whose Milestone 1 was certified before this change has no Milestone 2 row. Phase 1 has no real data, so no repair job is added.
- **Undo:** revert the commits with AD-A-027.

### AD-A-028 — Defense Day threads: the window, who sees them, and the tab
- **Task:** P3-E02-T01, T02
- **Options:** the window closes when the Coordinator closes the defense; the window closes for each member when that member approves Gate 2. The Student sees the threads at once; the Student sees them when the defense closes
- **Decision and reason:** BR-20 says the window runs "until Gate 2", and Gate 2 is one approval for each member (INV-22). So the window closes for a member when that member approves Gate 2, and stays open for the others. It opens at the scheduled start of the Final Defense (`scheduled_start_at`), while the milestone is DEFENSE_SCHEDULED, DEFENSE_HELD or CLOSED. Only a member with an accepted seat in the Final Panel (the Panel Chair or a Panel Member) posts, in context `defense_day` (FR-REV-04: at the Final, Panel Members post under FR-REV-12 only). The Adviser supervises and reads the threads but posts none at the Final. Before the start the panel reads and the reason shows (FR-REV-15). The Student sees the threads when the milestone is CLOSED or later, and the Student replies then (BR-20). Gate 2 already blocks a member with an open thread (INV-22). The P4 page gets a "Manuscript and comments" tab, a link to the P2 workspace, at the Final (FR-DEF-05).
- **Risk:** low. A member who approves Gate 2 and then wants to add a thread cannot, which matches "until Gate 2".
- **Undo:** revert the commits with AD-A-028.

### AD-A-029 — Clearance: derived items, verified rows, and the evidence upload left for later
- **Task:** P3-E04-T01
- **Options:** store all seven items as rows; derive the four items that already have a record and store the other three. Add a form code for the evidence file; leave the Student evidence upload for a later task.
- **Decision and reason:** IPMO (PASSED), RPO (DONE), copyright (REGISTERED) and Gate 2 (every Final Panel member approved) already have an authoritative record (BR-14, FR-WFL-07). A second copy could disagree, so the checklist derives them. The Coordinator verifies `final_copy`, `conference_cert` and `journal_pub`. A `clearance_item` row means "verified": it is append-only (INV-08), Coordinator only (BR-02), and Milestone 3 only. The `final_copy` row needs the "matches the approved manuscript" check (FR-CLR-03). It ends Panel manuscript access (INV-33, BR-21, default of G25). The checklist opens at FINAL_APPROVED. The close to CLEARED uses the existing rule `clearance_incomplete`. `evidence_document_id` stays empty: the Student evidence upload (FR-CLR-02) needs a new form code and a template item, so T02 does it.
- **Risk:** medium. Copyright must be REGISTERED before CLEARED, which may block a Student whose copyright is only APPLIED; the human should confirm (G25 area). A wrong verification cannot be undone in the app.
- **Undo:** revert the commits with AD-A-029. Migrations 0007 and 0008 add one table and its triggers.

### AD-A-030 — Clearance evidence: reuse the existing form codes and the scan upload
- **Task:** P3-E04-T02
- **Options:** add new form codes and a new upload path; or use the existing `FINAL_COPY`, `CONFERENCE_CERT` and `JOURNAL_PUB` codes, add them as template items of the Final template, and reuse the scan upload (FR-DOC-03).
- **Decision and reason:** AD-A-029 said a new form code was needed. The enum already has the three codes. Migration 0009 adds the three items to version 1 of the Final template. The Student uploads on the existing S3 screen. `verifyClearanceItem` now refuses until the Student has uploaded the scan, and links it in `evidence_document_id` (FR-CLR-02). The S6 and C7 clearance screens stay open as P3-E04-T03.
- **Risk:** low. A Final template version other than 1 needs the three items added by the Coordinator in template editing. The Coordinator can no longer verify an item without a scan.
- **Undo:** revert the commits with AD-A-030. Migration 0009 only inserts rows.

### AD-A-031 — Gate 1b at the Final skips the Pre-Final revision rule for a new Final Panel member
- **Task:** P3-E06 (found by the Milestone 3 flow test)
- **Options:** keep INV-21 for every member; skip it for a Final Panel member who had no seat on the Evaluation Committee; let new members accept Pre-Final items.
- **Decision and reason:** INV-21 asks each member to accept every Pre-Final revision item. Only the Evaluation Committee and the Adviser can accept them (`requireEndorser`). A new Final Panel member could never accept, so Gate 1b at the Final could never finish. `acceptedPreFinalItems` now returns true for a Panel Member with no Evaluation Committee seat. The Adviser and old members keep the rule.
- **Risk:** medium. This skips FR-WFL-04 (a Must requirement) for a new member, who endorses without having read the Pre-Final items. The old members and the Adviser still accepted them.
- **Undo:** revert the commits with AD-A-031.

### AD-B-024 — P3-E01 needs a test only: the Final reuses the appointment and sheet code
- **Task:** P3-E01-T01
- **Options:** build new Final Panel and TDW 13 code; test that the existing code (AD-B-016, AD-B-017) already serves the Final
- **Decision and reason:** The second. `expectedEvaluatorsFor` and `evaluationFormFor` already pick the Final Panel and TDW 13 from the milestone code. A test now proves it: the Adviser is refused, a score above the weight is refused, and the Coordinator verifies both sheets (FR-DEF-06, INV-25). TDW 12 is a generic scan item in the Final template.
- **Risk:** low. No source code changed.
- **Undo:** delete `tests/unit/data/defense-final.test.ts`.

### AD-B-025 — Submission view opens at Gate 1b passed and links to the workspace for the manuscript
- **Task:** P3-E05-T01, P3-E05-T02
- **Options:** embed the PDF in the view with a signed link; show the locked commit number and link to the user's own workspace (FR-SUB-04)
- **Decision and reason:** The second. The workspace already holds the viewer and the access checks (INV-24). The view is open when a `gate_1b` endorse exists and the status is past `COMMITTEE_APPOINTED`. A Return closes it again. The Coordinator has no PR route, so the view shows no link for that role. Panel Members need the verified form and NDA (BR-08).
- **Risk:** low. Read only. No schema change.
- **Undo:** delete `src/server/data/submission-view.ts`, `src/app/_components/submission-view.tsx` and the four `submission/[id]` routes.

### AD-B-026 — The dossier is one JSON file with an index, and holds file keys, not file bytes
- **Task:** P3-E05-T03
- **Options:** a ZIP with the PDFs; one JSON file with an index and the key and SHA-256 of each file
- **Decision and reason:** The second. The server never receives file bytes (§10), and a ZIP needs a new dependency. The JSON lists commits, scans, Minutes, consultation log entries and audit records of the thesis (committees, threads, evaluation entries, revision items, bookings and log entries included). Each export writes an audit row (`dossier.export`).
- **Risk:** low. Read only. The Coordinator cannot download the files from the dossier alone. A ZIP with signed links is a later step.
- **Undo:** delete `src/server/data/dossier.ts`, the `coordinator/dossier` route and the link in `submission-view.tsx`.

### AD-B-027 — Residency ends on 31 December of the start year plus 5 (Master's) or 7 (Doctoral) years
- **Task:** P2-E04-T05
- **Options:** count from the term's first day (the calendar of each term is not in the spec); use 31 December of the start year
- **Decision and reason:** The second. The term reads "2025-1" and the spec has no term calendar. Only the year is read. R7 says the 5 and 7 year values are unverified, so the result is a warning only (BR-17). The warning starts 90 days before the end date (AD-B-015 uses 90 and 30 for B6).
- **Risk:** low. The date can be up to about 5 months late for a term 1 start. No action depends on it. The Coordinator must confirm the rule with the Registrar (R7).
- **Undo:** delete `src/server/domain/residency.ts` and its uses in `tracker.ts`, `overview.ts` and the two dashboards.

### AD-B-028 — E3 is emitted when the committee is appointed or a member declines; C5 has no source yet
- **Task:** P2-E04-T08
- **Options:** emit E3 on every committee write; emit E3 only on the FR-NTF-01 triggers. Emit C5 from a document comment feature, or log that none exists.
- **Decision and reason:** E3 only in `markAppointed` and in `recordSeatAnswer` with a decline (FR-NTF-01: "Committee appointed, or a member declines"). A proposal or an acceptance sends nothing. The link is `/student/dashboard` (S1, shows the committee). The Coordinator recipients get the same link. `documents.ts` has no comment feature, so no code emits C5. Add the emit when a document comment function exists.
- **Risk:** low. The Coordinator link opens a page the Coordinator may not see. The emit runs after the commit and never throws (INV-30).
- **Undo:** remove `emitCommitteeChanged` and its two calls in `committees.ts`.

### AD-A-032 — Email tables: one migration, a 30 s limit for the Milestone 3 flow test
- **Task:** P2-E04-T03
- **Options:** put the append-only triggers in a second migration; put them in 0010 with the tables. Keep the 5 s test limit; raise it for the flow test.
- **Decision and reason:** Migration 0010 holds the tables and the `email_log` triggers, so the table never exists without them. `notification_preference` has a DB check for INV-29. The Milestone 3 flow test took 7 s on a loaded machine and hit the 5 s limit, so it now has a 30 s limit. No assertion changed.
- **Risk:** low.
- **Undo:** revert the commits with AD-A-032. Migration 0010 only adds two tables and one type.

### AD-A-033 — Where each Track A event is emitted, and what has no source yet
- **Task:** P2-E04-T07
- **Options:** emit inside `transitionMilestone` always; emit after the outer commit only.
- **Decision and reason:** Each data function calls `emitSafely` after its own commit (INV-30). C6 follows FR-NTF-01: Gate 1a (`transitionMilestone` to ADVISER_ENDORSED), Gate 1b (`endorseGate1b`, when the last endorsement completes) and Gate 2 (`transitionMilestone` to FINAL_APPROVED). A Return, CLOSED, CERTIFIED and CLEARED send no C6. A3 is a Return of a date request (DATE_PROPOSED). A1 and A2 come from `proposeDefenseDate` and `confirmDefenseDate`. A6 fires when the last expected sheet is verified (BR-11). B4 fires when items are added and when one is linked. B7 ("commit waiting too long for review") is not emitted here: it needs the daily job and the AS-05 threshold. A5 (substitute) has no source yet: no code writes `defense_substitute` (like C5 in AD-B-028). E2 (access open) is requested from `agent-b` in the pull request text.
- **Risk:** low. A5, B7 and E2 stay unsent until their sources exist. No test covers the nested-transaction guard, because no nested caller reaches a status that emits, so the guard is removed.
- **Undo:** revert the commits with AD-A-033. The change only adds calls after commits.

### AD-B-029 — Daily job: dedupe by `notification` row, digests logged for each row, B7 not sent
- **Task:** P2-E04-T06
- **Options:** dedupe reminders by `email_log`; dedupe by a `notification` row for the thesis and PST day. Log one `email_log` row for each digest; log one for each group.
- **Decision and reason:** A reminder writes a `notification` row (target `thesis_instance`) and is skipped when one exists for the same user, event, thesis and PST day. This also stops a second in-app row for a user who turned the event off. A digest writes one `email_log` row for each `notification` row it covers, so "no `email_log` row" finds the unsent rows. Nothing emits B7 (AD-A-033, AS-05 threshold), so the digest code handles it but no row exists yet. A failed reminder or digest is not retried (INV-30).
- **Risk:** low. A turned-off digest row stays unlogged and is read again each run. Turning the event back on sends the old rows.
- **Undo:** revert the commits with AD-B-029. `export` of `defaultMailPort` in `recipients.ts` is the only edit outside new files (file owned by nobody).

### AD-A-034 — Neon Auth sends the reset email itself; E1 adds a sign-in notice
- **Task:** P2-E04-T09
- **Options:** Neon Auth sends the set-password and reset email (`requestPasswordReset`); or the app asks for a token and sends the email itself.
- **Decision and reason:** The first. The SDK method `requestPasswordReset({ email, redirectTo })` returns no token, so the app cannot send the link. A new account calls it after the commit, then emits E1 through Resend (link to `/login`, no password, FR-NTF-03). `/login/reset` takes the token and calls `resetPassword`. The "Forgot password" action shows one message for a known and an unknown address.
- **Risk:** medium. I could not run one real reset on a development branch in this run (no live Neon Auth session). The human must check one reset, and that the Neon Auth email sender is on. A failing link or E1 never undoes the account (INV-30).
- **Undo:** revert the commits with AD-A-034.
- **Gap (agent-r review of #71):** the E1 notice "your password was reset" is not built. `setNewPassword` runs with no signed-in actor, so it cannot call `notifyEvent`. Open for a later task.

### AD-A-035 — A page checks its role before any data call
- **Task:** P3-E07-T08 (issue #58)
- **Options:** one shared catch for `AccessDeniedError`; or a role helper that each page calls first.
- **Decision and reason:** The helper. A render error is logged by Next even when caught by a boundary. `getRoleState(role)` returns a non-ok state for another role. A shared component gets a `portal` prop from its page. Coordinator pages call `pageContext()`. The layout `RoleGate` still shows Access Denied. The data layer still refuses on its own (NFR-01). Server actions keep their own checks.
- **Risk:** low. A new page that skips the helper still shows Access Denied and the data layer still refuses. It only logs the error again.
- **Undo:** revert the commits with AD-A-035.

### AD-A-036 — Browser runs: a port variable and a distinct reset label
- **Task:** P3-E07-T02
- **Options:** stop the process on port 3000; or let the e2e port change.
- **Decision and reason:** `E2E_PORT` (default 3000) sets the port in `playwright.config.ts`. Another workspace of the owner ran a server on 3000, and `reuseExistingServer` tested that app. The reset input on `/login` was renamed "Reset link email", because `getByLabel("Email address")` matched two inputs. The browser boxes with no flow spec in Track A epics now say "not built", not "blocked". The Track B boxes (P1-E11-T04, P1-E13-T02, P2-E02-T02) stay as they are. PR #76 asks agent-b to update them.
- **Risk:** low. CI uses port 3000 as before.
- **Undo:** revert the commits with AD-A-036.

### AD-A-037 — FR-REV-09 moves to Phase 4
- **Task:** P3-E07-T03
- **Options:** build the "threads waiting" part now; or move FR-REV-09 (Should) to Phase 4.
- **Decision and reason:** Move it. `queues.ts` and `overview.ts` already give the A1, P1 and C1 queues with `daysWaiting` for Ready commits. Only the count of threads waiting is missing, and it needs the review screens. It is a Should, so it does not block Phase 3. `spec/BUILD_PLAN.md` §6 lists it.
- **Risk:** low. The queues work. The human must check that the missing count is acceptable.
- **Undo:** revert the commits with AD-A-037.

### AD-B-030 — Track B box stays open as blocked
- **Task:** P1-E07-T03 end-to-end step (agent-r note on #77)
- **Options:** build it now; or log it as blocked so the phase can end.
- **Decision and reason:** Blocked. The end-to-end step needs a signed-in local run with `DEV_SEED_PASSWORD`, which no agent has (§13.5). P1-E12-T03 is not blocked: see AD-B-031.
- **Risk:** low. Only a manual sign-in run is open.
- **Undo:** none needed. Revert the commit with AD-B-030 to reopen the box.

### AD-B-031 — Audit test for each action kind (P1-E12-T03), split by kind
- **Task:** P1-E12-T03 (agent-r findings on #77)
- **Options:** edit the existing Track A tests; or write a new Track B file that calls the data functions.
- **Decision and reason:** The second, because the Track A test files belong to `agent-a` (§13.1). `tests/unit/data/audit-kinds.test.ts` covers 18 kinds with the helper `expectAudit` (`tests/support/audit.ts`): it counts the records before and after the call, and checks actor, role, time and target. The box stays open. Not yet covered: `gate_1b.endorse`, `gate_2.approve`, `thread.resolve`, `committee_member.propose`, `.accept`, `.decline`, `document.*`, `printed.*`, `sheet.*`, `milestone.status`, `dossier.export`, `user.update`, `template.version`, and the Track A flow kinds.
- **Risk:** medium. A removed `recordAudit` call in an uncovered function passes CI (INV-08, FR-RPT-01, NFR-03).
- **Undo:** revert the commit with AD-B-031.
