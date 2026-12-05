# UI/UX retrofit implementation plan

**Status:** v1.17, 3 Dec 2026. R7d.2 to R7d.5 built with issue #93, not committed (§11.13). v1.16, 3 Dec 2026. R7d.0 brief written and approved (§11, R7d.0). v1.15, 3 Dec 2026. R7c.6 committed (`c6d76b0`); the A5 identity fix committed after it (§11.12); PR #100 merged into `dev` (`a08b492`). R7d.2 to R7d.5 added (session refresh and the 3 PR #100 review notes). v1.14, 2 Dec 2026. UX-P-07c approved; R7c.6 integrated on `ui/r7c-panel` (§11.11, §11.12). v1.13, 30 Nov 2026. UX-P-07b approved; the R7b preview is commit `ac83e9b` (§11.7); R7b.7 is next. v1.12, 30 Nov 2026. R7b preview built (§11.7). v1.11, 30 Nov 2026. R7a.11 approved and committed (`8f4877d`, `47d7db0`, §11.6); #90 and #92 closed; the review comments are issues #93 to #97 (after R7). R7b data gaps D-4b, D-7, D-8 approved; R7b starts on `ui/r7-adviser`. v1.10, 30 Nov 2026. R7a.11 built, not committed (§11.6). v1.9, 30 Nov 2026. R7a.11, the navigation quick fix, is planned before R7b (§11.4). R7a preview committed (`4b17a7d`, `d43139a`); R7a.10 integrated and committed (`428f7a6`, §11.3); `DESIGN.md` is v0.9; R7b is written for a new session (§11, R7b.0). v1.8, 28 Nov 2026. R6 approved (UX-P-06), integrated and committed (`b02175b`, `d50f1f2`) on `ui/r6-forms`; R7a is written for a new session (§11, R7.0) on `ui/r7-student`. v1.7, 27 Nov 2026. R5 approved (UX-P-05), integrated and committed (`eff07da`, `8b020e8`); R6 is written for a new session (R6.0). v1.6, 26 Nov 2026: R4 approved (UX-P-04), integrated and committed (`8a24508`, `f4f9ded`); R5 is written for a new session (R5.0). v1.5: R3.10 integrated, not committed (§10.2). v1.4: R3 approved at UX-P-03 and committed (`3b830d7`); R3.10 was written for a new session (§10.1). v1.3: R1 and R2 approved, integrated and committed (`9d663dd`, `ad2c760`). R3 is written for a new session (§10.0). v1.2: R1 approved; R1.5 and R2 were written for a new session (§8 Task R1.5, §9). Round 0, Round 1, Round H, Round 2 and the R1 preview are committed (up to `c7b7a71`). v1.1 (25 Nov 2026) added Round H and the Stage 1 tasks (§6.1). Update the "State" column of §3 and the results log in §13 as you work.
**Replaces:** `docs/superpowers/plans/2026-11-25-guided-ledger-ui.md`. This plan keeps its tasks and adds an audit, the `/lab` showcase, dark mode and a preview gate before each round.
**Goal:** Make the app feel complete, consistent, accessible and easy to use in light and dark. Keep every screen, route, flow, role and data contract as it is. Usability first, consistency always, decoration last.

**Read these first, in this order:**

1. `AGENTS.md`: commit rules (§2), ASD-STE100 (§5), domain rules (§7), terms (§8), deferred items (§9).
2. `docs/ui-ux-audit/DESIGN_DECISIONS.md`: decisions UX-D-01 to UX-D-05 and the round log.
3. `DESIGN.md` v0.2 (the baseline, UX-D-02), then `design/screens/README.md` and the screen spec for the work.
4. `docs/ui-ux-audit/UI_UX_AUDIT.md`: the findings and the component inventory.
5. This file.

---

## 1. Start of each session

1. Run `git status` and `git branch --show-current`. Do not touch changes that you did not make.
2. Check that PR #81 (`feat/guided-ledger` into `dev`) is merged: `gh pr view 81 --json state`. If it is not merged, work on top of `feat/design-system-inventory`. The UI needs the D-24 to D-28 data functions.
3. Keep the agent runner (`scripts/agents.sh`) stopped until PR #81 merges. Neon has migrations up to 0015.
4. Find the current round in §3. Read its "Gate" row in `DESIGN_DECISIONS.md` §3. Do not start the Integrate step of a round whose preview is not approved.
5. Run `pnpm install`, then `pnpm lint && pnpm typecheck && pnpm test` to get a clean baseline. Write any failure in §13 before you change code.

**Git (AGENTS.md §2):** commit, push and open a pull request only when the owner tells you to in the current request. Use `--base dev`, never `main`. No amend, rebase, merge, force push or `--no-verify`. No AI attribution. Suggested branches: one for each round, `ui/r1-foundations`, `ui/r2-shell` and so on.

---

## 2. Global constraints

These apply to every task. A task can add to them, never remove one.

**Keep (retrofit plan §4):** routes, screen jobs, flows, roles, access checks, the data layer, server actions, the database. A page keeps its data calls and its server actions. Only the markup that shows them changes.
**Exception:** C10 needs a read function (`listAudit`). Task R7d.1 adds it with a Coordinator access check and tests. It changes no existing contract.

| Rule | Source |
| :---- | :---- |
| All UI text in ASD-STE100 at about 80%. "Panel Member", "Coordinator", "Endorse", "Return". Say "recorded" or "verified", never "signed". | AGENTS.md §5, §8; `DESIGN.md` §9 |
| No PUP logo, seal, star, laurel, torch or other logo shape. The brand is the colors and the text wordmark. | F1 |
| Maroon only for the one action to do now: one maroon button in each region. Gold only for a milestone achieved and the current step. A verified document is green. | G1, G8 |
| At most 3 cards on a screen. At most 3 facts in a list row. | G5, G6 |
| Teaching text only in empty states, first-day states, disabled-action reasons and dialogs. No helper lines on Coordinator screens. | G4, `DESIGN.md` §2.1 |
| Every disabled action uses `aria-disabled="true"` and shows its reason, linked with `aria-describedby`. | G10, BR-18, `DESIGN.md` §8.4 |
| A flag never blocks and never looks like a block. | F2, BR-17 |
| No solid red button. Return is a tinted or outline button. | F3, BR-19 |
| Scores are ink numbers. No grade, no grade word, no color on a score. | F4, BR-15 |
| The same status looks the same on every screen. | F5 |
| Library components take our tokens, never their own palette. | `DESIGN.md` §3.4 |
| No raw hex color outside `src/styles/tokens.css`. | `DESIGN.md` §7.1 |
| Both themes on every pattern and screen. The PDF page, emails and printed views stay light. | UX-D-01 |
| A toast confirms small actions only. A workflow result stays on the screen. | UX-D-04 |
| No animation until R2 sets the timings (D-10). After that: CSS first, `motion/react` only where CSS cannot do it, a reduced-motion path for each animation, no counting numbers. | UX-D-04, `DESIGN.md` §6.1 |
| WCAG 2.2 AA in both themes. A visible focus ring. 44 px targets on tablet, 48 px on Defense Day. A skip link. Real table markup. Color is never the only cue. | `DESIGN.md` §10 |
| Phones are read only (D-12 stays open). | `DESIGN.md` §5.6 |
| Do not build a deferred item: e-signature, grading, outside-office workflows, AI features, compare view, print-match cover sheet, Defense Day autosave, calendar file download. | AGENTS.md §9 |
| No new package without a row in `DESIGN_DECISIONS.md` §4 and the owner's approval. | UX-D-05, AGENTS.md §10 |

**Layers (`DESIGN.md` §7.1):**

| Layer | Place | Holds |
| :---- | :---- | :---- |
| 1. Tokens | `src/styles/tokens.css` | All raw colors and sizes, for light and dark |
| 2. Patterns | `src/components/patterns/<name>/index.tsx` | One folder for each pattern in `DESIGN.md` §7.4. The first line is `// Source: <reference>`. A typed props contract. Tokens and glyphs only. |
| 3. Pages | `src/app/**/page.tsx` and a `view.tsx` beside it | `page.tsx` loads data and passes it, with the server actions, to `view.tsx`. `view.tsx` composes patterns only. |

**Why `view.tsx`:** `/lab` renders the real `view.tsx` with mock props. The owner then approves the real screen markup before it replaces the live page. `view.tsx` takes server actions as props, so it imports nothing from `src/server/` except types.

---

## 3. Rounds and state

Each round has the same 4 steps: **Build preview → Gate → Integrate → Validate** (§4). The Gate is the owner's explicit approval, recorded in `DESIGN_DECISIONS.md` §3.

| Round | Scope | Old plan task | Decisions closed here | State |
| :---- | :---- | :---- | :---- | :---- |
| 0 | Documents: `DESIGN.md` v0.3, AGENTS.md §6 row | — | D-04, D-09, D-11 (text) | Done 25 Nov 2026, not committed |
| 1 | Stage 1 audit | — | — | Done 25 Nov 2026, not committed. 38 findings, 1 Critical (`UI_UX_AUDIT.md` §8). |
| 2 | `/lab` showcase and the screenshot tool | — | — | Done 25 Nov 2026. Task 2.2 committed (`a160436`). Task 2.1 not committed. |
| H | Hotfix before R1 (§6.2): UX-009 PDF error state, UX-001 focus line | — | — | H.1 (UX-D-06) and H.2 (UX-D-07) built 25 Nov 2026, not committed. Round H is complete. |
| R1 | Foundations: tokens in light and dark, theme, glyphs, base patterns | 1, 2, 3 | Dark values (UX-P-01) | **Approved 26 Nov 2026** (UX-P-01). Preview committed (`6c5c9b5`, `c7b7a71`). R1.5 integrated and committed 26 Nov 2026 (`9d663dd`, `ui/r1-integrate`). |
| R2 | Shell and system states: app shell, sidebar, top-bar panels, toast, loading and error, motion, glyphs | 4 | D-06, D-07, D-08, D-10, R2-a, R2-b, R2-c | **Approved 26 Nov 2026** (UX-P-02). R2.8 integrated 26 Nov 2026 on `ui/r2-shell`, not committed. |
| R3 | Queues, inbox, dialogs, side sheet, form field, one form-feedback contract | 5, 6, part of 9 | R3-a to R3-i (§10.0, UX-P-03) | **Approved 26 Nov 2026** (UX-P-03): R3-a A, R3-b A, R3-c A, R3-d 480 px, R3-e A, R3-f A, R3-g A, R3-h A, R3-i A, `form-field` in the registry. Preview committed (`3b830d7`). **R3.10 integrated 26 Nov 2026** on `ui/r3-patterns`, not committed (§10.2). |
| R4 | Student path: task list, step-by-step, Thesis process | 7 | R4-a B, R4-b A, R4-c B, R4-d A (UX-P-04) | **Approved 26 Nov 2026** (UX-P-04): "R4 approved, go with B, A, B, A". Preview committed (`8a24508`). **R4.6 integrated and committed 26 Nov 2026** (`f4f9ded`, `ui/r4-student`, §10.3). |
| R5 | Manuscript workspace | 8 | R5-a A, R5-b A adapted (no sticky), R5-c A, R5-d B, R5-e A (UX-P-05, feedback pass 1) | **Preview built 26 Nov 2026** (R5.1 to R5.8) on `ui/r5-workspace`, not committed. Revised after feedback pass 1. **Approved 26 Nov 2026** (UX-P-05: "accept R5"). Preview committed (`eff07da`). **R5.9 integrated 26 Nov 2026** (§10.5) and committed (`8b020e8`). |
| R6 | Forms and Defense Day | 9 | R6-a A, R6-b A, R6-c A with a Refresh button, R6-d A (owner, 27 Nov 2026, before the build) | **Brief written 27 Nov 2026** (R6.0). **Preview built 27 Nov 2026** (R6.1 to R6.7) on `ui/r6-forms`, not committed (§10.6). **Approved 27 Nov 2026** (UX-P-06: "Accept R6"), after the stepper focus fix. **R6.9 integrated 27 to 28 Nov 2026** (§10.7) and committed on `ui/r6-forms`. |
| R7a to R7d | Screens: Student, Adviser, Panel Member, Coordinator, with SV and LOGIN | 10 | R7a-a to R7a-f (UX-P-07a); R7b-a to R7b-e A, R7b-d B (owner, 30 Nov 2026, before the build) | **UX-P-07a approved 28 Nov 2026** (all points closed, §11.2). **R7a brief written 28 Nov 2026** (§11, R7.0) on `ui/r7-student`, made from `ui/r6-forms` (`d50f1f2`). D-1 and D-2 approved (owner, 28 Nov 2026). **R7a preview built 28 Nov 2026** (R7a.1 to R7a.9, §11.1) and committed 30 Nov 2026 (`4b17a7d`). **R7a.10 integrated and committed 30 Nov 2026** (§11.3, `428f7a6`). **R7a.11 navigation quick fix built, approved and committed 30 Nov 2026** (§11.4, §11.6; `8f4877d`, `47d7db0`). **R7b brief written and approved 30 Nov 2026** (§11, R7b.0; owner: "yes"): R7b-a to R7b-e with the recommended options; data gaps D-4b, D-7, D-8 approved 30 Nov 2026 (`DESIGN_DECISIONS.md` UX-P-07b). **R7b preview built 30 Nov 2026** (R7b.1 to R7b.6, §11.7) and committed (`ac83e9b`, pushed). **UX-P-07b approved 30 Nov 2026** (owner: "push the branch and approve"). The A3 picker stays as built (owner, 1 Dec 2026). **R7b.7 integrated 1 Dec 2026** on `ui/r7b-integrate` (§11.9) and committed. **R7c brief written and approved 1 Dec 2026** (§11, R7c.0; owner: "yes, approve with the recommended option"): R7c-a to R7c-e A; D-9 B, D-10 A, D-11 A. **R7c preview built 1 Dec 2026** (R7c.1 to R7c.5, §11.10) on `ui/r7c-panel` and committed (`da3b5be`). **UX-P-07c approved 1 Dec 2026** (owner: "Approve the adviser and panel screen"). **R7c.6 integrated 2 Dec 2026** on `ui/r7c-panel` (§11.11, §11.12) and committed (`c6d76b0`). The A5 identity fix followed on 3 Dec 2026 (§11.12). PR #100 (R7b.7 and R7c) merged into `dev` 3 Dec 2026. **R7d brief written and approved 3 Dec 2026** (§11, R7d.0; owner: "proceed with recommended and approve.") on `ui/r7d-coordinator`: R7d-a to R7d-g A, D-12 to D-15 A. It includes R7d.2 (session refresh) and R7d.3 to R7d.5 (the PR #100 review notes). **R7d.2 to R7d.5 built 3 Dec 2026** with issue #93 (§11.13) and committed (`3c90ad4`). **R7d.6 (LOGIN) and R7d.7 (C1) built 3 Dec 2026, R7d.8 (C2, with D-15), R7d.9 (C9) and R7d.1 (C10, `listAudit`) built 4 Dec 2026** (§11.14 to §11.18), not committed. **R7d.10 validated 4 Dec 2026** (§11.19). **UX-P-07d1 approved and R7d.11 integrated 4 Dec 2026** (§11.20), not committed. **R7d.12 (inbox pattern) done 4 Dec 2026** (§11.21). **Gate 1 and R7d.12 merged into `dev` 5 Dec 2026** (PR #101). Next: the gate 2 plan (§11.22), session 1; D-18 A approved 5 Dec 2026. **Session 1 built 5 Dec 2026** on `ui/r7d-gate2` (§11.23: carry-overs, D-18, R7d.13 C4), committed with session 2. **Session 2 built 5 Dec 2026** (§11.24: R7d.14 C5, R7d.15 C6, R7d.16 C7), committed 5 Dec 2026. **Session 3 built 5 Dec 2026** (§11.25: R7d.17 C3, R7d.18 C8, R7d.19 SV), committed 5 Dec 2026. Session 4: gate 2 validated and shown 5 Dec 2026 (§11.26, R7d.20). Owner changes built 5 Dec 2026 (§11.27). **Gate 2 approved and R7d.21 integrated 5 Dec 2026** (§11.28). R7d.22 is paused (owner, 5 Dec 2026). **LOGIN photo frame adopted 5 Dec 2026** (owner, on the `feat/landing-page` merge): the R7d.6 view keeps its logic (issues #88, #93, `ResetView`), and its frame is now the photo brand side with the footnote band (spec §5.1, option B) from `ui/r7d-login`. |
| R8 | Layer rule, clean-up, full validation | 11 | R8-a to R8-d (§12) | **R8 plan written and approved 5 Dec 2026** (§12; owner: "Proceed with your recommended plan"). R7d.22 folds into R8.8. **R8.1 to R8.5 built 5 Dec 2026** on `ui/r8-cleanup` (R8.3: re-export, owner choice). **UX-P-08 approved 5 Dec 2026** ("Approve them"); R8.6, R8.7 and the `ActionButton` move integrated the same day, not committed. **R8.8 done 5 Dec 2026** (`UI_UX_AUDIT.md` §5.1, UX-041 to UX-048; UX-041 and UX-042 fixed the same day, owner: "Fix them now"; UX-043 to UX-048 fixed the same day, owner: "Proceed those UX items"). **R8.9 done 5 Dec 2026** (`993ac6d`, all 5 commands pass). Next: the R8 pull request after PR #103 merges. Next: R8.9 after the owner reads the audit report. |

R3 to R6 build only patterns. Their previews show the patterns in `/lab` with mock data. R7 moves the real screens onto the patterns.

---

## 4. The round protocol

### 4.1 Build preview

1. Build the patterns of the round in `src/components/patterns/`. Write the tests first (§4.5).
2. Add a `/lab` page for each pattern: every variant and state, in light and dark (Task 2.1).
3. Run `pnpm lab:shots <round>` (Task 2.2). It saves screenshots for each viewport and theme in `ui-shots/<round>/`.
4. Do not change a live page in this step. Old components stay as they are.

### 4.2 Show it to the owner

Give the owner, in one message:

- The `/lab` links to open with `pnpm dev` (http://localhost:3000/lab/...).
- The screenshot folder (`ui-shots/<round>/`) and the viewports and themes in it.
- What changed and why, with the `DESIGN.md` and finding IDs (`UX-nnn`).
- The screens that will change when the round is integrated (from the `DESIGN.md` §7.4 registry).
- Known limits, and any dependency proposal.
- The decision points of the round, each with 2 or 3 options and a recommendation.

Then stop and wait. The owner gives feedback in words or on annotated screenshots. Revise, take new screenshots, and show again. Log each pass in the round's `UX-P-nn` block.

### 4.3 Gate

- The round passes only when the owner writes an explicit approval, for example "R1 approved". Record the exact words and the date in `DESIGN_DECISIONS.md` §3.
- If the round changed a `DESIGN.md` rule or closed a `D-nn` point, update `DESIGN.md` v0.3 in the same step (§5, Task 0.1).

### 4.4 Integrate

- Move the old components to the pattern folders. Leave a re-export at each old path until R8.
- Change call sites only as far as the round needs. Before you replace a component, list its props, callbacks, state, validation, accessibility, server-facing behavior, loading and error behavior, and call sites (retrofit plan §4.4). Keep each one, or record the change in the round's `UX-P-nn` block.
- No unrelated refactors.

### 4.5 Validate (each round)

| Check | Command or method | Pass |
| :---- | :---- | :---- |
| Lint | `pnpm lint` | No new error |
| Types | `pnpm typecheck` | Pass |
| Unit tests | `pnpm test` (full run, never part) | Pass |
| End-to-end | `pnpm test:e2e` | Pass |
| Build | `pnpm build` | Pass |
| Screens and themes | `pnpm lab:shots <round>` and the live pages the round changed | Owner-approved look in both themes, every viewport |
| Contrast | `tests/unit/components/contrast.test.ts` (Task R1.1) | Pass |
| Keyboard | Tab through each changed region in `/lab` and the live page | Every control reachable, visible focus, logical order, Escape closes overlays, focus returns |
| Reduced motion | Playwright with `reducedMotion: "reduce"` in `lab:shots` | No animation runs |
| Accessibility | `@axe-core/playwright` on the round's `/lab` pages, if the owner approves the package (§4 of `DESIGN_DECISIONS.md`) | No serious or critical issue |

#### 4.5.1 Screenshot schedule (owner, 26 Nov 2026)

The full live audit (`LAB_LIVE=1 … pnpm lab:shots audit`) is deferred to R7d. Before R7d, many routes and links do not exist yet (C10, PROCESS, Audit), so the audit repeats known errors. Each round shoots only what it changed.

| Round | Shots |
| :---- | :---- |
| R4, R5, R6 | The `/lab` shots of the round (`pnpm lab:shots r4`, and so on). Then live shots of the screens the round changed, only. R4: PROCESS (after R4.6) and S3. |
| R7a, R7b, R7c | Live shots of the screens of that role only, at the end of each sub-round |
| R7d | **The full live audit**, light and dark, all viewports. Every sitemap route exists by then, so a 404 or an error in a shot is a real finding. Compare with `ui-shots/r2-live/`. |
| R8 | One last full live audit, after the old components are removed |

- Take every live shot on the production build (`pnpm build`, `pnpm start -p 3100`, `LAB_PORT=3100`), not the dev server. The dev server shows its own error screens and reloads on each file change.
- Change no files during a run.
- A shot that passes in Playwright only means the picture was saved. Read `manifest.jsonl` (HTTP status, console errors) before you write a result.

Write the results in §13. Do not write "pass" for a check that you did not run.

---

## 5. Round 0: documents

### Task 0.1: `DESIGN.md` v0.3

**Files:** move `DESIGN.md` to `docs/stale/DESIGN_v0.2.md` (`git mv`), then write the new `DESIGN.md` v0.3 from it. AGENTS.md §4 forbids overwriting an approved document.

- [ ] Status line: "Draft v0.3 (date). v0.2 plus the retrofit decisions UX-D-01 to UX-D-05." Add a change-log entry.
- [ ] §1.1: add the rows from UX-D-03. Linear: shell, sidebar, status marks. Notion: reading comfort in the workspace and the thread feed. Stripe: forms, validation messages, confirm dialogs.
- [ ] §7.3: replace "There is no runtime theme switch." with the theme rule from UX-D-01.
- [ ] New §12.5 "Dark tokens": write "Values approved in UX-P-01" as a placeholder. Task R1.5 fills it.
- [ ] §14: D-04 closed (UX-D-01). D-09 closed with the proposal text (UX-D-04). D-11 closed: no React Bits, Base UI Toast (UX-D-04). D-10: "Decided in preview round UX-P-02."
- [ ] Add `theme-toggle`, `loading` and `error` to the §7.4 registry. Change the `toast` row to Base UI Toast.
- [ ] Update the pointers in `AGENTS.md` §6, `README.md` and `design/screens/README.md` if they name the version.

### Task 0.2: AGENTS.md §6 row

The owner asked for this row in UX-D-05.

- [ ] Add a row to the §6 table: "UI/UX retrofit | `docs/ui-ux-audit/` (`UI_UX_AUDIT.md`, `IMPLEMENTATION_PLAN.md`, `DESIGN_DECISIONS.md`) | Audit, build order and the approval log of the retrofit".
- [ ] Change the "Design system" row from "Draft v0.1" to "Draft v0.3".
- [ ] Edit nothing else in AGENTS.md.

### Task 0.3: old plan pointer

- [ ] The old plan already has a line that points here. Check that it is there.

**Commit (when told):** `docs: DESIGN.md v0.3 with dark mode and merged references, retrofit documents (UX-D-01 to UX-D-05)`

---

## 6. Round 1: Stage 1 audit

Autonomous. Read and run only. Do not change any app code in this round (retrofit plan §14, Stage 1).

### Task 1.1: run the app and take screenshots

- [x] Seed the demo data with `pnpm db:seed-dev` (needs `.env.local`). Run `pnpm dev`. **25 Nov 2026:** not run. The demo seed had already linked the sign-ins to the fake flow users, and `db:seed-dev` could break that link (`UI_UX_AUDIT.md` UX-X-06). The audit used a production build on port 3100, because the owner's dev server holds port 3000 and failed on 7 routes (UX-037).
- [x] Use the e2e sign-in setup (`tests/e2e/auth.setup.ts` saves one session for each role in `tests/e2e/.auth/`). Task 2.2 adds the screenshot tool. For the audit, use it in "live" mode: it opens each route of `spec/SITEMAP.md` with the saved session of its role.
- [x] Save the screenshots to `ui-shots/audit/<ID>-<viewport>-light.png`. Dark mode does not exist yet, so the audit checks light only and notes "dark: not built".
- [x] For routes with an id (`[prId]`, `[defenseId]`, `[id]`), take the ids from the seed. The tool finds them on the dashboards. No page links to SV or to a closed defense, so those ids come from `LAB_MILESTONE_ID` and `LAB_DEFENSE_ID` (UX-028).

Task 2.2 is small. Build it first, before Task 1.1, if that is easier. It changes no app code.

### Task 1.2: foundations (`UI_UX_AUDIT.md` §2)

- [x] Read `globals.css`, `layout.tsx`, `components.json` and `src/components/ui/button.tsx`.
- [x] List each raw hex value outside the token block, each spacing or size value that does not fit the scale, and each font size outside `DESIGN.md` §4.1. Use `Grep` for `#[0-9a-fA-F]{3,8}`, `text-\[`, `p-\[`, `h-\[`, `w-\[` in `src/`.
- [x] Check the focus ring on each control type.
- [x] Write one finding for each problem.

### Task 1.3: components (`UI_UX_AUDIT.md` §3)

- [x] Check each row of §3.1 to §3.5 against the code. Correct the row if the code changed.
- [x] Fill §3.6. For each control, list where it is used and check each state.
- [x] Note each control that two or more pages build on their own. That is a pattern candidate. Do not add a pattern to the registry without the owner.

### Task 1.4: role layouts (`UI_UX_AUDIT.md` §4)

- [x] Compare the four role layouts and `src/app/_components/role-shell.tsx`.
- [x] Compare each sidebar with the "Sidebars" table in `design/screens/README.md`.
- [x] Check that the next action is visible on each dashboard at 1024 × 768 without a scroll.

### Task 1.5: screens (`UI_UX_AUDIT.md` §5)

- [x] Fill one row for each route. Leave no route out. Report the route count for UX-X-02 to the owner. Do not change AGENTS.md.
- [x] For each screen, compare it with its `design/screens/<ID>.md`: regions, states, rules, first-day text.
- [x] Note repeated problems as one component finding, not as one finding on each screen.

### Task 1.6: workflows (`UI_UX_AUDIT.md` §6)

- [ ] Walk each flow in `spec/USERFLOW.md` with the demo accounts. **25 Nov 2026:** only consultation booking was walked live. The other flows were checked by code and screenshots (`UI_UX_AUDIT.md` §6). The rest waits for the owner (UX-X-06). At minimum: manuscript upload and a new commit, threads and replies, Ready and the gates, consultation booking, defense scheduling, Defense Day sheets and verdict, document Verify and Return, clearance.
- [x] For each action, compare the feedback with the retrofit plan §9 table. Check that each workflow result stays on the screen.
- [x] Undo nothing in the demo data by hand. Seed again if you need a clean state.

### Task 1.7: priorities

- [x] Score each finding (§1.3 of the audit). Escalate Critical findings to the owner at once.
- [x] Map each finding to a round in §3 of this plan. Add a task to the round if no task covers it.
- [x] Show the owner the top 10 findings and the changed rounds. This is the end of Stage 1.

**Commit (when told):** `docs: UI/UX audit, Stage 1 findings`

### 6.1 Stage 1 result: tasks added to the rounds

Task 1.7 mapped each finding in `UI_UX_AUDIT.md` to a round. The rows below are new tasks. Findings that an existing task already covers are listed in the audit only.

| Round | New task | Findings |
| :---- | :---- | :---- |
| H | H.1 PDF error state (§6.2) | UX-009 |
| H | H.2 Focus line (approved, UX-D-07): add `focus-visible:outline-solid` where `outline-none` is followed by `focus-visible:outline-2` (`button.tsx`, `form-parts.tsx`, `app-shell.tsx`, `nav-links.tsx`). One class in each place. | UX-001 |
| R1 | R1.1 adds a `--focus-*` token and one focus rule for every form control. The contrast test checks the ring at 3:1. | UX-001, UX-002 |
| R1 | R1.4 `BlockedAction`: a blocked primary is a neutral button with the reason, never a faded maroon fill. One reason for each row in compact tables. | UX-008, UX-024 |
| R1 | R1.4 `status`: one label map for document codes (`SIGNED_FINAL_MANUSCRIPT`, `CONFERENCE_CERT` …), gate kinds (`gate_1a` …) and statuses. The stamp is `w-fit`. | UX-015, UX-016 |
| R1 | R1.4 date formatter: `Tue 12 Jan 2027, 09:00 PHT`. Labels say "PHT", never "PST". | UX-021 |
| R1 | R1.4 `identity-line` also goes into the workspace header (R5) and S1 (R7a), with the thesis title (PRD D-25). | UX-030 |
| R1 | R1.5 LOGIN inputs use `border-input` (one-class change). | UX-003 |
| R1 | R1.1 `title` token: Source Serif 4 28/36. Map `text-lg` and `text-3xl` to the scale. | UX-004, UX-005 |
| R2 | R2.1 content region: one width rule (1200 px, reading text 72ch). | UX-006 |
| R2 | R2.1 sidebar items give the entry points to S5, A5, P4, C6 and SV after the event. | UX-027, UX-028 |
| R2 | R2.1 skip link to `#main`, `id="main"`, a Base UI drawer below 1024 px, the role label on a phone. | UX-029 |
| R2 | R2.2 and R2.3: one `ActionForm` contract (pending, success, error). Toast for small actions. `error.tsx` in each role segment. | UX-011, UX-026 |
| R3 | R3 form field (label, control, hint, error with `aria-describedby`), used by the side sheet. It is a pattern candidate: the owner decides at the R3 gate if it joins the registry. | UX-012, UX-013 |
| R3 | `queue-table`: sentence-case headers, `th scope`, `aria-sort`, stacked rows on a phone. `kpi-strip` per C1. | UX-014, UX-033, UX-036 |
| R3, R5, R7 | `ConfirmDialog` on every permanent action: Endorse, Gate 2, Record verdict, Verify (C4, C6 sheets), Close the stage. | UX-010 |
| R5 | Restart the dev server and check S2, A2, P2 and SV in `pnpm dev` before the R5 preview. | UX-037 |
| R6 | Read-only state for `defense-form` and `verdict` after the close. 48 px targets. A slot row names the Student. | UX-023, UX-025, UX-039 |
| R7 | Copy pass: no rule IDs in UI text, "Panel Member" for "Evaluator", S3 template sentences, spec empty-state texts, the "approve" words after UX-X-05. | UX-017, UX-018, UX-019, UX-020, UX-035 |
| R7a | S3 "Download form", only if the owner approves it (UX-X-07). | UX-032 |

### 6.2 Round H: hotfix before R1 (approved, UX-D-06)

**Why:** UX-009 is Critical. The fix is small and does not wait for R5.
**Gate:** the owner approves it in words, because it changes error handling (Behavior). A preview is the P2 page with the demo data, which shows the crash today.

- [x] Test first (`tests/unit/components/pdf-viewer.test.ts`): a document load error renders an inline message with "Try again". It does not throw.
- [x] `src/components/pdf-viewer.tsx`: pass `onLoadError` and an `error` element to `Document`, or set `suspense={false}`. Add an error boundary around the viewer in `pdf-pane.tsx`. "Try again" asks for a new signed link (`commitUrl`), so an expired link recovers. **As built:** `onLoadError` alone is not enough, because react-pdf calls it and then still throws while `suspense` is on. `Document` and `Page` both get `suspense={false}` and `error={<PdfLoadError onRetry />}`. New file `src/components/pdf-load-error.tsx` holds `PdfLoadError` and the backstop `PdfErrorBoundary`.
- [x] Check P2 with the demo data: the page stays, the threads and gate actions stay, the viewer shows the message. Checked for a storage 404 and for a CORS refusal (`ui-shots/round-h/`). "Try again" fetched a new signed link (2 different signatures) with no page error.
- [x] Validate (§4.5). Write the result in §13.

**Commit (when told):** `fix: the PDF viewer shows a load error in place and keeps the workspace (UX-009, FR-REV-03)`

#### Task H.2: focus line (approved, UX-D-07)

- [x] Test first (`tests/unit/components/focus-ring.test.ts`): every class string in `src/` with `outline-none` and `focus-visible:outline-<n>` also has `focus-visible:outline-solid`. Every `Button` variant renders it. 7 of 8 checks failed before the fix.
- [x] Add `focus-visible:outline-solid` in the 6 class strings: `src/components/ui/button.tsx`, `src/components/app-shell.tsx` (2), `src/components/nav-links.tsx`, `src/components/notification-panel.tsx`, `src/app/coordinator/_lib/form-parts.tsx`.
- [x] Check in a browser: sidebar links and Coordinator fields show a solid 2 px maroon outline. A maroon button shows the gold outline (`DESIGN.md` §10). Close-ups in `ui-shots/round-h/focus-*.png`.
- [x] Validate (§4.5). Native inputs without own focus classes still show the faint ring (UX-002, R1).

**Commit (when told):** `fix: visible focus outline on buttons, links and Coordinator fields (UX-001, DESIGN.md §10, WCAG 2.4.7)`

---

## 7. Round 2: the `/lab` showcase

### Task 2.1: `/lab` route

**Files:**
- Create: `src/app/lab/layout.tsx`, `src/app/lab/page.tsx` (index), `src/app/lab/_mock/` (mock data and mock-only components), `src/app/lab/[...slug]/` or one folder for each page
- Create: `tests/unit/lab-guard.test.ts`
- Modify: `eslint.config.mjs`, `.gitignore`

**Rules:**
- `layout.tsx` calls `notFound()` when `process.env.NODE_ENV === "production"`. `pnpm build && pnpm start` and Vercel then return a 404. The e2e run uses a production build, so it never sees `/lab`.
- `/lab` has no sign-in and needs none, because it shows mock data only.
- ESLint rule for `src/app/lab/**`: `no-restricted-imports` refuses `@/server/*`, `@/app/_lib/*` and every `actions` module. Allow type-only imports (`allowTypeImports: true` in `@typescript-eslint/no-restricted-imports`).
- Mock data uses fake names and the shapes of the real view-model types. Put it in `src/app/lab/_mock/`.
- Each page has a theme switch (light, dark, system) at the top, and the list of the states it shows.

**Pages (add more in each round):**

| Path | Content | Round |
| :---- | :---- | :---- |
| `/lab` | Index of all pages, with the round and the gate state of each | 2 |
| `/lab/foundations` | Ramps, semantic tokens, status tones, type scale, spacing, radius, focus ring, both themes side by side | R1 |
| `/lab/glyphs` | All glyphs at 16, 20 and 30 px, with names, in both themes | R1 |
| `/lab/patterns/<name>` | One page for each pattern: every variant and state | R1 to R6 |
| `/lab/states` | Loading, error, empty, success, toast, disabled with a reason | R2 |
| `/lab/motion` | The 2 or 3 timing options of D-10, side by side, with a reduced-motion switch | R2 |
| `/lab/screens/<ID>` | The real `view.tsx` of a screen with mock props, in its "First day" state and one working state | R7 |

**Tests:** `lab-guard.test.ts` sets `NODE_ENV` to `production`, calls the layout and expects the `notFound` error. With `development`, it renders the children.

- [x] Write the test. Run it. Expected: FAIL.
- [x] Build the layout, the index and the lint rule. Run `pnpm test tests/unit/lab-guard.test.ts && pnpm lint`. Expected: PASS.
- [x] Add `ui-shots/` to `.gitignore`. (Done in Task 2.2.)

**As built (25 Nov 2026):** `src/app/lab/layout.tsx` (guard, header, lab-only theme switch), `src/app/lab/page.tsx` (index), `src/app/lab/_mock/pages.ts` (page list and gate states), `src/app/lab/_mock/theme-switch.tsx` (sets the `dark` class for the tab only, until `theme-toggle` in R1.2). `tests/unit/lab-guard.test.ts` also checks the lint rule with the ESLint API. `tests/e2e/lab.spec.ts` checks the 404 in the production build. `pnpm lab:shots lab` (with `LAB_PORT=3000`) took 11 shots. The Next dev indicator shows in dev shots.

### Task 2.2: the screenshot tool

**Files:**
- Create: `playwright.lab.config.ts`, `tests/lab/shots.spec.ts`
- Modify: `package.json` (script `lab:shots`)

**Rules:**
- The config has its own `webServer`: `pnpm dev -p 3100`. The main `playwright.config.ts` does not change, so CI does not run it.
- Projects for the viewports in `UI_UX_AUDIT.md` §1.2. Each shot runs once with `colorScheme: "light"` and once with `"dark"`, and the reduced-motion pass uses `reducedMotion: "reduce"`.
- `lab:shots <round>` takes the list of `/lab` paths from a table in `tests/lab/shots.spec.ts`, keyed by round.
- "Live" mode (`LAB_LIVE=1`) opens real routes with the saved role sessions from `tests/e2e/.auth/` (Task 1.1). It reads `.env.local` like the main config. It never prints a secret.
- Output: `ui-shots/<round>/<page>-<viewport>-<theme>.png`, full page.

- [x] Build it. Run `pnpm lab:shots lab`. Expected: shots of `/lab` for each viewport and theme. **25 Nov 2026:** built. `/lab` does not exist until Task 2.1, so the tool was checked in live mode (`LAB_LIVE=1 … pnpm lab:shots audit`: 172 shots passed, then 28 for the defense routes).

**As built (25 Nov 2026):**

| Item | Value |
| :---- | :---- |
| Files | `playwright.lab.config.ts`, `tests/lab/shots.spec.ts`, `tests/lab/run.mjs` (passes the round in `LAB_ROUND`, because Playwright reads extra arguments as file filters), `package.json` script `lab:shots`, `ui-shots/` in `.gitignore` |
| Variables | `LAB_LIVE=1`, `LAB_THEMES` (`light`, `dark`), `LAB_VIEWPORTS` (`desktop`, `laptop`, `laptop-sm`, `tablet`, `phone`), `LAB_PORT` (default 3100), `LAB_WORKERS` (default 2), `LAB_MILESTONE_ID` (SV routes), `LAB_DEFENSE_ID` (defense routes with no link), `LAB_CORS_RELAY=1` |
| Port | Next 16 allows one `next dev` for each folder. If the owner already runs `pnpm dev` on port 3000, set `LAB_PORT=3000`, or run `pnpm build && pnpm start -p 3100`. |
| CORS relay | The file store allows only the origins of `scripts/set-storage-cors.mjs`. On another port, `LAB_CORS_RELAY=1` relays each file request in the test browser and adds the CORS header. It changes nothing on the file store. |
| Output | `ui-shots/<round>/<page>-<viewport>-<theme>.png` (full page), a reduced-motion pass at the first viewport (`<theme>-reduced`), and `ui-shots/<round>/manifest.jsonl` (final URL, HTTP status, `h1`, console and page errors). The tool removes the query string of each URL in a message, so no signed link reaches the disk. |

**Commit (when told):** `feat: development-only /lab showcase and screenshot tool (UX-D-05)`

---

## 8. Round R1: foundations

**Preview:** `/lab/foundations`, `/lab/glyphs`, `/lab/patterns/{status,blocked-action,flag,empty-state,identity-line,docket,stepper,theme-toggle}`.
**Decision points for the owner:** the dark values (§8.1 has a start set). Whether to add `@axe-core/playwright`.

### Task R1.1: tokens file (old Task 1)

**Files:**
- Create: `src/styles/tokens.css`
- Modify: `src/app/globals.css`: import the tokens. Remove the ramps, tone values and the shadcn `.dark` block. Remove the "D-01 and D-02 are still [CONFIRM]" comment.
- Test: `tests/unit/components/tokens.test.ts`, `tests/unit/components/contrast.test.ts`

**Interfaces:** the custom properties of `DESIGN.md` §12.1 to §12.4 with these exact names and values among them: `--color-maroon-600: #800000`, `--color-gold-400: #F4C430`, `--tone-returned-fg: #B3261E`, `--row-h-comfortable: 56px`, `--row-h-compact: 48px`, `--cell-pad-x: 16px`, `--row-action-w: 132px`, `--row-action-h: 32px`, `--kpi-num-size: 36px`, `--kpi-glyph-size: 30px`, `--glyph-stroke: 1.5`, `--glyph-tone-opacity: 0.16`, `--sidebar-w: 240px`, `--topbar-h: 56px`, `--target-tablet: 44px`, `--target-defense: 48px`. Keep the status token names that components use today (`--color-tone-*`), mapped to `--tone-*`.

**Dark theme structure:**
- The primitive ramps do not change between themes. The semantic tokens (§12.2) and the status tokens (§12.3) get a second value set under `.dark`.
- Change the variant in `globals.css` to `@custom-variant dark (&:where(.dark, .dark *));`, so the `.dark` class on `<html>` works.
- A component never uses `dark:` classes for colors. It uses the semantic tokens, and the tokens change.

**Tests:**
- `tokens.test.ts`: read `tokens.css` as text and check each name and value above. Check that `globals.css` holds no hex color. Check that each semantic and status token has a value in `:root` and in `.dark`.
- `contrast.test.ts`: parse both value sets. Compute the WCAG ratio. Each text pair (foreground on background, card, popover; muted on card; each tone fg on its bg; primary-foreground on primary) needs 4.5:1 or more. The input border and the focus ring need 3:1 or more on the surface they sit on.

- [x] Write the tests. Run `pnpm test tests/unit/components/tokens.test.ts tests/unit/components/contrast.test.ts`. Expected: FAIL.
- [x] Write `tokens.css` and the `.dark` set (§8.1). Run the tests and `pnpm build`. Expected: PASS. **As built:** the light look is pixel-identical (LOGIN compared with the audit shot). Added tokens: `--link` (links in dark need `maroon-300`: the primary maroon is about 2.5:1 on the dark ground), `--text-secondary`, `--divider-strong`, `--radius-card` (with `--radius-panel` kept as an alias until R8). The light set also answers to `.light`, so the `/lab` side-by-side panels work in a dark page.

### 8.1 Dark start set (a proposal for UX-P-01, not approved)

Warm neutrals, not an inversion. Maroon is too dark for text on a dark surface, so links and the focus ring use `maroon-300`. The ratios below were computed on 25 Nov 2026. The contrast test checks them again.

| Token | Light (v0.2) | Dark start value | Ratio in dark |
| :---- | :---- | :---- | :---- |
| `--background` (ground) | `neutral-50` | `#161112` | — |
| `--card` (surface) | `neutral-0` | `#1E1819` | — |
| `--popover` (raised) | `neutral-0` | `#262021` | — |
| `--secondary`, `--muted` (sunken) | `neutral-100` | `#120E0F` | — |
| `--foreground` (ink) | `neutral-900` | `#F4EFEF` | 16.42 on ground, 15.37 on surface |
| secondary text | `neutral-700` | `#D6CDCE` | 11.24 on surface |
| `--muted-foreground` | `neutral-600` | `#B3A8AA` | 7.58 on surface |
| `--border` (hairline) | `neutral-200` | `#3A3133` | — |
| divider strong | `neutral-300` | `#4D4345` | — |
| `--input` | `neutral-500` | `#8C8082` | 4.60 on surface |
| `--primary` / `--primary-foreground` | `maroon-600` / white | `maroon-500` `#9E2B2B` / white | 7.41 (label). The fill is 2.52 on ground: the preview decides if it needs an edge. |
| link and `--ring` | `maroon-600` | `maroon-300` `#D69393` | 7.53 on ground, 7.05 on surface |
| `--accent` / `--accent-foreground` | `maroon-50` / `maroon-700` | `#2A1414` / `#E9BFBF` | 10.48 |
| tone `neutral` fg / bg / line | §12.3 | `#C9BFC0` / `#262021` / `#3A3133` | 8.92 |
| tone `active` | §12.3 | `#9DBDF0` / `#14233A` / `#2B4670` | 8.24 |
| tone `pending` | §12.3 | `#F2B877` / `#33210D` / `#5C3D17` | 8.72 |
| tone `done` | §12.3 | `#84CFA4` / `#10291C` / `#24503A` | 8.44 |
| tone `returned` | §12.3 | `#F49A92` / `#3A1412` / `#6B2722` | 7.67 |
| tone `locked` | §12.3 | `#C9BFC0` / `#2A2324` / `#4D4345` | 8.57 |
| tone `achieved` | §12.3 | same as light: `#3D0505` on `#F4C430`, line `#D9A600` | 10.46 |

**Warning:** gold text on the dark ground has 11.38:1, but G8 still applies. Use gold only for `achieved` and the current step.

### Task R1.2: theme mechanism and `theme-toggle`

**Files:**
- Create: `src/components/patterns/theme-toggle/index.tsx`, `src/lib/theme.ts`
- Modify: `src/app/layout.tsx`
- Test: `tests/unit/components/theme.test.ts`

**Interfaces:**
- `src/lib/theme.ts`: `type ThemeChoice = "light" | "dark" | "system"`; `THEME_KEY = "theme"`; `resolveTheme(choice: ThemeChoice | null, prefersDark: boolean): "light" | "dark"`; `THEME_SCRIPT: string`. The script reads `localStorage` in a `try` block, falls back to `matchMedia("(prefers-color-scheme: dark)")`, and sets or removes the `dark` class and `color-scheme` on `<html>`.
- `layout.tsx`: `<html suppressHydrationWarning>`, and `<script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />` as the first child of `<head>`. The CSP allows inline scripts today (`next.config.ts`). If a CSP with `script-src` is added later, it needs a hash for this script.
- `ThemeToggle(props: { compact?: boolean })`: a client component. A Base UI menu or a 3-option radio group with the labels "Light", "Dark" and "System". The accessible name is "Theme". The choice writes `localStorage` and the class at once. In "system" mode it follows changes of the OS setting.

**Tests:** `resolveTheme` for each of the 6 cases. The script string sets `dark` when the stored choice is "dark", and leaves it out for "light" (run it in a `jsdom` or a fake `document`). The toggle has the accessible name "Theme" and 3 options.

- [x] Write the tests. Run them. Expected: FAIL. Build it. Run them. Expected: PASS. (The test and the code were written in one step; the test was not seen failing first.)
- [x] In R1, `/lab` shows the toggle. **As built:** a 3-option radio group, state in `useSyncExternalStore` (server snapshot "system"). `layout.tsx` gets `THEME_SCRIPT` only in R1.5, so no live page turns dark before the gate. The toggle moves into the live top bar in Task R1.4 (Integrate).

### Task R1.3: glyph set (old Task 2)

**Files:** create `src/components/patterns/glyphs/index.tsx`. Test: `tests/unit/components/glyphs.test.ts`.
**Interfaces:** `type GlyphName = "scan" | "verify" | "flag" | "return" | "seat" | "calendar" | "defense" | "gate" | "commit" | "clear" | "template" | "overview" | "student" | "users" | "audit" | "export" | "search" | "bell" | "done" | "todo" | "lock" | "received"`; `Glyph(props: { name: GlyphName; size?: 16 | 20 | 30; label?: string; className?: string })`. Without `label`: `aria-hidden="true"`. With it: `role="img"` and `aria-label`.

- [x] Test: each name has `viewBox="0 0 24 24"`, `stroke-width="1.5"`, round caps and joins, `stroke="currentColor"`, no `fill` except on the `.tone` element. Size 30 gives `width="30"`. Run it. Expected: FAIL.
- [x] Copy the path data from the `<symbol>` elements in `design/mockups/coordinator-mockups.html`. Map `g-mismatch` → `flag` and `g-def-a` → `defense`. The `.tone` element gets `fill="currentColor"` and `fill-opacity: var(--glyph-tone-opacity)`. Glyphs use `currentColor`, so they work in both themes. Run the test. Expected: PASS.

### Task R1.4: base patterns (old Task 3)

**Files:**
- Create: `src/components/patterns/{status,blocked-action,flag,empty-state,identity-line,docket,stepper}/index.tsx`
- Move from: `src/components/status/*`, `action-button.tsx`, `banners.tsx`, `empty-state.tsx`, `docket.tsx`, `milestone-stepper.tsx`. Leave a re-export at each old path until R8.
- Tests: move `tests/unit/components/{status,action-button,docket,stepper}.test.ts` to the new paths. Add `identity-line.test.ts`, `flag.test.ts`, `empty-state.test.ts`.

**Interfaces:**
- `StatusPill`, `DocumentStamp`, `OutsideChip`: the same props as today.
- `BlockedAction(props: { children; reason?: string; variant?: "primary" | "secondary" | "return" | "text"; size?: "default" | "compact" | "defense" } & ButtonHTMLAttributes)`.
- `Flag(props: { children: ReactNode; compact?: boolean })`: compact is a glyph with the text in a tooltip, and the text is also readable by a screen reader.
- `EmptyState(props: { title: string; body?: string; action?: ReactNode })`.
- `IdentityLine(props: { title: string; degreeLevel: "masters" | "doctoral"; adviser?: string; committee?: string[]; ownView?: boolean })`.
- `Docket(props: { step: 1 | 2 | 3 | 4; milestone: string; status: MilestoneStatus; blocker: string | null; action: ReactNode; formLink?: { href: string; label: string }; processLink?: boolean })`. No blocker shows "Nothing blocks this step."
- `Stepper(props: { current: 1 | 2 | 3 | 4; completed: number[]; compact?: boolean })`.

- [x] Tests: Docket shows "Step 2 of 4", the blocker line, one primary action, and the process link only when asked. IdentityLine has a serif title and "Master's" or "Doctoral". Flag in compact mode keeps the text for screen readers. EmptyState has no image. `return` variant has no solid fill. Run them. Expected: FAIL.
- [x] Build each pattern. First line `// Source: …` (the §7.4 Source column). Tokens and glyphs only. Pills keep the Lucide icons until R2 decides D-06 (`// D-06 open`).
- [x] Add each pattern's `/lab` page. Run `pnpm lab:shots r1`. **As built:** the patterns are new code. The old components are not changed and not yet re-exports, so no live page changes before the gate; R1.5 makes the old paths re-export. Also in R1.4: the label map for codes (`formLabel`, `gateLabel`, `gateResultLabel`, UX-016), `src/lib/date.ts` (`Tue 12 Jan 2027, 09:00 PHT`, UX-021), the blocked primary look (UX-008), the stamp width (UX-015), `IdentityLine` with the Student name for other roles (UX-030). The pattern pages are static folders, because the dev server failed on the dynamic route `/lab/patterns/[name]` (UX-037).

### Task R1.6: brand alignment (UX-D-10, UX-D-11: decided 26 Nov 2026)

- [x] Update `tokens.css` to the decided palette (gold, ramps, neutrals, status colors) and build the dark set from the brand colors. Run `contrast.test.ts`. **As built:** in `/lab` only, as `src/app/lab/_mock/brand-preview.css` under `.r1-preview` (test: `brand-tokens.test.ts`, light and dark contrast). R1.5 copies the values into `tokens.css`. New tokens in both files: `--progress` (the gold current step), `--wordmark` (maroon on light, white on dark).
- [x] Apply the decided font families and screen type scale (`layout.tsx` in R1.5, the `/lab` preview first). **As built:** the lab wrapper maps `font-serif` to Poppins, `font-sans` to Inter, `font-mono` to JetBrains Mono. `/lab/typography` shows set E (approved) next to A to D. Captions in the patterns use 0.8 rem (12.8 px).
- [x] Apply the decided icon stroke and fill rule to the glyph generator and its test. 1.75 px, outline only; the 20 tone shapes are removed. Status pill icons use 1.75 px too. `--glyph-tone-opacity` is unused now: remove it in R1.5.
- [x] Add a `brand-mark` pattern that shows the official artwork only (full logo, symbol, text wordmark) from `public/brand/`. It needs the master files (UX-X-19). No redraw, no recolor. **As built:** with no artwork, `full` shows the text treatment (the plain name in one weight, not the two-weight logo wordmark), and `symbol` shows nothing visible (a screen-reader name only).
- [x] `/lab/brand`: the logo treatments for LOGIN and the four role shells, light and dark, with the clear space and the 140 px rule.
- [x] Show the revised preview in UX-P-01 before R1.5. Stepper: completed maroon, current gold (`--progress`). Radius 6, 8, 12; soft maroon focus ring (preview CSS).

### Gate R1 → `UX-P-01`

Show the owner the R1 pages and shots (§4.2). Ask for: the dark values, the toggle form (menu or 3 options), the `@axe-core/playwright` proposal.

### Task R1.5: integrate R1 (approved 26 Nov 2026, UX-P-01)

**Do this first in the next session. R2 builds on it.** R1 is approved (`DESIGN_DECISIONS.md` UX-P-01). The approved values live in the `/lab` preview today; this task moves them into the live app. Work on a new branch `ui/r1-integrate` from `feat/design-system-inventory` (commit `c7b7a71`), unless the owner names another base.

**What the approval covers:** the preview at commits `6c5c9b5` and `c7b7a71`. Brand tokens: `src/app/lab/_mock/brand-preview.css` (UX-D-11). Fonts Poppins, Inter, JetBrains Mono. Glyphs 1.75 px outline. Patterns in `src/components/patterns/`. Squish theme switch (UX-D-13). Brand mark with text fallback.

**Tokens and fonts:**

- [x] `src/styles/tokens.css`: replace the `@theme` ramps (maroon, gold, neutral) and the `:root, .light` and `.dark` blocks with the values of `src/app/lab/_mock/brand-preview.css`. Keep the token names. The maroon and gold ramps now use the brand step names (maroon 500 = `#800000`, gold 500 = `#F4B41A`); `--primary` is `var(--color-maroon-500)`. Radii: `--radius-control: 6px`, `--radius-card: 8px`, `--radius-panel: 12px`, `--radius: 6px`. Move the soft focus ring rule (`:focus-visible` box shadow) into `globals.css` `@layer base`. Remove `--glyph-tone-opacity` (unused since R1.6).
- [x] Update `tests/unit/components/tokens.test.ts` to the brand values (it still expects `--color-maroon-600: #800000`, `--color-gold-400: #F4C430`, `--tone-returned-fg: #B3261E`). Then delete `brand-preview.css`, its import in `src/app/lab/layout.tsx` and the `r1-preview` class, and point `tests/unit/components/brand-tokens.test.ts` at `tokens.css` (or merge it into `tokens.test.ts` and `contrast.test.ts`).
- [x] `src/app/layout.tsx`: load Poppins (500, 600, 700), Inter (400, 500, 600) and JetBrains Mono (400, 500, 600) with `next/font/google`. Rename the font variables to `--font-display`, `--font-text`, `--font-data`, and map them in `globals.css` `@theme inline`: `--font-serif` (titles) to Poppins, `--font-sans` to Inter, `--font-mono` to JetBrains Mono. Remove Source Serif 4 and IBM Plex. Delete the `BRAND_FONTS` override in `src/app/lab/layout.tsx`. `/lab/typography` keeps its comparison fonts in `_mock/fonts.ts` (sets A to D load their own).
- [x] `src/app/layout.tsx`: `<html suppressHydrationWarning>` and `<script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />` as the first child of `<head>` (`src/lib/theme.ts`).

**Live components (no screen redesign, that is R7):**

- [x] Put `ThemeToggle` (compact) in the top bar of `src/components/app-shell.tsx`, before the bell, and on `/login`.
- [x] Wordmark: `src/components/app-shell.tsx:45` shows "PUP CpE Thesis Progress". Replace it with `<BrandMark variant="text" />` (UX-D-11 item 6: "ThesIsko"). LOGIN gets `<BrandMark variant="full" descriptor />` (text fallback until the artwork arrives).
- [x] Re-exports at the old paths, only where the props are the same: `src/components/status/*` (pill, stamp, chip: same props) and `src/components/empty-state.tsx` (`detail` maps to `body`: keep a thin adapter). Do **not** re-export `ActionButton` (9 files, prop `blockedReason`), `Docket` (3 files, different props), `MilestoneStepper` (2 files, different props) or `FlagBanner` (8 files): R7 moves those screens. Record each in the `UX-P-07` notes.
- [x] Old `src/components/milestone-stepper.tsx` uses gold for completed steps. Change its classes to the approved look (completed `bg-primary`, current `bg-progress` with `border-primary`) so the live stepper matches UX-D-11 now. Its test (`tests/unit/components/stepper.test.ts`) changes with it.
- [x] UX-002: one focus rule for native `input`, `select`, `textarea`, `summary`: `focus-visible` 2 px solid `--ring`, 2 px offset, plus the soft ring. UX-003: `src/app/(auth)/login/login-form.tsx:18`, `:27`, `:49` use `border-input`.
- [x] Raw palette classes outside `/lab` (`bg-neutral-100`, `hover:bg-neutral-100`, `text-maroon-600`, `border-neutral-300` and others, about 14): change each to the semantic token when it is one class (`bg-muted`, `text-primary`, `border-divider-strong`). List any larger case for R7.
- [x] `rounded-panel` (5 files outside `/lab`) is now 12 px. Popovers and cards in the shell should be `rounded-card` (8 px). Change them.
- [x] PDF canvas: `src/components/pdf-viewer.tsx` keeps a white page in dark. Add `bg-white` on the page wrapper only (an allowed exception, UX-D-01: "the PDF page stays light"). Check with the P2 demo commit (it shows the in-place error, so check with an uploaded test PDF or the S2 flow if available).

**Documents:**

- [x] `DESIGN.md` v0.4: `git mv DESIGN.md docs/stale/DESIGN_v0.3.md`, copy, then edit (AGENTS.md §4, no overwrite). Changes: §1 plan box and §1.1 (brand guide is the identity source, UX-D-10); §2 F1 narrowed to the PUP logo and seal, the ThesIsko mark allowed, Novie exception (UX-D-11 items 6, 7); G8 (gold = achieved and the current step); §3 palette and §12 tokens to the brand values; §4 fonts and the type scale (16 base, 1.25 ratio, 12.8 caption floor, 14 px table text); §6.1 radii 6, 8, 12 and the motion note (UX-D-12, UX-D-13); §6.2 glyphs 1.75 px outline only; §7.3 the theme switch (squish switch, "Use system"); §7.4 registry adds `brand-mark`; §8.2 stepper; §10 focus (outline plus soft ring); §11 emails use the horizontal logo; §12.5 the dark set; §14 D-04 closed. Update the `AGENTS.md` §6 row to "Draft v0.4" (the owner asked for that row in UX-D-05).

**Validate (§4.5):**

- [x] `pnpm lint`, `pnpm typecheck`, `pnpm test` (full), `pnpm build`, `pnpm test:e2e` (production build; see §9.0 for the port).
- [x] New e2e test (`tests/e2e/theme.spec.ts`): `/login` with `colorScheme: "dark"` gets `html.dark`; a stored `"light"` choice wins over a dark OS; the switch has the name "Dark theme".
- [x] `LAB_LIVE=1 pnpm lab:shots audit` in light and dark (§9.0). Compare with `ui-shots/audit/`. Every screen must render in dark with readable text. List problems for R7.

**As built (26 Nov 2026, branch `ui/r1-integrate`, not committed):**

| Item | Result |
| :---- | :---- |
| Tokens | `tokens.css` holds the brand ramps, the light set and the dark set of UX-P-01. The dark set also gets `--chart-*` values (the preview had none). `--glyph-stroke` is 1.75. `brand-preview.css` and `brand-tokens.test.ts` are deleted; `tokens.test.ts` checks the brand values, `contrast.test.ts` checks both sets. |
| Fonts | `layout.tsx` loads Poppins, Inter and JetBrains Mono as `--font-display`, `--font-text`, `--font-data`. `/lab/typography` sets those three variables for each comparison set. |
| Focus | `globals.css`: the soft ring on every `:focus-visible`, and a 2 px `--ring` outline with a 2 px offset on native `input`, `select`, `textarea`, `summary` (UX-002). The base outline color is now `outline-ring` (was `outline-ring/50`). |
| Shell and LOGIN | `BrandMark variant="text"` in the top bar, `ThemeToggle compact` before the bell. LOGIN: `BrandMark variant="full" descriptor`, the switch at the top right, `border-input` on the 3 inputs (UX-003). The page title stays "PUP CpE Thesis Progress" (an e2e test checks it; R7d decides). |
| Re-exports | `src/components/status/{status-pill,document-stamp,outside-chip,tone-icon}.tsx` re-export the pattern. `src/components/empty-state.tsx` is a thin adapter (`detail` → `body`). Not re-exported (R7, see UX-P-07): `ActionButton` (9 files, `blockedReason`), `Docket` (3 files), `MilestoneStepper` (2 files), `FlagBanner` (8 files). |
| Label fix | The call sites pass `"TDW 07"` to `DocumentStamp`. The pattern's `formLabel` gave "Tdw 07". `formLabel` now keeps "TDW nn" with a space or an underscore (test added). |
| Stepper | Old `milestone-stepper.tsx`: completed `bg-primary`, current `bg-progress` with `border-primary`, lines `bg-divider-strong` (test added). |
| Classes | Raw palette classes outside `/lab`: 5 were left (the others were in the old status, stepper and empty-state code). `hover:bg-neutral-200` → `hover:bg-border` (sidebar), `hover:bg-neutral-100` → `hover:bg-muted` (2), `bg-neutral-100` → `bg-muted` (sidebar). The `Button` primary keeps `hover:bg-maroon-700`, `active:bg-maroon-800` and `focus-visible:outline-gold-400` (brand hover, no token yet: R8). `text-primary` on 12 text links and 1 icon → `text-link` (same color in light; `--primary` text is about 3:1 in dark). `rounded-panel` → `rounded-card` in 5 files. |
| PDF | `Page` gets `className="w-fit bg-white"`. Not checked with a real PDF: the P2 demo commit shows the in-place error. |
| Screenshot tool | New optional `LAB_OUT` (output folder), so a before and after pair does not overwrite `ui-shots/audit/`. |

**Commit (when told):** `feat: integrate R1: brand tokens light and dark, brand fonts, theme script and switch, brand mark, focus and border fixes (UX-P-01, UX-D-11, UX-D-13, UX-002, UX-003)`

---

## 9. Round R2: shell and system states

### 9.0 Brief for a new session

Read this before you start R2. It holds what the earlier sessions learned.

**State on 26 Nov 2026:** branch `feat/design-system-inventory`, last commit `c7b7a71`, not pushed. PR #81 (`feat/guided-ledger`) is still open, so work on top of this branch (§1). R1 is approved; R1.5 is not done yet (do it first). R2 has not started. No R2 decision is taken.

**Read first:** `AGENTS.md`; `docs/ui-ux-audit/DESIGN_DECISIONS.md` (UX-D-01 to UX-D-13, the UX-P-01 record); `DESIGN.md` (v0.4 after R1.5); `design/screens/README.md` (Sidebars table); `docs/ui-ux-audit/UI_UX_AUDIT.md` findings UX-006, UX-011, UX-026 to UX-029; the brand guide `docs/reference/brand/ThesIsko-Design-Principles-Brand-Guidelines.docx` (sections Icons, Shapes and Buttons, Sample Application: Web and Mobile). The docx holds images; extract text with a zip reader if needed.

**Environment facts (Windows, Git Bash):**

| Topic | Fact |
| :---- | :---- |
| Dev server | Only one `next dev` can run in this folder (Next 16). If port 3000 is busy, reuse it: `LAB_PORT=3000 pnpm lab:shots …`. |
| Stale dev cache | If `pnpm dev` serves old CSS or returns 500 with "Jest worker encountered 2 child process exceptions", stop it, `rm -rf .next/dev`, start again (UX-037). |
| Production check | `pnpm build && pnpm start -p 3100`, then `E2E_PORT=3100 pnpm test:e2e` (otherwise the e2e run reuses the dev server on 3000). Before a new `pnpm start`, delete `.next/server/route-cache` (old prerenders point to old chunks). |
| Stopping servers | Stopping a background `pnpm` task leaves the `next` child alive. Find it with `netstat -ano \| grep ":3100 "` and stop it with `taskkill //PID <pid> //F //T` (check the command line first with `wmic process where processid=<pid> get commandline`). |
| Live screenshots | `LAB_LIVE=1 LAB_PORT=3000 LAB_CORS_RELAY=1 LAB_MILESTONE_ID=3371ed7d-8833-49ac-bf2a-57dfd691d5c1 LAB_DEFENSE_ID=fb4a0ce9-4de2-4966-ba5a-a92608fd6fd0 pnpm lab:shots audit`. The ids are the demo Pre-Final milestone and its defense. Sessions come from `tests/e2e/auth.setup.ts` (needs `.env.local`). |
| Demo data | Do not run `pnpm db:seed-dev` (UX-X-06). The sign-ins `student@`, `adviser@`, `panel@example.test` are linked to the furthest fake thesis (Milestone 3 open). |
| Vitest and next/font | A unit test that imports a file using `next/font/google` must mock it (see `tests/unit/lab-guard.test.ts`). |
| Tailwind v4 focus | `outline-none` plus `focus-visible:outline-2` draws nothing. Always add `focus-visible:outline-solid` (`tests/unit/components/focus-ring.test.ts` checks it). |
| Lab panels | `ThemePanels` shows light and dark side by side with `.light` and `.dark` wrappers. Token blocks must name `.light` too, or the light panel falls back to old values. |
| Git | `git config` is denied by the permission settings; do not try it. Commit only when the owner says so (AGENTS.md §2). |
| Private data | One demo student account in the dev data has a real-looking name and a non-`example.test` email. Never put it in docs, tests or commit text. |

**Scope of R2 (presentation only):** the app shell and the sidebar, the top-bar panels, the toast, loading and error states, motion tokens, the status and sidebar glyphs. Routes, data contracts, access checks and server actions do not change. The only new data reads are the ones listed in Task R2.1 and approved at the gate.

**Preview:** `/lab/patterns/{app-shell,sidebar,toast,top-bar}`, `/lab/states`, `/lab/motion`, `/lab/glyphs` (new glyphs). Add each to `src/app/lab/_mock/pages.ts` and to `LAB_ROUNDS.r2` in `tests/lab/shots.spec.ts`. Pages are static folders (no dynamic `[name]` route in `/lab`, UX-037).

**Decision points for the owner at gate UX-P-02 (show 2 or 3 options each, with a recommendation):**

| ID | Decision | Recommendation to show |
| :---- | :---- | :---- |
| D-06 | Status pill glyphs: draw `active`, `pending`, `achieved` (today Lucide icons) | Draw them on the brand icon grid (24 px, 1.75 px, outline only). `achieved` must not be a star (F1). |
| D-07 | 10 sidebar glyphs: Thesis process, Manuscript, Schedule, Defense results, Submission, Advisees, Review queue, Consultations, Availability, Assignments | Draw them in the same style; reuse the brand guide icon sheet names where they match (Manuscript, Schedule, Committee). |
| D-08 | Top-bar panels: notifications, search, user menu with preferences | Notifications in a right side sheet (Base UI `drawer`), user menu as a Base UI `menu` with the email preferences in a side sheet, **no search** (no search feature exists; a route-only `/` palette is optional, show it as option B). |
| D-10 | Motion timings for state changes, overlays, drawer, toast | Option A: 120 ms state, 160 ms overlay, spring for the drawer; reduced motion: none. Align with UX-D-12 and UX-D-13 (springs on the theme switch). |
| R2-a | Sidebar look | Brand sample: white sidebar, active item with a maroon-50 fill, maroon text and a 3 px maroon left marker; locked items muted with a `lock` glyph. Option B: the v0.2 neutral-100 sidebar. |
| R2-b | "Submission" item for Adviser, Panel Member, Coordinator (many records, the route needs a milestone id) | Leave the item out of these sidebars and link SV from each queue and record row instead (no new route). Option B: keep it locked with "Open it from a record". For the Student, link the current milestone once Gate 1b is done. |
| R2-c | Content width (UX-006) | 1280 px (brand guide, Spacing and Layout), 24 px gutters; reading text keeps 72ch. |

### Task R2.1: app shell and sidebar (old Task 4)

**Files:** create `src/components/patterns/{app-shell,sidebar}/index.tsx` and `src/components/patterns/sidebar/nav.ts`. Modify later (Integrate only): `src/components/app-shell.tsx`, `src/components/nav-links.tsx`, `src/app/_components/role-shell.tsx`. Tests: `tests/unit/components/sidebar.test.ts`, `tests/unit/components/app-shell.test.ts`.

**Today:** `src/app/_components/role-shell.tsx:14` hard-codes 4 (Student), 3 (Adviser), 2 (Panel Member) and 8 (Coordinator) items; `design/screens/README.md` lists 8, 6, 5 and 11 (UX-027). Dashboards link a defense only while it is scheduled, and no page links to SV (UX-028).

**Interfaces:**
- `type NavItem = { label: string; href: string | null; glyph: GlyphName; lockedReason: string | null; count?: number }` (`href: null` only for a locked item with no target yet).
- `type NavFacts = { milestone: 1 | 2 | 3 | null; gate1bDone: boolean; sheetsVerified: boolean; defenseId: string | null; milestoneId: string | null; panelAccess: boolean; defenseStarted: boolean }`.
- `navFor(role: UserRole, facts: NavFacts): NavItem[]` (pure, in `nav.ts`, no data access).
- `Sidebar(props: { items: NavItem[]; activeHref: string; label: string })`, client component for the active state (`usePathname`).
- `AppShell(props: { brand: ReactNode; roleLabel: string; nav: ReactNode; topBar: ReactNode; children: ReactNode })`.

**Data facts (list them in the UX-P-02 block; no new data function):** the role shell computes `NavFacts` from functions that exist and check access: Student `studentTracker(ctx)` (`src/server/data/tracker.ts:91`), Adviser `adviserDashboard(ctx)` (`src/server/data/queues.ts:86`), Panel Member `panelDashboard(ctx)` (`queues.ts:218`). The Coordinator needs no facts (no locked items). If a fact is missing from these results, do not add a query: show the item open and record the gap.

**Locked reasons (word for word, SITEMAP §9 style; check `spec/SITEMAP.md` §9 first):** Clearance "Opens at Milestone 3." Submission "Opens at Gate 1b." Defense results "Opens when the Coordinator verifies the sheets." Defense Day "Opens at the scheduled start." Manuscript (Panel Member) "Opens when your appointment and NDA are recorded." Thesis process (R4) and Audit (R7d) have no route yet: leave these two items out of the sidebar until their routes exist, and note it in the UX-P-02 block.

- [x] Tests first: `navFor("student", facts)` gives the README items in order ("Thesis process" left out until R4); Clearance locked before Milestone 3 with its reason; Submission locked until `gate1bDone`, then `href` `/student/submission/<milestoneId>`; Defense results links `/student/defense/<defenseId>` once `sheetsVerified`. Adviser and Panel Member: per README and decision R2-b. A locked item: `aria-disabled="true"`, focusable (`tabIndex=0`, not a link), `lock` glyph, reason linked with `aria-describedby` and shown in a tooltip on hover and focus (Base UI `tooltip`). The active item has `aria-current="page"`. The shell's first focusable element is a skip link to `#main`, and `<main id="main">`.
- [x] Build per `DESIGN.md` v0.4 §5.1 and decision R2-a: 3 px maroon masthead rule, 56 px top bar (brand mark text treatment, role label, the D-08 controls, the theme switch, user menu), 240 px sidebar, content width per R2-c. Below 1024 px the sidebar is a Base UI `drawer` (focus trap, Escape closes, focus returns to the menu button). Brand rule: 20 px icons in navigation, label with each icon.
- [x] `/lab/patterns/app-shell` and `/lab/patterns/sidebar`: each role's sidebar with mock facts (first day, Milestone 3, after the defense), desktop and tablet (drawer open and closed), light and dark.

### Task R2.2: top-bar panels (D-08)

- [x] Build the options of D-08 in `/lab/patterns/top-bar`. Keep the behavior of today's panels: `NotificationPanel` (`src/components/notification-panel.tsx`, mark read and mark all read via `src/app/_lib/notification-actions.ts`) and `PreferencesForm` (`src/components/preferences-form.tsx`, `savePreferencesAction`). In `/lab`, pass mock actions as props (server action modules cannot be imported in `/lab`; the lint rule refuses them).
- [x] The unread count badge: 12.8 px minimum (UX-005: `text-[11px]` today).

### Task R2.3: toast

**Files:** `src/components/patterns/toast/index.tsx`. Test: `tests/unit/components/toast.test.ts`.
**Interfaces:** `ToastProvider` (root layout, Integrate only), `useToast(): { show(t: { label: string; tone: "done" | "returned" | "neutral"; glyph?: GlyphName }): void }`.

- [x] `@base-ui/react/toast` (installed, 1.9.0). 4 s timeout, `role="status"` (polite), glyph and label, tokens only, pause on hover and focus, motion per D-10 with a reduced-motion path.
- [x] Rule (UX-D-04): toast only for small confirmations (preferences saved, availability published, slot requested, file uploaded). A workflow result (Returned, Endorsed, Scheduled, Verified) stays on the screen.

### Task R2.4: one form-feedback contract (UX-011)

- [x] Today there are two `ActionForm` components: `src/app/_components/action-form.tsx` (silent success, error `role="alert"`) and `src/app/coordinator/_lib/form-parts.tsx` (ok line in a polite status). Design one contract: pending (button label and `aria-busy`, button stays focusable), success (toast for small actions, on-screen result for workflow actions), error (`role="alert"` under the form, linked to the field when the server names one). Show both cases in `/lab/states`. Integrate in R3 with the form-field pattern (UX-012); in R2 only the contract and the preview.

### Task R2.5: loading and error states (UX-026)

**Files:** `src/components/patterns/{loading,error}/index.tsx`. Modify (Integrate): `src/app/_components/page-loading.tsx` (re-export).

- [x] Loading: blocks of the content's size, no shimmer, `aria-busy="true"` on the region, hidden text "Loading".
- [x] Error: inline, names what failed and what to do, "Try again" calls `reset()`; no stack trace, no internal code. Add `error.tsx` to each role segment (`src/app/{student,adviser,panel,coordinator}/error.tsx`, client components) at Integrate, so a server error stays inside the shell. Test with a page that throws in `/lab/states`.
- [x] `/lab/states`: loading, error, empty, success toast, disabled with a reason, in both themes.

### Task R2.6: motion (D-10)

- [x] `/lab/motion`: 2 or 3 timing options side by side for a state change (pill, row), a dialog or side sheet, the drawer, the toast, with a reduced-motion switch. Entry animations of pages: none in every option. Show the theme switch springs (UX-D-13) next to them.
- [x] After the gate: `--motion-*` tokens in `tokens.css`, `DESIGN.md` §6.1. CSS transitions use the tokens; `motion/react` only where CSS cannot (springs, exit animations). The reduced-motion rule in `globals.css` stays.

### Task R2.7: glyphs (D-06, D-07)

- [x] Draw the candidate glyphs as SVG paths on the 24 px grid, 1.75 px stroke, round caps and joins, outline only (brand guide, Icons). No star, seal, laurel or torch (F1). Show 2 options for each concept in `/lab/glyphs`.
- [x] After the gate: add the approved names to `GlyphName` in `src/components/patterns/glyphs/index.tsx` and to `tests/unit/components/glyphs.test.ts` (it checks the exact name list). Replace the Lucide icons in the status pills (`// D-06 open` comment in `src/components/patterns/status/index.tsx`).

**Suggestion for later rounds (UX-D-15, UX-D-16, from UX-P-02 feedback):** each screen gets its own `loading.tsx` from the R2 shapes and presets. R3: the queue and inbox rows. R4: the task list and the Thesis process. R5: the manuscript workspace (PDF area, threads list). R6: forms and the Defense Day sheet. R7: compose the `loading.tsx` of each screen and check that no message, count or result moves the layout. Other loading motion to consider then: a thin route-change bar in the top bar, and a progress bar for file uploads.

### Gate R2 → `UX-P-02`

Show the owner (§4.2): the `/lab` links, `ui-shots/r2/` (all viewports, both themes), the decision table of §9.0 with options and recommendations, the data facts of Task R2.1, the screens that change at Integrate (all signed-in screens: the shell; the toast on small confirmations; `error.tsx` in each role segment). Stop and wait for explicit approval ("R2 approved"). Record it in `DESIGN_DECISIONS.md` (copy the UX-P-nn block).

### Task R2.8: integrate R2 (after the gate only)

- [x] Draw the approved glyphs (Task R2.7).
- [x] Put `AppShell` and `Sidebar` on the four role layouts through `role-shell.tsx`: compute `NavFacts` with the approved data calls; keep `RoleGate` as it is (access).
- [x] `ToastProvider` in `src/app/layout.tsx`; toast on the small confirmations that exist today.
- [x] `error.tsx` and the new loading blocks in each role segment.
- [x] Fix e2e selectors that used the old navigation (`tests/e2e/portals.spec.ts`).
- [x] Validate (§4.5): lint, typecheck, full test, build, e2e on the production build, `LAB_LIVE=1` audit shots in light and dark, keyboard walk of the shell (skip link, sidebar, drawer, menus, Escape and focus return), reduced motion.
- [x] Update `DESIGN.md` (new version) for D-06, D-07, D-08, D-10 and the sidebar decisions; close them in §14.

**As built (26 Nov 2026, branch `ui/r2-shell`, not committed):**

| Item | Result |
| :---- | :---- |
| Shell | `role-shell.tsx` renders the `AppShell` pattern with `LiveSidebar` and `ShellTopBar` (`src/app/_components/shell-top-bar.tsx`). `RoleGate` is unchanged. The old `src/components/app-shell.tsx` and `nav-links.tsx` are not used any more (R8 removes them). |
| Sidebar facts | `src/app/_lib/nav-facts.ts` (pure, tested): Student `studentTracker` + `submissionFor`, `sheetsVerified` from the status (CLOSED or later); Adviser `adviserDashboard`; Panel Member `panelDashboard`. A failed read gives the items with no facts; the shell never breaks. |
| Page markup | The 22 role pages that rendered their own `<main>` render a `<div>` now (one main landmark, in the shell). Their padding and the 1200 px limit moved to the shell (1280 px, R2-c). The 960 px reading widths stay. A1 has `id="queue"` for the "Review queue" item. |
| Toast | `ToastProvider` in the root layout. `useToast` outside a provider is a no-op. `ActionForm` takes `successToast`: "Slot requested.", "Topic saved.", "Availability published.", and the shell shows "Preferences saved.". File uploads use other components: no toast yet (R3). |
| States | `error.tsx` in the 4 role folders (`SegmentError`). Each `loading.tsx` uses a page preset (dashboard, record, form, queue). |
| Glyphs | The pills use the domain glyphs (D-06). The sidebar uses the D-07 glyphs. |
| e2e | No old selector broke. New `tests/e2e/shell.spec.ts` (skip link, current page, locked reasons, Escape and focus return for the sheet and the drawer). |

**Commit (when told):** `feat: app shell and sidebar with locked items, top-bar panels, toast, loading and error states, motion tokens (DESIGN.md §5.1, BR-18, UX-D-04, UX-027 to UX-029)`

---

## 10. Rounds R3 to R6: patterns

Each round: build the patterns with tests, add `/lab` pages, take the shots, pass the gate, then integrate only the re-exports. The live screens change in R7. Exception: a round can move a shared component onto its pattern at Integrate when the gate approves it (R3: the two `ActionForm` components, decision R3-h for the confirm dialog).

### 10.0 Brief for R3 (new session)

Read this before you start R3. It holds what the R1 and R2 sessions learned.

**State on 26 Nov 2026:** branch `ui/r2-shell`, last commit `ad2c760` (R2), on top of `9d663dd` (R1.5). Nothing is pushed. R1 (UX-P-01) and R2 (UX-P-02) are approved, integrated and committed. `DESIGN.md` is v0.5. PR #81 (`feat/guided-ledger`) was still open: check it first (§1 step 2).

**Branch:** make `ui/r3-patterns` from `ui/r2-shell`. Commit only when the owner says so (AGENTS.md §2).

**Read first, in this order:**

1. `AGENTS.md` (§2, §5, §7, §8, §9).
2. `docs/ui-ux-audit/DESIGN_DECISIONS.md`: UX-D-01 to UX-D-16, the UX-P-02 record (it holds the owner's words and the "keep both" rule of UX-D-16).
3. `DESIGN.md` v0.5: §2 (Guided Ledger), §5.4 (densities), §5.6 (breakpoints), §8.4 (reserved message space, fixed slots), §8.9 (dialogs, Return composer), §10 (accessibility, forms), §7.4 (registry rows `queue-table`, `kpi-strip`, `inbox`, `side-sheet`, `return-composer`, `dialog`).
4. `design/screens/C1.md`, `C2.md`, `C3.md`, `C4.md`, `C5.md` (the main users of these patterns), `A1.md`, `P1.md`. The visual reference for C1 and C4: `design/mockups/coordinator-mockups.html` v5.
5. `docs/ui-ux-audit/UI_UX_AUDIT.md` findings UX-010, UX-011, UX-012, UX-013, UX-014, UX-033, UX-034, UX-036.
6. This section and the R3 task list below.

**What R1 and R2 built that R3 uses (do not rebuild):**

| Part | Where | Use in R3 |
| :---- | :---- | :---- |
| Tokens, light and dark, motion tokens | `src/styles/tokens.css` (`--row-h-*`, `--cell-pad-x`, `--row-action-w/h`, `--kpi-*`, `--motion-*`, `--ease-drawer`) | Tables, KPI strip, dialog and sheet motion |
| Glyphs (35) | `src/components/patterns/glyphs` | Row glyphs, KPI glyphs (30 px), dialog glyphs |
| Status pill, stamp, labels | `src/components/patterns/status` (`formLabel`, `gateLabel`) | Table cells; no codes in the UI (UX-016) |
| `BlockedAction` | `src/components/patterns/blocked-action` | Row actions with a reason (compact size = 132 × 32 px) |
| `FormFeedback`, `PendingButton` | `src/components/patterns/form-feedback` | The one feedback contract (R3.7) |
| `LoadingBlocks` (`rows` shape), `PageLoadingBlocks` | `src/components/patterns/loading` | Queue and table loading |
| `useToast` | `src/components/patterns/toast` (provider in the root layout) | Small confirmations only (UX-D-04) |
| Base UI drawer, menu, tooltip, dialog | `@base-ui/react` 1.9.0 (installed) | Side sheet (drawer), dialog, cell tooltip |
| Side-sheet look | `SheetPopup` in `src/components/patterns/top-bar/index.tsx` | Move it into the new `side-sheet` pattern and import it back in `top-bar` |

**Environment facts (Windows, Git Bash). They add to §9.0:**

| Topic | Fact |
| :---- | :---- |
| Dev server | The owner's `next dev` runs on port 3000 for this folder. Reuse it: `LAB_PORT=3000 pnpm lab:shots r3`. Do not start a second dev server. |
| Production check | `pnpm build`, delete `.next/server/route-cache`, `pnpm start -p 3100`, then `E2E_PORT=3100 pnpm test:e2e`. Stop the server with `taskkill //PID <pid> //F //T` (find it with `netstat -ano \| grep ":3100 "`). The "failed" notice after you stop it is expected. |
| Load | Do not run the full unit suite while `lab:shots` or a build runs. In R2 that gave 4 data-layer timeouts at about 11 s. Run the suite alone. |
| `cacheComponents` | A `/lab` page that reads `searchParams` must read it inside `<Suspense>`, or the dev server logs "runtime data during prerendering" on every shot. |
| Busy regions | `lab:shots` waits up to 20 s for `[aria-busy="true"]` to go. A page with loading demos is slow to shoot; that is expected. |
| Server and client | A server `/lab` page must not import plain data from a `"use client"` module (it becomes a client reference). Put mock data in a plain `.ts` file (see `src/app/lab/_mock/shell-facts.ts`). Functions as props go only from a client component. |
| Regex in Python heredocs | A Python string turns `\b` into a backspace character. Write test files with the Write tool, or use raw strings, and check with `grep -nP '\x08'`. |
| Focused shots | For one demo region, use a small Playwright script with `locator.screenshot()` (the R2 one: `chromium` from `createRequire(process.cwd() + "/package.json")("@playwright/test")`). |
| Private data | One demo student account has a real-looking name and a non-`example.test` email. It appears in live C1 and C2 shots. Never put it in docs, tests or commit text. Scan staged lines for emails before a commit. |

**Rules that bind every R3 pattern:**

- UX-D-16: every message, result, count or reason has a fixed slot; a long text is clamped on the screen with the full text in the DOM; write one fact in 25 words or fewer.
- UX-D-04: a toast confirms a small action only. Verify, Return, Endorse, Close and other workflow results stay on the screen.
- G1 and G8: one maroon button in each region. No solid red button (F3). Return is a tinted or outline button.
- BR-18: a blocked action uses `aria-disabled` and shows its reason (`BlockedAction`).
- BR-17: a flag never blocks and never looks like a block.
- Both themes, WCAG 2.2 AA, `focus-visible:outline-solid` on every custom focus style, 44 px targets on tablet.
- Tokens only. No raw palette class (`bg-neutral-…`, `text-maroon-…`) and no hex outside `tokens.css`.
- Mock data only in `/lab`. Change no live page before the gate, except as R3.10 lists.

**Data:** R3 adds no data function and no data call. Facts for R7, so the gate can see them now:

| Need | Existing source | Gap |
| :---- | :---- | :---- |
| C1 KPI count | `coordinatorOverview(ctx).kpis[].count` | None |
| C1 KPI oldest age | `coordinatorOverview(ctx).queue[]` grouped by `kind`, max `daysWaiting` | None (computed in the page) |
| C1 KPI "late" | none | The threshold is decision R3-a |
| C4 scan inbox (all Students) | `coordinatorOverview(ctx).queue` items with `kind: "review_documents"`, then `deliverables(ctx, milestoneId)` for each milestone | One call for each milestone with waiting scans. If that is too slow, R7d proposes one list function for the owner's approval. |

**Decision points for the owner at gate UX-P-03 (show 2 or 3 options each, with a recommendation):**

| ID | Decision | Recommendation to show |
| :---- | :---- | :---- |
| R3-a | When an age is "late" (amber) in the KPI strip and the inbox | A: one value, 5 days. B: a value for each queue kind (scans 3 d, dates 5 d, committees 7 d). C: no late style until the owner sets the targets (AGENTS.md §4: success targets are the owner's). Recommend C for now, with A as the switch-on value. |
| R3-b | Tables on a phone (UX-036, `DESIGN.md` §5.6) | A: stacked rows (label and value pairs, the action last). B: horizontal scroll in a framed region. Recommend A. |
| R3-c | A long title in a compact row | A: one line, full text in a tooltip and on focus (`DESIGN.md` plan). B: two-line clamp. Recommend A, with the full text in the DOM (UX-D-16). |
| R3-d | Side-sheet width | A: 400 px. B: 480 px. C: 560 px. Full width below 640 px in all. Recommend B for C2, C3, C8, C9 forms. |
| R3-e | Confirm-dialog copy and button for permanent actions (UX-010) | A: a maroon confirm button named with the verb ("Verify", "Endorse"), then "Cancel"; focus starts on "Cancel". B: the same buttons; focus starts on the confirm button. Recommend A: a permanent action (BR-19) needs one more deliberate step. |
| R3-f | Row action look | A: compact outline button, maroon only for the one primary row action of the screen. B: a text link. Recommend A (equal widths, UX-014). |
| R3-g | Dark backdrop for dialogs and sheets (R2 known limit) | A: a new `--scrim` token (`rgb(15 23 42 / 0.45)` light, `rgb(2 6 23 / 0.6)` dark). B: keep `bg-foreground/30`. Recommend A. |
| R3-i | A blocked row action in a compact 48 px row (found in the preview) | A: a `lock` glyph in the button, `aria-disabled`, the reason linked with `aria-describedby` and shown in a tooltip on hover and focus (`DESIGN.md` §8.5 compact rule). B: the row grows to show the reason under the button. Recommend A (UX-D-16: fixed row height). |
| R3-h | Wire `ConfirmDialog` to the live permanent actions at R3 Integrate | A: yes, at R3.10 (UX-010 is High: Endorse, Gate 2, Record verdict, Verify, "Scan matches", Close the stage run on one click today). B: wait for R5 (gate box) and R7. Recommend A: the call sites keep their server actions; only a dialog step is added. |

**Gate UX-P-03 message (§4.2):** the `/lab` links, `ui-shots/r3/`, the decision table above with options and a recommendation each, the data facts table, the screens that change at Integrate, known limits. Stop and wait for "R3 approved".


| Pattern | Interface | Tests that must fail first |
| :---- | :---- | :---- |
| `queue-table` | `QueueTable<Row>(props: { columns: { key; label; width?; render? }[]; rows: Row[]; density: "compact" \| "comfortable"; groupBy?; action?: (r) => { label; href?; onClick?; reason? }; empty: ReactNode; sort?: { key; dir } })` | Compact uses `table-layout: fixed` and `--row-h-compact`. Every row action has the same width (`--row-action-w`). A 200-character title is one line, and the full text is in a tooltip and on focus. `empty` shows when there are no rows. Sortable headers have `aria-sort`. |
| `kpi-strip` | `KpiStrip(props: { items: { label; count; oldestDays; late; glyph; href; selected? }[] })` | The count uses `--kpi-num-size`. The age shows as "6d", with the late style when `late`. A count of 0 is muted. |
| `inbox` | `Inbox(props: { list; viewer; record })` | 300 px / flexible / 300 px at laptop. Below 1024 px the record moves under the viewer. |
| `return-composer` | `ReturnComposer(props: { onSend(reason); onCancel(); placeholder })` | Label "Reason for return". "Send return" has `aria-disabled` and "Write a reason first" while the field is empty or only spaces. No preset reasons. |
| `dialog` | `ConfirmDialog(props: { title; body; confirmLabel; onConfirm; open; onOpenChange })` | `role="dialog"`, title, body, the confirm button and "Cancel". Focus moves in, Escape closes, focus returns to the opener. Verify copy: "Verify {form} for {Student}?" and "This locks the document." |
| `side-sheet` | `SideSheet(props: { title; open; onOpenChange; children; footer })` | Opens from the right, focus trap, Escape closes. Full width below 640 px. Forms follow Stripe: label above the field, helper text under it, the error under the field and linked with `aria-describedby`. |

Use Base UI `dialog` for `dialog` and Base UI `drawer` for `side-sheet` (the R2 sheets use the drawer; keep one look). Visual reference for C1 and C4: `design/mockups/coordinator-mockups.html` v5.

**R3 tasks.** Tests first for each pattern (the table above lists the tests that must fail first). Each pattern: `src/components/patterns/<name>/index.tsx`, first line `// Source: <reference>`, a typed props contract, tokens and glyphs only, a `/lab/patterns/<name>` page with every state in light and dark, and a row in `src/app/lab/_mock/pages.ts` and in `LAB_ROUNDS.r3` of `tests/lab/shots.spec.ts`.

- [x] **R3.1 `queue-table`.** Real `<table>` markup, `th scope="col"`, sentence-case headers (UX-014), `aria-sort` on sortable headers (sort is a prop: the page sorts, the pattern shows). Densities: compact 48 px with `table-layout: fixed`, comfortable 56 px. Equal row actions (`--row-action-w`) with `BlockedAction` for a blocked row. Long text per R3-c. Phone per R3-b. `empty` slot; loading uses `LoadingBlocks shape="rows"`. Group headers (`groupBy`) as `<tbody>` with a row header. Move the two copies of `th` and `td` (`src/app/_components/dash.tsx`, `src/app/coordinator/_lib/page-header.tsx`) only at R7; leave them now.
- [x] **R3.2 `kpi-strip`.** C1: six cells (All waiting, Check scans, Confirm dates, Appoint committees, Close defenses, Check clearance). The count in `--kpi-num-size` mono, the age "6d" beside it, the 30 px glyph top right, the label below. A cell is a link that filters the queue (`aria-current` on the selected one). A count of 0 is muted. Late style per R3-a. Fixed cell height (UX-D-16): a 3-digit count does not move the strip.
- [x] **R3.3 `inbox`.** Three regions: list 300 px, viewer flexible, record 300 px at laptop; below 1024 px the record goes under the viewer. The list is a `listbox`-like list of links (one per scan, oldest first) with the stamp, the Student, the age and the milestone. The viewer slot takes the existing `PdfViewer` in `/lab` with a mock file or a placeholder (no storage call in `/lab`). The record shows the 2-step state bar and the two actions (Verify maroon, Return outline). First day text from `C4.md`.
- [x] **R3.4 `return-composer`.** Label "Reason for return". One placeholder example. "Send return" is a `BlockedAction` with "Write a reason first" while the text is empty or only spaces. "Cancel" returns focus to the Return button. No preset reasons. The result after sending stays on the screen ("Returned to <Student>", the reason in quotes, the time). The error slot is a `FormFeedback`.
- [x] **R3.5 `dialog` (`ConfirmDialog`).** Base UI dialog: `role="dialog"`, title, one-sentence body, confirm and Cancel, focus per R3-e, Escape closes, focus returns to the opener. While the action runs, the confirm button is a `PendingButton`; an error shows in a `FormFeedback` inside the dialog and the dialog stays open. Copy: "Verify {form} for {Student}?" / "This locks the document." and the same shape for Endorse, Gate 2, Record verdict, "Scan matches", Close the stage. No red fill (F3).
- [x] **R3.6 `side-sheet`.** Move `SheetPopup` out of `top-bar` into this pattern with `title`, `open`, `onOpenChange`, `children`, `footer` (sticky footer with the one primary action). Width per R3-d, full width below 640 px. Scrim per R3-g. `top-bar` imports it back (no visual change there).
- [x] **R3.7 `form-field` and one form-feedback contract (UX-011, UX-012, UX-013).** `FormField({ label, hint?, error?, children })` gives ids and wires `aria-describedby` (hint and error) and `aria-invalid` on the control; the error slot under the field is fixed height (UX-D-16). One control class set (`inputClass`, `fieldClass` and the LOGIN classes become one) for input, select and textarea, 44 px high on tablet. In `/lab/states` and `/lab/patterns/form-field`: a side-sheet form with a hint, a field error from the server, a small-action toast and a workflow result. The owner decides at the gate if `form-field` joins the registry (§6.1 row R3).
- [x] **R3.8 loading by screen (UX-D-15 suggestion).** Add the queue and inbox shapes to `loading` if R3.1 and R3.3 need them (for example an inbox preset: list, viewer block, record). The pulse is the approved effect.
- [x] **R3.9 preview.** `pnpm lab:shots r3` (all viewports, light and dark, the reduced pass). Keyboard walk in `/lab`: table sort headers, row actions, KPI links, the inbox list, the dialog (Escape, focus return), the sheet (focus trap, Escape, focus return), the composer. Then the gate message (§10.0). Stop.
- [x] **R3.10 integrate (after "R3 approved" only). R3 is approved (UX-P-03, 26 Nov 2026). Read the brief in §10.1 first; it replaces the list below where they differ.** Built 26 Nov 2026, not committed: §10.2.
  - Re-export the new patterns where an old component has the same props (none expected; list what you leave).
  - Move both `ActionForm` components (`src/app/_components/action-form.tsx`, `src/app/coordinator/_lib/form-parts.tsx`) onto `FormFeedback`, `PendingButton` and `form-field`. Keep each call site's server action, props and reset behavior. Error: `role="alert"` under the form, linked to the field when the server names one. Success: `successToast` for small actions; the on-screen result for workflow actions (UX-D-04). Before the change, list each prop, callback, state, validation, accessibility, server-facing behavior, loading and error behavior and the call sites (§4.4).
  - If R3-h is A: wrap each permanent action in `ConfirmDialog` (Endorse in `src/app/_components/workspace-controls.tsx`, Gate 2, Record verdict in `src/app/_components/defense-day.tsx`, Verify on C4 (Return uses the composer, not a dialog), "Scan matches" and Close the stage on C6). The server actions and their access checks do not change.
  - The `--scrim` token (R3-g) in `tokens.css` and its use in the R2 drawer and sheets.
  - The file-upload components get the "File uploaded." toast (R2 known limit), if they are small confirmations at that point.
  - Fix any e2e selector the change breaks. Add e2e: one permanent action opens the dialog, Escape cancels it, and nothing is recorded.
  - Validate (§4.5): lint, typecheck, the full unit suite alone, build, e2e on the production build, `LAB_LIVE=1` audit shots in light and dark (`LAB_OUT=ui-shots/r3-live`), keyboard walk of the changed forms and dialogs, reduced motion.
  - `DESIGN.md` v0.6 (git mv v0.5 to `docs/stale/` first) for the R3 decisions; AGENTS.md §6 row; this plan's §3, §13 and the R3 checkboxes; the UX-P-03 record.

**Preview commit:** `3b830d7` (26 Nov 2026), "feat: R3 patterns approved at UX-P-03: …".

### 10.1 Brief for R3.10: integrate R3 (new session)

Read this before you start R3.10. It holds what the R3 preview session learned.

**State on 26 Nov 2026:** branch `ui/r3-patterns`, last commit `3b830d7` (the R3 patterns, the `/lab` pages and the UX-P-03 record), on top of `b72ff4a` and `ad2c760` (R2). Nothing is pushed. PR #81 (`feat/guided-ledger`) was still open: check it first (§1 step 2). R3 is approved. R3.10 has not started. The live pages still use the old forms; only the top bar imports `SheetPopup` from the new `side-sheet` pattern (no visual change).

**Branch:** stay on `ui/r3-patterns`, or make `ui/r3-integrate` from it. Commit only when the owner says so (AGENTS.md §2).

**Read first, in this order:**

1. `AGENTS.md` (§2, §5, §7, §8, §9).
2. `docs/ui-ux-audit/DESIGN_DECISIONS.md`: the UX-P-03 record (the decisions, both feedback passes, "What the approval covers", the `DESIGN.md` sections to change).
3. §10.0 above (the R3 rules and the environment facts). They still apply.
4. The R3 patterns: `src/components/patterns/{queue-table,kpi-strip,inbox,return-composer,dialog,side-sheet,form-field}/index.tsx`, `dialog/copy.ts`, `kpi-strip/late.ts`, and the demos in `src/app/lab/_mock/r3-demos.tsx` (they show how to wire each pattern).

**Decisions to apply (UX-P-03, owner, 26 Nov 2026):**

| ID | Choice | Effect at R3.10 |
| :---- | :---- | :---- |
| R3-a | A: late after 5 days | `LATE_POLICIES.A` is the value for R7d (C1, C4). No live use in R3.10. |
| R3-b, R3-c, R3-f | A, A, A | Already the pattern defaults (`phone="stack"`, `longText="tooltip"`, `actionLook="button"`). |
| R3-d | 480 px | Already the `SideSheet` default. The top-bar sheets stay 400 px (they are panels, not forms). |
| R3-e | A: focus starts on Cancel | Already the `ConfirmDialog` default. |
| R3-g | A: the `--scrim` token | Change the default `scrim` of `SheetPopup`, `SideSheet` and `ConfirmDialog` to `"token"`. Change the three other backdrops: `app-shell/nav-drawer.tsx:29`, `top-bar/index.tsx:238` (route palette), and the top-bar sheets (through `SheetPopup`). Then remove the `"foreground"` option and the `SheetScrim` type if nothing uses them, and update `side-sheet.test.ts`. |
| R3-h | A: wire `ConfirmDialog` now | See "Permanent actions" below. |
| R3-i | A: a blocked row action in a compact row shows a `lock` glyph and a tooltip | Already in `queue-table`. |
| Registry | `form-field` joins `DESIGN.md` §7.4 | `DESIGN.md` v0.6. |

**Task A: one form-feedback contract on the live forms (UX-011, UX-012, UX-013).** Before you change anything, write the §4.4 list for each component (props, callbacks, state, validation, accessibility, server-facing behavior, loading and error behavior, call sites) in the UX-P-03 block or a new "R3.10 as built" table.

| Old component | Today | Call sites |
| :---- | :---- | :---- |
| `ActionForm` in `src/app/_components/action-form.tsx` | `action(form) → Result` (`{ ok?: true; error?: string }`, `src/app/_lib/run.ts:9`). Props: `submitLabel`, `blockedReason`, `variant`, `className`, `resetOnSuccess` (default true), `successToast`. Success: reset, optional toast, `router.refresh()`. Error: `role="alert"` under the button. Pending: "Saving…" with `disabled`. Also exports `Field`, `inputClass`, `areaClass`. | `availability-page.tsx`, `defense-day.tsx`, `outside-setters.tsx`, `revision-panel.tsx`, `score-sheet.tsx`, `slot-publish-form.tsx` (all in `src/app/_components/`), `adviser/consultations/page.tsx`, `adviser/dashboard/page.tsx`, `student/schedule/page.tsx` |
| `ActionForm` in `src/app/coordinator/_lib/form-parts.tsx` | `useActionState(action, {})` with `(prev, form) → FormState` (`{ ok?: string; error?: string }`). Success and error both in one polite `role="status"` line. Pending: "Saving…" with `disabled`. Also exports `Field` (with `hint`) and `fieldClass`. | `coordinator/{committees,defense/[defenseId],documents,schedule,students,templates,users}/…-forms.tsx` |

- Keep both function signatures and both result shapes. Do not change a server action. Change the markup and the feedback only.
- Pending: `PendingButton` (keeps its width, `aria-busy`, stays focusable). A blocked submit stays a `BlockedAction`-style button with its reason (BR-18).
- Error: a `FormFeedback` slot under the form (`role="alert"`). If a server error names a field, show it under that field with `FormField` (`error`, `aria-invalid`, linked). Today no server action returns a field name: keep the form-level slot, and note the gap.
- Success: `successToast` for small actions only (UX-D-04). A coordinator `ok` text is a workflow result: show it in the `FormFeedback` slot as `done`.
- Fields: replace `Field` + `inputClass` / `areaClass` / `fieldClass` with `FormField` + `control.input` / `control.select` / `control.textarea`. Keep each old export as a re-export or a thin wrapper until R8, so call sites change only where the round needs it. LOGIN keeps its own markup until R7d (§11 "LOGIN").
- `FormFeedback` reserves space (UX-D-16). Pick `lines` for each form for its longest message at its narrowest width. Check that no page jumps when a message shows (before and after shots).

**Task B: permanent actions behind `ConfirmDialog` (R3-h A, UX-010).** The server actions and their access checks do not change. Only a dialog step is added. Use `confirmCopy` (`src/components/patterns/dialog/copy.ts`) for the words. Focus returns to the opener on Cancel and Escape (Base UI does it; the R3 walk checked it in `/lab`).

| Action | Where | Today | Copy kind |
| :---- | :---- | :---- | :---- |
| Endorse (Gate 1a) | `EndorseButton` in `src/app/_components/workspace-controls.tsx:55`, rendered by `pr-workspace.tsx:106` | One click runs `endorseGate1a` | `endorse1a` |
| Endorse this commit (Gate 1b) | same, `pr-workspace.tsx:111` | One click runs `endorseCommit` | `endorse1b` (with `unlocks`) |
| Gate 2 | same, `pr-workspace.tsx:110` | One click runs `approveFinalAction`; label "Approve the final manuscript (Gate 2)" | `gate2` (confirm label "Endorse (Gate 2)"; keep the opener label until the owner decides UX-X-05) |
| Record verdict | `ActionForm` in `src/app/_components/defense-day.tsx:125` | Form submit runs `recordVerdictAction` | `verdict` |
| Verify | `ReviewForm` in `src/app/coordinator/documents/review-form.tsx` (one form, two submit buttons `name="to"`) | Submit with `to=verified` runs `reviewDocumentAction` | `verify` (form code and Student name from the row in `documents/page.tsx:112`) |
| Scan matches | `VerifySheetForm` in `src/app/coordinator/defense/[defenseId]/defense-forms.tsx` | Submit with `result=matched` runs `verifySheetAction` | `scanMatches` |
| Close the stage | `CloseForm` in the same file, rendered at `defense/[defenseId]/page.tsx:112` | Submit runs `closeDefenseAction` | `closeStage` |

- Pattern for a form action: the opener button opens the dialog (type `button`); `onConfirm` builds the same `FormData` the form sends today (hidden inputs plus `to` or `result`) and calls the same action; map the result to `{ error }` (coordinator actions take `(prev, form)`: pass `{}` as `prev`). On success, keep today's behavior (`router.refresh()`, the status line).
- "Return" on C4 and "Mismatch" on C6 stay as they are in R3.10 (the composer comes with the C4 and C6 screens in R7d).
- Not in R3-h: clearance "Close" (`src/app/coordinator/clearance/forms.tsx`), "Issue the Minutes" and "Certify" on C6. They are permanent too: list them in the R3.10 notes for R7d, and do not wire them now.
- Blocked actions keep their reason and never open the dialog.

**Task C: the file-upload toast.** `SheetScanUploader` (C6) and the Student upload controls confirm a file with a status line today. Add "File uploaded." (`useToast`, tone `done`, glyph `received`) only where the upload is a small confirmation and no workflow result follows. List each upload control and the choice.

**Task D: e2e.** Add one test: a permanent action opens the dialog, Escape closes it, focus returns to the opener, and nothing is recorded (the page shows the same state after a reload). Find a page where an e2e role has the action open in the demo data (`tests/e2e/roles.ts`, `auth.setup.ts`). Do not run `pnpm db:seed-dev` (UX-X-06). If no open permanent action exists for any e2e role, test the dialog on the open action you can reach, and record the gap. Fix any selector that the new markup breaks (`portals.spec.ts`, `shell.spec.ts`).

**Task E: validate (§4.5) and document.**

- Lint, typecheck, the full unit suite alone, build, e2e on the production build (`E2E_PORT=3100`, delete `.next/server/route-cache` first).
- `LAB_LIVE=1` audit shots in light and dark into `LAB_OUT=ui-shots/r3-live` (the command is in §9.0). Compare the forms before and after.
- Keyboard walk of the changed forms and dialogs on the live pages: pending focus, error announce, dialog focus on Cancel, Escape, focus return.
- `DESIGN.md` v0.6: `git mv` v0.5 to `docs/stale/` first, then write v0.6 with the sections listed in the UX-P-03 record. Update the AGENTS.md §6 row if the version is named there.
- This plan: §3 (R3 integrated), §13 (one results row), the R3.10 checkbox, an "R3.10 as built" table under this section.
- Never write "pass" for a check you did not run.

**Facts from the R3 preview session (they add to §9.0 and §10.0):**

| Topic | Fact |
| :---- | :---- |
| Client functions | A server page cannot call a function from a `"use client"` module (it is a client reference). Plain helpers go in a `.ts` file next to the pattern: `dialog/copy.ts`, `kpi-strip/late.ts`. |
| Base UI focus | Base UI moves focus through guard elements. A test that reads `document.activeElement` right after a Tab must wait about 80 ms. |
| Collapsed rows | `queue-table` hides the rows of a collapsed group with `hidden`. A height check must skip hidden rows. |
| Compact tables | A compact table has a minimum width (fixed columns plus 120 px) and scrolls in its frame below that. Give the first column a width that fits the longest group label (C1: 220 px). Use `hideBelowLaptop` for minor columns. |
| Stopping `lab:shots` | Stopping the background task leaves `tests/lab/run.mjs`, Playwright workers and headless browsers alive. Find `run.mjs` with `wmic process where "name='node.exe'" get processid,commandline` and stop its tree with `taskkill //PID <pid> //F //T`. The dev server is not in that tree. |
| Shot time | `pnpm lab:shots r3` takes about 34 minutes (242 shots). Do not change files while it runs: the dev server reloads them, and the shots mix old and new pages. |
| Python heredocs | `\1` in a Python string becomes a control character (octal). Edit regex tests with the Edit tool. Check with `LC_ALL=C.UTF-8 grep -nP '[\x00-\x08]'`. |

**Commit (when told):** `feat: integrate R3: one form-feedback contract on all forms, confirm dialog on permanent actions, scrim backdrop (DESIGN.md v0.6, BR-18, BR-19, UX-010 to UX-013)`

### 10.2 R3.10 as built (26 Nov 2026)

**Branch:** `ui/r3-patterns`, on top of `020802c`, not committed. The server actions, their access checks and their result shapes did not change. No data function or data call was added.

**§4.4 lists, before the change.**

| Component | Props and callbacks | State | Validation | Accessibility | Server-facing behavior | Loading and error | Call sites | After R3.10 |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| `ActionForm` (`_components/action-form.tsx`) | `action(form) → Result`, `submitLabel`, `blockedReason`, `variant`, `className`, `resetOnSuccess` (true), `successToast` | `useTransition` pending, one message | Native `required`, then the server | Error `role="alert"` under the button; blocked submit is `ActionButton` with its reason | Calls the action with the form data; `router.refresh()` after success | "Saving…" with `disabled`; error text in `text-destructive` | 9 files (§10.1 Task A) | All props kept. `PendingButton` (size `sm`), a `FormFeedback` slot of 2 lines, the same toast and refresh. New optional `confirm` (dialog copy) and `feedbackLines`. |
| `Field`, `inputClass`, `areaClass` (same file) | `label`, one child | none | none | `<label>` wraps the control | none | none | 7 files | `Field` renders `FormField` (label `for` an id from `useId`). The classes are `control.input` and `control.textarea`. |
| `ActionForm` (`coordinator/_lib/form-parts.tsx`) | `action(prev, form) → FormState`, `submit`, `variant`, `className` | `useActionState` | Native `required`, then the server | One `role="status"` polite line for both result and error | Form `action={run}` | "Saving…" with `disabled`; error and result in one line beside the button | 5 files (§10.1 Task A) | All props kept. `PendingButton`, then a 2-line `FormFeedback` slot under it: `ok` shows as "done" (`role="status"`), `error` as `role="alert"`. New optional `feedbackLines`. |
| `Field`, `fieldClass` (same file) | `label`, `htmlFor`, `hint`, one child | none | none | Label `for` the id; hint not linked | none | none | 6 files | `Field` renders `FormField`: the hint is linked with `aria-describedby`; new optional `error`. `fieldClass` is `control.input`. |
| Local `Message` / `note` lines (committees, schedule, clearance, C4 review, C6) | `state` | none | none | `role="status"` polite, also for errors | none | Error in `text-destructive` | 5 files | One `ResultSlot` (a `FormFeedback` slot): error `role="alert"`, result `role="status"`, fixed height. |
| `EndorseButton` (`workspace-controls.tsx`) | `milestoneId`, `kind`, `blockedReason` | `useRun` | none | `ActionButton` with its reason | One click runs the gate action | "Saving…"; error line | `pr-workspace.tsx` (3) | The click opens `ConfirmDialog`; confirm runs the same action; the error stays in the dialog; refresh after success. |

**What changed.**

| Area | Change | IDs |
| :---- | :---- | :---- |
| Backdrop (R3-g A) | `SCRIM = "bg-(--scrim)"` is the one backdrop: `SheetPopup`, `SideSheet`, `ConfirmDialog`, the nav drawer, the route palette and the top-bar sheets. The `scrim` prop, the `"foreground"` option and the `SheetScrim` type are removed, also from `/lab`. | R3-g, UX-P-03 |
| `PendingButton` | New optional `size` (`"sm"` for the old row forms until R7) and `className`; variant `"link"` for the coordinator forms. | UX-011 |
| Shared forms | `ActionForm` (both), `Field` (both), the old class names and `ResultSlot` as in the table above. Three width overrides use `cn` so the width wins over `w-full` (committee record select, copies count, score inputs). The Minutes textarea uses `control.textarea`. | UX-011 to UX-013, UX-D-16 |
| Permanent actions (R3-h A) | `ConfirmDialog` on Endorse (Gate 1a), Endorse this commit (Gate 1b), Gate 2 (A2, P2), Record verdict (A5, P4, through `ActionForm confirm`), Verify (C4), "Scan matches" and Close the stage (C6). The coordinator ones use one `ConfirmButton` in `form-parts.tsx`: it sends the form data with the same field (`to=verified`, `result=matched`) to the same action. | UX-010, BR-18, BR-19 |
| Dialog copy (correction) | Gate 1b: the last endorser sees "Yours is the last endorsement, so this locks the manuscript until the defense closes." and "Endorse and lock manuscript" (the owner kept this label, 26 Nov 2026). The other endorsers see "This records your endorsement, and the manuscript locks after the last endorsement." and "Endorse (Gate 1b)". New read-only data function `gate1bLocksOnEndorse` (access check through `loadAllowed`, test in `milestones.test.ts`); the PR workspace calls it once when Gate 1b is open for the user. Record verdict: "… and you can change it only until the defense is held." (was "you cannot change it"). The approved copy stated wrong facts: `endorseGate1b` locks only on the last endorsement (BR-07), and `recordVerdict` allows a new verdict until the defense is held (FR-DEF-07). **For the owner to confirm.** | UX-P-03, BR-07, FR-DEF-07 |
| Student name in dialogs | `confirmCopy` takes an optional `student` for Endorse, Gate 2 and Record verdict: the PR workspace and Defense Day data have no Student name, so the title names the record only ("Endorse this commit for defense (Gate 1b)?"). C4 and C6 pass the name and the form. | UX-010 |
| Upload toast (Task C) | `ScanUploader`, advising-form copy: "File uploaded." toast (tone `done`, glyph `received`), no status line. Kept as status lines: a required scan (it starts the Coordinator's check), `SheetScanUploader` (C6: the row then shows "Waiting for the check"), `CommitUploader` (a new commit is a workflow result). | UX-D-04 |
| Tests | New `tests/unit/components/form-contract.test.ts` (18 tests). `dialog.test.ts`: new copy and the record-only titles. `side-sheet.test.ts`: the scrim is the only backdrop of every overlay. New e2e test in `shell.spec.ts`: a blocked C4 Verify names its reason and opens no dialog; an open Verify opens the dialog, Cancel has focus, Escape closes it, focus returns, and a reload shows the same page. | UX-010, UX-011 |

**Left as they are (for R5, R7d and R8).**

- Old exports kept until R8: `Field`, `inputClass`, `areaClass` (`action-form.tsx`), `Field`, `fieldClass` (`form-parts.tsx`), `ActionButton` (`components/action-button.tsx`). No pattern has the same props as an old component, so no re-export was added.
- Not wired in R3.10 (permanent too, for R7d): clearance "Close" (`coordinator/clearance/forms.tsx`), "Issue the Minutes" and "Record the Certification" on C6. Also "Return" on C4 and "Mismatch" on C6 (the composer comes with C4 and C6 in R7d).
- The `workspace-controls.tsx` forms (Ready, Return to the Student, New thread, Reply, Resolve) keep their `useRun` line until R5 (manuscript workspace). LOGIN keeps its own markup until R7d.
- The upload progress lines (`SheetScanUploader`, `ScanUploader`, `CommitUploader`) keep one `role="status"` line that also shows errors. R5 and R7d move them to the contract.
- No server action returns a field name today, so no live form shows a field error yet. The form-level slot holds every error. A field error needs a server change (R7 or later).
- C4: Verify is now a `type="button"` opener. Enter in the reason box submits the first submit button, which is now Return (before: Verify). Return still needs a reason.
- The `FormFeedback` slot adds 40 px under each form (UX-D-16). This is the approved contract; the R7 screens can set `lines` per form.

**Gaps.**

- The live audit shots were stopped by the owner after 80 of about 350 (26 Nov 2026). Many of the 80 pages show errors (missing routes, and dev server error screens: files changed during the run). The owner deferred the full audit to R7d (§4.5.1). For R7d, with the dev server on port 3000 and no file changes during the run: `LAB_LIVE=1 LAB_PORT=3000 LAB_CORS_RELAY=1 LAB_MILESTONE_ID=3371ed7d-8833-49ac-bf2a-57dfd691d5c1 LAB_DEFENSE_ID=fb4a0ce9-4de2-4966-ba5a-a92608fd6fd0 LAB_OUT=ui-shots/r3-live pnpm lab:shots audit`. Then compare the forms with `ui-shots/r2-live/` and update the §13 row.

- No e2e role has an open permanent action in the dev data (every C4 Verify is blocked, C6 has no defense, the PR workspace shows no Endorse). The e2e test ran the blocked path only; the dialog path is in the test and runs when the data has an open Verify. The `/lab` walk of R3.9 covers the dialog focus, Escape and focus return. Do not re-seed (UX-X-06).
- The keyboard walk of a live dialog did not run, for the same reason.

### R4: Student path (old Task 7)

#### R4.0 Brief for R4 (new session)

Read this before you start R4. It holds what the R1 to R3 sessions learned.

**State on 26 Nov 2026:** branch `ui/r3-patterns`, R3.10 committed as `1717690`, then the screenshot schedule (§4.5.1). Nothing is pushed. R1 (UX-P-01), R2 (UX-P-02) and R3 (UX-P-03) are approved, integrated and committed. `DESIGN.md` is v0.6. PR #81 (`feat/guided-ledger`) was still open: check it first (§1 step 2).

**Branch:** make `ui/r4-student` from `ui/r3-patterns`. Commit only when the owner says so (AGENTS.md §2).

**Read first, in this order:**

1. `AGENTS.md` (§2, §5, §7, §8, §9).
2. `docs/ui-ux-audit/DESIGN_DECISIONS.md`: UX-D-01 to UX-D-16, the UX-P-03 record (with the R3.10 lines).
3. `DESIGN.md` v0.6: §2 (Guided Ledger, "Teach at the edges"), §2.1, §5.3 (Docket), §5.4, §6.2 (glyphs), §7.4 (rows `task-list`, `step-by-step`, `docket`, `stepper`), §8.2 (stepper), §8.11 (empty and first-day states), §8.12 (forms and "Download form"), F1 (the Novie exception).
4. `design/screens/PROCESS.md`, `S1.md`, `S3.md`, `S6.md`, `C7.md` (the users of `task-list`), `spec/SITEMAP.md` (the `/student/process` row and §9 locked reasons).
5. `docs/ui-ux-audit/UI_UX_AUDIT.md`: the findings for S1, S3 and S6.
6. §10.0, §10.1 and §10.2 above (the environment facts and the R3 parts). They still apply.

**What R1 to R3 built that R4 uses (do not rebuild):**

| Part | Where | Use in R4 |
| :---- | :---- | :---- |
| Tokens, glyphs, status stamp and labels | `src/styles/tokens.css`, `patterns/glyphs`, `patterns/status` | Task-list stamps, step glyphs (`done`) |
| `BlockedAction` | `patterns/blocked-action` | A blocked task-list action with its reason (BR-18) |
| `stepper`, `docket` | `patterns/stepper`, `patterns/docket` | S1 (already live); keep their look |
| `FormFeedback`, `PendingButton`, `FormField`, `ActionForm` (both, now on the contract) | `patterns/form-feedback`, `patterns/form-field`, `_components/action-form.tsx` | Any form on S1, S3, S6 |
| `ConfirmDialog`, `SideSheet`, `queue-table` | `patterns/dialog`, `patterns/side-sheet`, `patterns/queue-table` | Only if a task needs them |
| `LoadingBlocks` shapes and presets | `patterns/loading` | The task-list and PROCESS loading shapes (UX-D-15 suggestion) |
| Sidebar `navFor` | `patterns/sidebar/nav.ts` | Add "Thesis process" as the second Student item when the route exists (now left out, see the comment at the top) |
| Lab and shots | `src/app/lab/`, `_mock/pages.ts`, `LAB_ROUNDS` in `tests/lab/shots.spec.ts` | `/lab/patterns/task-list`, `/lab/patterns/step-by-step`, `/lab/screens/PROCESS` |

**Data facts (no new data function expected):**

| Need | Existing source | Gap |
| :---- | :---- | :---- |
| Degree level (2 or 3 Panel Members) | `studentTracker(ctx).degreeLevel` (`src/server/data/tracker.ts`) | None |
| Current step, done steps | `studentTracker(ctx)` (`current`, milestones) | None. Clearance is the fourth step. |
| Task-list items of S3 (required scans, advising forms) | the S3 page data today (`deliverables`, advising copies) | None |
| "Download form" files | the blank forms are `.doc` files in `docs/reference/tdw-forms/`, not served by the app | Decision R4-b |

**Decision points for the owner at gate UX-P-04 (show 2 or 3 options each, with a recommendation):**

| ID | Decision | Options to show |
| :---- | :---- | :---- |
| R4-a | Collapsed group in `task-list` ("Advising forms · optional") | A: native `<details>` (no script, simple). B: a disclosure button with `aria-expanded`, the same as the `queue-table` groups. Recommend B, for one look with R3. |
| R4-b | How "Download form" serves the blank TDW forms until Phase 4 | A: copy the `.doc` files to `public/forms/` (static, public). B: a Student-only route that streams the file after the role check. C: show the form number and name with no download yet. Recommend A: the blank forms are public university forms with no student data. |
| R4-c | Novie (mascot) in R4 (F1 exception, UX-D-11 item 7) | A: on the PROCESS first view and the S3 empty state only. B: no Novie until R7. Recommend B if the master artwork is still missing (UX-X-19). |
| R4-d | Step-by-step on a phone | A: the same accordion, full width. B: the current step only, with a "Show all steps" link. Recommend A. |

**Screenshots (§4.5.1):** `pnpm lab:shots r4` for the preview. After R4.6, live shots of PROCESS and S3 only, on the production build (port 3100). No full live audit until R7d.

**Rules that bind every R4 pattern:** the R3 rules (§10.0) still apply: UX-D-16 fixed slots, UX-D-04 toasts, G1 and G8 one maroon button for each region, BR-17 and BR-18, both themes, WCAG 2.2 AA, tokens only, mock data only in `/lab`. Also: PROCESS has no action except form downloads; Stage 0 is not a step; show the Student's degree level only (G2).

**R4 tasks.** Tests first for each pattern (the table below lists the tests that must fail first). Each pattern: `src/components/patterns/<name>/index.tsx`, first line `// Source: <reference>`, a typed props contract, a `/lab/patterns/<name>` page with every state in light and dark, a row in `_mock/pages.ts` and in `LAB_ROUNDS.r4`.

- [x] **R4.1 `task-list`** (interface and tests in the table below). Stamp, label, reason, actions; a collapsed group per R4-a; at most one stamp for each item.
- [x] **R4.2 `step-by-step`.** "You are here" on the current step, expanded; the other steps collapsed; `done` glyph on done steps; each step lists the gates, who acts, the defense, then its forms (mono form number, name, "Download form").
- [x] **R4.3 PROCESS preview** at `/lab/screens/PROCESS` with mock data for a Master's and a Doctoral Student (2 and 3 Panel Members). 4 steps, no Stage 0.
- [x] **R4.4 loading shapes** for the task list and PROCESS, if needed (UX-D-15).
- [x] **R4.5 preview (26 Nov 2026: shots stopped by the owner, see §13; text checks and a DOM keyboard walk instead).** `pnpm lab:shots r4` (all viewports, light and dark, the reduced pass; read `manifest.jsonl`). Keyboard walk of the disclosure buttons and the step accordion. Then the gate message (§4.2) with R4-a to R4-d. Stop.
- [x] **R4.6 integrate (after "R4 approved" only). Built 26 Nov 2026, not committed: §10.3.** The live route `/student/process` (Student only, the same role check as the other Student pages, FR-ACC-02). The sidebar item "Thesis process" (second Student item, `navFor` test first). S3 (and S1, S6 where the registry names them) move onto `task-list`; keep each call site's data and actions (§4.4 list first). e2e: the route opens for the Student and is refused for the other 3 roles. Validate (§4.5; live shots of PROCESS and S3 only, §4.5.1). `DESIGN.md` v0.7 (`git mv` v0.6 to `docs/stale/` first). This plan's §3, §13 and the R4 checkboxes; the UX-P-04 record.

**Facts from the R3 sessions (they add to §9.0 and §10.0):**

| Topic | Fact |
| :---- | :---- |
| Build type-checks tests | `pnpm build` type-checks `tests/` too. Run `pnpm typecheck` and `pnpm lint` after the last test edit, not only before. |
| `createElement` children | Passing `children` in the props object breaks the lint rule `react/no-children-prop`. Pass it as the third argument, or call a component with no hooks as a function. |
| e2e on streamed pages | `locator.all()` does not wait. Wait for the first item (`await expect(list.first()).toBeVisible()`) before you read a streamed list. |
| Sign-in on the dev server | `auth.setup.ts` can time out (5 s) on the dev server. Run e2e on the production build (`E2E_PORT=3100`). |
| Demo data | No e2e role has an open permanent action (UX-X-06: no re-seed). A test of an action that needs open data must also pass on the blocked path, and record the gap. |
| Dialog copy | Check each text against the data layer, not only the spec: R3.10 found two approved texts that stated wrong facts (Gate 1b lock, verdict change). |


| Pattern | Interface | Tests |
| :---- | :---- | :---- |
| `task-list` | `TaskList(props: { groups: { label; collapsed?; items: { stamp?; label; reason?; actions? }[] }[] })` | A collapsed group ("Advising forms · optional") is a `<details>` or a disclosure button with `aria-expanded`. Each item has at most one stamp. |
| `step-by-step` | `StepByStep(props: { steps: { title; current; done; body }[] })` | The current step shows "You are here" and is expanded. The other steps are collapsed. Done steps have the `done` glyph. |

- [x] Route `/student/process` (`spec/SITEMAP.md`, PROCESS spec): Student only (FR-ACC-02), with the same role check as the other Student pages. A Master's Student sees "2 Panel Members", a Doctoral Student "3". 4 steps, no Stage 0. Forms link to the blank forms in `docs/reference/tdw-forms` until Phase 4.
- [x] e2e: the route opens for the Student and is refused for the other 3 roles.
- [x] The route is new code, but it is in the sitemap. Its preview is `/lab/screens/PROCESS` with mock data. Build the live page only after the gate.


### 10.3 R4.6 as built (26 Nov 2026)

**Branch:** `ui/r4-student`, on top of `8a24508` (the approved preview), committed as `f4f9ded`. No server action, data function or access check changed. The live pages make the same data calls as before; PROCESS makes one existing call (`studentTracker`).

**§4.4 lists, before the change.**

| Component | Props and data | Actions | Blocked | Accessibility | Loading and error | After R4.6 |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| S3 list (`student/documents/page.tsx`) | `readableMilestones`, `deliverables`, `advisingCopies` | `ScanUploader` (required scan, advising copy) | `ActionButton` with the locked reason or "The Adviser/Coordinator uploads this form." | `<ul>` rows; advising forms in a `<details>` | `loading.tsx` (page preset); `EmptyState` | `task-list`: the same calls, uploaders and reasons. The advising forms are a collapsed group (R4-a B) with names. New: "Download form" on each TDW row (UX-032). The stamp uses `formLabel` (UX-016 on S3). The signer text shows as "On paper: …" (UX-020). |
| S1 Readiness (`student/dashboard/page.tsx`) | `studentTracker().checklist` | none | none | `<ul>`, Lucide icons | `EmptyState` | `task-list` with a status stamp ("Done", "Not done"); the same data and empty state |
| S6 checklist (`student/clearance/page.tsx`) | `clearanceView().rows` through `ClearanceList` | none | none | `<ul>`, Lucide icons | `EmptyState` | `task-list` with a status stamp ("Done", "Open") and the source as a note. C7 keeps `ClearanceList` until R7d. |
| Student sidebar (`navFor`) | `NavFacts` | — | — | — | — | "Thesis process" second, always open (test first) |

**What changed.**

| Area | Change | IDs |
| :---- | :---- | :---- |
| Route | `/student/process`: `page.tsx` (role check before the data call, the same as S1), `loading.tsx` (the `process` preset), `view.tsx` and `steps.ts` from the preview. A Student with no thesis record sees an empty state. | FR-ACC-02, FR-TRK-01 |
| Forms (R4-b A) | `public/forms/TDW-01.doc` to `TDW-13.doc`, byte copies of `docs/reference/tdw-forms` (already tracked in this public repository). `blankFormHref` in `src/lib/forms.ts`, with a test. | FR-DOC-01, UX-032 |
| Fix found in the live check | A link with `buttonVariants({ variant: "outline" })` and no `cn()` keeps the base `border-transparent`, so the outline border did not show on S3. S3 and the `/lab` demos now use `cn()`. PROCESS already did. | — |
| Tests | `sidebar.test.ts` (Thesis process second, always open), `tests/unit/lib/forms.test.ts`, e2e in `portals.spec.ts` (PROCESS opens for the Student with the sidebar item current; Access Denied for the Adviser, the Panel Member and the Coordinator). | FR-ACC-02 |

**Left as they are (for R7a and R7d).**

- S3 has no "Returned" reason under a row: `Deliverable.records` has no return reason. A data change (R7a).
- S3 has no "Completed milestones" group and no History tab: both need data calls that the page does not make today (R7a).
- The S3 upload buttons keep the full form name ("Upload Panel on Oral Defense …"), so their widths vary (UX audit, R7a).
- S1 keeps its old Docket; "See the whole process" comes with the S1 screen in R7a. The sidebar item is the entry point now.
- C7 keeps `ClearanceList` (R7d).
- The blank `.doc` files carry the author names of university staff in their file metadata. The files were already public in `docs/reference/tdw-forms`.
- Open facts (1) to (3) of UX-P-04: unchanged until the owner answers.

### R5: manuscript workspace (old Task 8)

#### R5.0 Brief for R5 (new session)

Read this before you start R5. It holds what the R1 to R4 sessions learned.

**State on 26 Nov 2026:** branch `ui/r4-student`. R4 preview committed as `8a24508`, R4.6 (integrate) as `f4f9ded`. Nothing is pushed. R1 to R4 (UX-P-01 to UX-P-04) are approved, integrated and committed. `DESIGN.md` is v0.7. PR #81 (`feat/guided-ledger`) was still open: check it first (§1 step 2).

**Branch:** make `ui/r5-workspace` from `ui/r4-student`. Commit only when the owner says so (AGENTS.md §2).

**Read first, in this order:**

1. `AGENTS.md` (§2, §5, §7 with BR-05, BR-06, BR-07, BR-19, §8, §9).
2. `docs/ui-ux-audit/DESIGN_DECISIONS.md`: UX-D-01 to UX-D-16, the UX-P-03 record (R3.10 lines: the Gate 1b dialog and the missing Student name) and the UX-P-04 record (with the 3 open facts).
3. `DESIGN.md` v0.7: §2 (G1, G4, G5, G10), §5.2 (identity line), §5.3 (S2, A2 and P2 forms of the Docket: merge box and gate box), §8.6 (locked banner), §8.9 (dialogs, Return composer), §10, §7.4 rows `workspace`, `pdf-viewer`, `commit-selector`, `thread-feed`, `merge-box`, `gate-box`.
4. `design/screens/S2.md`, `A2.md`, `P2.md` (the three users of the workspace). `spec/SITEMAP.md` §9 (the blocked messages for Upload, Mark Ready, Gate 1a, Gate 1b, Gate 2 and Defense Day threads).
5. `docs/ui-ux-audit/UI_UX_AUDIT.md`: UX-008, UX-009 (Critical, the PDF crash; Round H fixed the crash, R5 finishes it), UX-010, UX-030, UX-040.
6. §10.0 to §10.3 and the R4.0 brief above. Their environment facts still apply.

**What R1 to R4 built that R5 uses (do not rebuild):**

| Part | Where | Use in R5 |
| :---- | :---- | :---- |
| Tokens, glyphs, status pill and stamp | `tokens.css`, `patterns/glyphs`, `patterns/status` | The Ready pill, gate glyphs, the `commit` glyph |
| `identity-line` | `patterns/identity-line` | The workspace header (UX-030) |
| `BlockedAction` | `patterns/blocked-action` | Mark Ready, Upload, the gate button, New thread, each with its SITEMAP §9 reason (BR-18) |
| `ConfirmDialog`, `confirmCopy` | `patterns/dialog` | Endorse (Gate 1a, Gate 1b), Gate 2. Already live through `EndorseButton` (R3.10). Keep the copy and `gate1bLocksOnEndorse`. |
| `ReturnComposer` | `patterns/return-composer` | Return in the gate box (R5-c) |
| `SideSheet` | `patterns/side-sheet` | Only if R5-a picks B |
| `FormFeedback`, `PendingButton`, `FormField` | `patterns/form-feedback`, `patterns/form-field` | The thread, reply, Ready and Return forms |
| `task-list` collapsible group look | `patterns/task-list`, `patterns/queue-table` | The same disclosure button look, if a feed group collapses |
| `LoadingBlocks` | `patterns/loading` | A new `workspace` shape (R5.7) |
| Lab | `src/app/lab/`, `_mock/pages.ts`, `LAB_ROUNDS` | `/lab/patterns/<name>` for each pattern, `/lab/patterns/workspace?role=student\|adviser\|panel` |

**Today's workspace (the §4.4 list starts here):**

| File | Holds | Users |
| :---- | :---- | :---- |
| `src/app/_components/pr-workspace.tsx` (196 lines) | `PrWorkspace({ portal, prId, commit, page })`: the role check, `workspaceFor`, the gate blocks (`checkTransition`, `gate1bBlock`, `gate2Block`, `gate1bLocksOnEndorse`), `threadPostBlock`, `listAttempts`, then the markup | `student/pr/[prId]`, `adviser/pr/[prId]`, `panel/pr/[prId]` |
| `src/app/_components/workspace-controls.tsx` (205 lines) | `ReadyButton`, `EndorseButton` (on `ConfirmDialog` since R3.10), `ReturnForm`, `NewThreadForm` (with the page number), `ReplyForm`, `ResolveButton`. All except `EndorseButton` still use the old `useRun` line (left for R5 in §10.2). | `pr-workspace.tsx` |
| `src/components/pdf-viewer.tsx`, `src/app/_components/pdf-pane.tsx` | The react-pdf viewer, the Round H error state | `pr-workspace.tsx`, SV, C4 |
| `src/app/_components/commit-uploader.tsx` | The upload of a new commit (write-once key, a status line) | S2 |
| `src/app/_components/revision-panel.tsx` | The revision items (FR-REV-13) | A2, P2 |

**Data facts (no new data function expected):**

| Need | Existing source | Gap |
| :---- | :---- | :---- |
| Commits, the Ready mark, the lock | `workspaceFor(ctx, prId)` (through `submissionFor`) | None |
| Threads with the page number, Outdated, replies with the author role, "addressed by" | `workspaceFor().threads` (`ThreadView`, D-26 page from 1 to 9999) | None |
| Can this user resolve a thread (BR-05) | `thread.authorId === actor.id` | None (computed in the page) |
| Gate checks for the gate box | `checkTransition`, `gate1bBlock`, `gate2Block` (each gives one reason or none) | The gate box shows one row for each check. Today each function gives only the first reason. List the rows that the reasons can name; a full list of checks is a data change for later. |
| Thesis title and Student name in the identity line (UX-030) | `workspaceFor` has the milestone, not the thesis title or the Student name | **Gap.** A2 and P2 cannot name the Student before a gate action (also the R3.10 dialog gap). A read-only addition to `workspaceFor` (same access check) needs the owner's approval at UX-P-05. Do not add it in the preview. |

**Decision points for the owner at gate UX-P-05 (show 2 or 3 options each, with a recommendation):**

| ID | Decision | Options to show |
| :---- | :---- | :---- |
| R5-a | The thread feed below 1024 px | A: a tab "Threads" beside "Manuscript" (the plan's interface). B: a "Threads" button that opens a `side-sheet`. Recommend A: no overlay over the PDF, and the tab keeps the count. |
| R5-b | The upload on S2 | A: a sticky bottom bar (S2 spec). B: the upload inside the merge box. Recommend A: the S2 spec, and the merge box keeps one action. |
| R5-c | Return in the gate box (A2, Gate 1a) | A: `ReturnComposer` inline under the gate box (the same as C4). B: a dialog with a reason field. Recommend A: one Return look in the app. |
| R5-d | "p. 14" on a thread | A: the viewer moves to the page in place, and focus moves to the viewer. B: a link to `?page=14` (the page already reads `page`), so Back returns. Recommend B: Back works and the link can be shared. |
| R5-e | Integrate scope at R5.10 | A: re-exports, `pdf-viewer` moved, the `workspace-controls` forms on the form-feedback contract; the S2, A2 and P2 markup waits for R7. B: also move `PrWorkspace` onto the patterns now (one file serves 3 routes). Recommend A: "R3 to R6 build only patterns" (§10). |

**Screenshots (§4.5.1 and the owner's rule of 26 Nov 2026):** no `lab:shots` batch by default. Check each `/lab` page with a text check (HTTP 200, the expected content, no error text) and look at one shot yourself. Run a batch only when the owner asks and the pages are confirmed. Edit files with the Edit tool: an in-place Python write was not reloaded by the dev server in R4.

**Rules that bind every R5 pattern:** the R3 and R4 rules still apply (UX-D-16 fixed slots, UX-D-04 toasts, G1 and G8, BR-17, BR-18, both themes, WCAG 2.2 AA, tokens only, mock data only in `/lab`). Also: the student replies and never resolves (BR-05); no edit or delete control on a commit or a scan (BR-19); the lock banner after Gate 1b (BR-07); the PDF page stays white in dark (UX-D-01); no pin or highlight on the PDF (ADR-009, D-26); Return is never a solid red fill and never disabled in the gate box (F3).

**R5 tasks.** Tests first for each pattern (the table under this brief). Each pattern: `src/components/patterns/<name>/index.tsx`, first line `// Source: <reference>`, a typed props contract, a `/lab/patterns/<name>` page with every state in light and dark, a row in `_mock/pages.ts` and in `LAB_ROUNDS.r5`.

- [x] **R5.1 `merge-box`.** One sentence, at most one action, the locked reason in place of the action (S2 states: first day, Ready, locked).
- [x] **R5.2 `gate-box`.** One row for each check with a pass or fail glyph and the reason; the gate button `aria-disabled` with the failing reason; Return per R5-c. The gate button opens the existing `ConfirmDialog` copy.
- [x] **R5.3 `commit-selector`.** `v3` in mono, the short hash, the date (PHT), the uploader, the Ready pill. A list of links that sets `?commit=` (the page reads it today). No edit or delete.
- [x] **R5.4 `thread-feed`.** Tabs Open (first), All, Resolved with counts; "p. 14" per R5-d; Outdated tag (BR-06); "Addressed by v4" (FR-REV-08); Reply for all, Resolve only for the author (BR-05); the amber edge on the viewer's own open threads; a 65-character measure (UX-D-03). New thread and Reply on the form-feedback contract.
- [x] **R5.5 `pdf-viewer`.** Move `src/components/pdf-viewer.tsx` into the pattern folder with a re-export at the old path; the same props. Page Up and Page Down; the lock banner; the Round H error state (UX-009) and no "Page 1 of 0" (UX-040); white page in dark. In `/lab`, a mock file or the error state only (no storage call).
- [x] **R5.6 `workspace`.** Header (identity line), box (merge box or gate box), commit selector, viewer and feed: split at laptop (feed 400 px), R5-a below 1024 px; the S2 upload bar per R5-b.
- [x] **R5.7 loading shape** `workspace` (header, box, viewer block, feed lines), if needed (UX-D-15).
- [x] **R5.8 preview (26 Nov 2026: text checks, 1 shot of each page, keyboard walk 21 of 21, no batch; feedback pass 1 revised; §10.4).** `/lab/patterns/workspace?role=student|adviser|panel` with the first-day, working, Ready and locked states. Text checks, one shot of each page that you look at, a keyboard walk (tabs, thread forms, "p. 14", Page Up and Page Down, the gate dialog: focus on Cancel, Escape, focus return). Then the gate message (§4.2) with R5-a to R5-e and the identity-line data gap. Stop.
- [x] **R5.9 integrate (after "R5 approved" only). Built 26 Nov 2026, not committed: §10.5. Also: `DESIGN.md` v0.8 §8.9 and §8.3 take the one Gate 1b label "Endorse and lock manuscript" (UX-P-05, owner option A); already live in `confirmCopy` and the A2/P2 opener.** Also: `pdf-pane.tsx` passes `nextStep` (by role) and `retried` (after the first "Try again") to the viewer (UX-P-05: yes). P2 keeps no Return (UX-P-05: A, issue #84). Per R5-e. List the §4.4 items of each changed component first. The `workspace-controls` forms move onto `FormFeedback` and `PendingButton` (keep each server action, its result shape and `router.refresh()`). Validate (§4.5): lint, typecheck, the full unit suite alone, build, e2e on the production build. Live check of S2, A2 and P2 on the production build (text checks and one shot each). `DESIGN.md` v0.8 (`git mv` v0.7 to `docs/stale/` first). This plan's §3, §13 and the R5 checkboxes; the UX-P-05 record.

**Facts from the R4 session (they add to §9.0, §10.0 and R4.0):**

| Topic | Fact |
| :---- | :---- |
| Stale module | The dev server kept an old `loading/index.tsx` after an in-place Python write: HTTP 200, but an error overlay in the picture. An edit with the Edit tool reloaded it. Check the content, not only the status. |
| Error text in HTML | Every page has "This page could not be found." inside the Next.js page data (the built-in not-found fallback). A text check must not count it as an error. |
| `buttonVariants` on a link | `buttonVariants({ variant: "outline" })` without `cn()` keeps the base `border-transparent`, and the border does not show. Wrap it in `cn()`. |
| `useId` in tests | React 19 ids look like `_R_a6f5…_`. Tests that build a regex from `aria-controls` work, but do not hard-code an id. |
| Server view, client pattern | A server `view.tsx` can pass functions to its own server helpers (`formHref`), but only elements and plain data into a client pattern. |
| Student session file | `tests/e2e/.auth/student.json` (made by `auth.setup.ts`) lets a small Playwright script open live Student pages on port 3100. |



| Pattern | Interface | Tests |
| :---- | :---- | :---- |
| `gate-box` | `GateBox(props: { checks: { label; ok; reason? }[]; gateLabel; onGate; onReturn })` | One failing check gives `aria-disabled` and that check's reason. Return is never disabled and never a solid red fill. |
| `merge-box` | `MergeBox(props: { sentence; action: ReactNode \| null; lockedReason? })` | One sentence, at most one action. The locked reason shows when `action` is null. |
| `thread-feed` | `ThreadFeed(props: { threads: ThreadView[]; viewerRole; ownUserId; onJumpToPage(p); canResolve(t) })` | Tabs Open (first), All, Resolved. `page: 14` gives a "p. 14" button. `page: null` gives none. A Student sees "Reply" and no "Resolve" (BR-05). Own open threads have the amber edge. Reading width follows Notion: about 65 characters for the body text (UX-D-03). |
| `commit-selector` | `CommitSelector(props: { commits; selected; onSelect })` | `v3` in mono, the short hash, the date, the uploader, the Ready pill |
| `pdf-viewer` | Move `src/components/pdf-viewer.tsx`. Same props. | Page Up and Page Down move one page. The locked banner shows when the manuscript is locked (§8.6). The page stays white in dark. |
| `workspace` | `Workspace(props: { header; viewer; feed; box })` | Split view at laptop. Below 1024 px the thread feed is a tab. |

No pins or highlights on the PDF (ADR-009).

### 10.4 R5 preview as built (26 Nov 2026)

**Branch:** `ui/r5-workspace`, made from `ui/r4-student` (`86738b9`), not committed. PR #81 is still open; the owner named `ui/r4-student` as the base. No live page, server action, data function or access check changed. The live workspace still uses `pr-workspace.tsx` and `workspace-controls.tsx`.

| Part | Where | Note |
| :---- | :---- | :---- |
| `merge-box` | `patterns/merge-box` | One sentence, one action or its reason (it throws on neither or both). No upload in the box (UX-P-05). |
| `gate-box` | `patterns/gate-box` | `gateBlock(checks)` gives the first failing reason. Gate button opens `ConfirmDialog` with the existing `confirmCopy`. Return inline (R5-c A), never disabled, at the right end of the row. Waiting state: no rows, the button reason says it once. |
| `commit-selector` | `patterns/commit-selector` | Newest first, 3 shown, older ones behind a disclosure button (opens when the selected commit is in it). `hrefFor` is optional (default `?commit=n`). |
| `thread-feed` | `patterns/thread-feed` | Plain `FeedThread` props, not `ThreadView`: the page maps `ThreadView` at R5.9 and sets `own` and `canResolve` (functions cannot cross into a client pattern). Reply is a disclosure button (focus moves into the form; Escape and Cancel return focus). The Student never sees Resolve, whatever `canResolve` says. Page hint "From 1 to 9999.". |
| `pdf-viewer` | `patterns/pdf-viewer`, re-export at `src/components/pdf-viewer.tsx` | Same props plus an optional `locked`. Page Up, Page Down, Home, End on the focused page region. The page fits the column (up to 800 px). Page controls hide until the page count is known and under a load error (UX-040). |
| `workspace` | `patterns/workspace` | Slots. Split at 1024 px (feed 400 px). Threads tab below 1024 px (R5-a A). The S2 upload is a plain region at the foot of the Manuscript column (R5-b A adapted, owner: no sticky part). |
| Loading | `patterns/loading` | Shape and page preset `workspace`. |
| Lab | `/lab/patterns/{merge-box,gate-box,commit-selector,thread-feed,pdf-viewer,workspace}`, `_mock/r5-data.ts`, `_mock/r5-demos.tsx`, `LAB_ROUNDS.r5` | The fake PDF is built in the browser (a blob link): no file in the repository, no storage call. |
| Helper | `src/lib/tabs.ts` | `nextTab` for the two tab lists |

**Found in the checks and fixed:** a server page called `confirmCopy` through the client `dialog` module (import `dialog/copy` instead); a `sed` edit of `loading/index.tsx` was not reloaded by the dev server (the R4 fact again: re-saved with the Edit tool); "older commits" was split into text nodes; the gate waiting sentence showed twice; Return floated mid-row; every open thread showed an open reply box; the Page hint was cut off; react-pdf's "Loading PDF…" doubled the count line.

**Feedback pass 1 (26 Nov 2026):** the owner accepted every recommendation except R5-b; the upload is no longer sticky, and the options not chosen are removed (`DESIGN_DECISIONS.md` UX-P-05).

**Known limits for the gate:** the workspace tab panels keep `role="tabpanel"` at laptop width, where the tab list is hidden; P2 has no Return today (the live code shows Return only to the Adviser at Ready), but `P2.md` says "Same Return dialog as A2"; thread authors are role words (no names in `ThreadView`).

### 10.5 R5.9 integrate (26 Nov 2026)

**Scope (R5-e A):** the patterns stay in `/lab`; the S2, A2 and P2 markup moves in R7. R5.9 moves the `workspace-controls` forms onto the form-feedback contract, wires the approved PDF error line, and adds the approved identity data (thesis title and Student name) to `workspaceFor` for the gate dialogs.

**§4.4 list, before the change.**

| Component | Props and data | Server action and result | Blocked | Accessibility | Loading and error | After R5.9 |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| `ReadyButton` | `milestoneId`, `commitId`, `moveToReady`, `blockedReason` | `markReady` → `Result`; `router.refresh()` on ok | `ActionButton` with the reason | Focusable when blocked | "Saving…" label; the old `useRun` error line (`text-xs text-destructive`, grows the layout) | `PendingButton` (keeps its width) and a 2-line `FormFeedback`; the same action, result and refresh; blocked as before |
| `EndorseButton` | `milestoneId`, `kind`, `blockedReason`, `locks` | `endorseGate1a`, `endorseCommit`, `approveFinalAction` through `ConfirmDialog` (R3.10) | `ActionButton` with the reason | Dialog focus on Cancel | Error stays in the dialog | New optional `student`: the dialog title names the Student (R3.10 gap closed). Gate 1b label `GATE1B_LABEL` (UX-P-05 A). |
| `ReturnForm` | `milestoneId` | `returnToStudent(milestoneId, reason)` → `Result`; closes and refreshes on ok | never blocked | A labelled textarea, `required` | The old error line | The `ReturnComposer` pattern (R5-c A): "Reason for return", "Send return" blocked until text, Escape and Cancel return focus to the Return button; the same action, result and refresh |
| `NewThreadForm` | `commitId`, `blockedReason` | `postThreadAction(commitId, body, page)`; clears and refreshes on ok | readOnly fields and `ActionButton` with the reason | Labels; Page 1 to 9999 | The old error line | `FormField` controls, `PendingButton`, `FormFeedback`; the same action and page rule; blocked as before |
| `ReplyForm` | `threadId` | `replyAction(threadId, body)`; clears and refreshes on ok | none | A labelled textarea | The old error line | `FormField`, `PendingButton`, `FormFeedback`; the same action |
| `ResolveButton` | `threadId` | `resolveAction(threadId)`; refreshes on ok | none (shown only to the author, BR-05) | — | The old error line | `PendingButton` and `FormFeedback`; the same action |
| `PdfPane` | `commitId`, `page` | `commitUrl(commitId)` (signed link) | — | — | Round H error with "Try again" | New `role`: after a failed retry the error shows the role's next step (UX-P-05: yes) |
| `workspaceFor` | `milestone`, `pr`, `commits`, `locked`, `threads` | read only | — | — | — | Adds `identity: { title, studentName }` from `thesis_instance` and `app_user`, after the same access checks (UX-P-05) |

**As built.** No server action, access check or route changed. The page makes the same data calls; `workspaceFor` makes one more read after its access checks.

| Area | Change | IDs |
| :---- | :---- | :---- |
| Forms | `workspace-controls.tsx`: one `useAction` hook (pending, the `FormFeedback` state, `router.refresh()` after a saved action) replaces `useRun`. Mark Ready, Post thread, Send reply and Resolve use `PendingButton` and a 2-line `FormFeedback`; blocked actions use `BlockedAction` with their reason. Return is the `ReturnComposer` with "The Student sees this reason.". | UX-011, UX-D-16, BR-18, R5-c A |
| Gate dialogs | `EndorseButton` takes `student`; `pr-workspace.tsx` passes `identity.studentName`, so the Gate 1a, Gate 1b and Gate 2 dialog titles name the Student (the R3.10 gap). | UX-030, UX-P-05 |
| Copy fix | The Gate 1a dialog title said "Endorse the proposal of …". Gate 1a is also at Pre-Final, so it now says "Endorse the manuscript of … (Gate 1a)?". | — |
| PDF error | `PdfPane` takes `role` and passes `pdfNextStep(role)` and `retried` to the viewer and the error boundary. | UX-009, UX-P-05 |
| Data | `workspaceFor().identity` with tests: the Student, the Adviser and a member with access get the title and the name; a null title stays null; a member without access and another thesis's Adviser are refused. | NFR-01, BR-08 |
| Documents | `DESIGN.md` v0.8 (v0.7 in `docs/stale/`), AGENTS.md §6 version row. | — |

**Left for R7:** the S2, A2 and P2 markup (header identity line, merge box, gate box, commit selector, thread feed, workspace split and tab, the upload region) moves onto the R5 patterns with the screens (R5-e A). The live header still has no identity line. The dev data has no open Ready, Return, Reply or Resolve case (UX-X-06: no re-seed), so the live check saw only the blocked paths of those forms.

### R6: forms and Defense Day (rest of old Task 9)

#### R6.0 Brief for R6 (new session)

Read this before you start R6. It holds what the R1 to R5 sessions learned.

**State on 27 Nov 2026:** branch `ui/r5-workspace`. R5 preview committed as `eff07da`, R5.9 (integrate) as `8b020e8`. Both are pushed to `origin/ui/r5-workspace`. No pull request is open for it. R1 to R5 (UX-P-01 to UX-P-05) are approved and integrated. `DESIGN.md` is v0.8. PR #81 (`feat/guided-ledger`) is still open: check it first (§1 step 2).

**Uncommitted on `ui/r5-workspace` (27 Nov 2026, GitHub issue #85):** one session read for each request (`getSessionState` in React `cache()`, `src/server/auth/session.ts`), `<Link>` in `commit-selector`, `thread-feed` and the lab `panels.tsx`, and 2 test fixes (CRLF line ends in `form-contract.test.ts`, attribute order in `commit-selector.test.ts`). Ask the owner to commit them before you make the R6 branch.

**Branch:** make `ui/r6-forms` from `ui/r5-workspace`. Commit only when the owner says so (AGENTS.md §2).

**Read first, in this order:**

1. `AGENTS.md` (§2, §5, §7 with BR-01, BR-09, BR-15, BR-17, BR-19, §8, §9: no Defense Day autosave, no grading, no calendar file).
2. `docs/ui-ux-audit/DESIGN_DECISIONS.md`: UX-D-01 to UX-D-16 and the UX-P-05 record.
3. `DESIGN.md` v0.8: §2 (G1, G4, G5, G10, F2, F4), §7.3 (button size `defense`), §7.4 rows `slot-list`, `date-picker`, `consultation-log`, `defense-form`, `verdict`, §8.3, §8.9 (Record verdict dialog), §10.
4. `design/screens/S4.md`, `A4.md`, `P3.md` (slots and booking), `A3.md` (consultations), `A5.md`, `P4.md` (Defense Day), `C6.md` (the verdict on the Coordinator side). `spec/SITEMAP.md` §9 (the blocked messages for booking and Defense Day).
5. `docs/ui-ux-audit/UI_UX_AUDIT.md`: UX-022 (native date inputs), UX-023 (closed defense forms look editable), UX-025 (Defense Day targets below 48 px), UX-039 (a slot row does not name the Student), UX-011.
6. §10.0 to §10.5 and the R5.0 brief above. Their environment facts still apply.

**What R1 to R5 built that R6 uses (do not rebuild):**

| Part | Where | Use in R6 |
| :---- | :---- | :---- |
| `Button` size `defense` (48 px) | `src/components/ui/button.tsx` | Every Defense Day control (UX-025) |
| `BlockedAction` | `patterns/blocked-action` | Book, Save my sheet, Record verdict, each with its SITEMAP §9 reason (BR-18) |
| `ConfirmDialog`, `confirmCopy({ kind: "verdict" })` | `patterns/dialog` | Record verdict. Already live through `ActionForm` (R3.10). Keep the copy. |
| `FormFeedback`, `PendingButton`, `FormField` | `patterns/form-feedback`, `patterns/form-field` | Every R6 form |
| `queue-table` | `patterns/queue-table` | The base of `consultation-log` |
| `flag` | `patterns/flag` | "1 sheet is not saved yet." (F2, BR-17) |
| `status`, `glyphs` | `patterns/status`, `patterns/glyphs` | The `done` stamp on a verified sheet, the slot states |
| `LoadingBlocks` | `patterns/loading` | New shapes: the Defense Day sheet and the slot list (UX-D-15) |
| `@base-ui/react` | `package.json` | The `date-picker` parts. No new package. |
| Lab | `src/app/lab/`, `_mock/pages.ts`, `LAB_ROUNDS` | `/lab/patterns/<name>` for each pattern |

**Today's markup (the §4.4 list starts here):**

| File | Holds | Users |
| :---- | :---- | :---- |
| `src/app/_components/slot-list.tsx` (32 lines) | `WithdrawButton({ slotId })` and the slot rows | `availability-page.tsx` (A4, P3), `student/schedule/page.tsx` (S4) |
| `src/app/_components/slot-publish-form.tsx` (36 lines) | Publish a slot: 2 `datetime-local` inputs | A4, P3 |
| `src/app/student/schedule/page.tsx` (175 lines) | S4: the BR-09 earliest date text, a native `type="date"` input, the free periods | Student |
| `src/app/_components/score-sheet.tsx` (41 lines) | The criteria rows and the total | `defense-day.tsx` |
| `src/app/_components/defense-day.tsx` (149 lines) | A5 and P4: the sheet, `actionTaken` select, the save and the verdict | `adviser/defense/[defenseId]`, `panel/defense/[defenseId]` |
| `src/app/adviser/consultations/page.tsx` (97 lines) | A3: the consultation table | Adviser |
| `src/app/coordinator/schedule/schedule-forms.tsx`, `students/create-student-form.tsx`, `templates/template-forms.tsx` | Coordinator `date` and `datetime-local` inputs | Coordinator. Not in R6 unless R6-a picks B. |

**Tasks (build preview, §4.1). Write each test first.**

| Task | Pattern | Done when |
| :---- | :---- | :---- |
| R6.1 | `slot-list` | Same props as today. A confirmed slot names the Student (UX-039). No repeated "Confirmed" word. |
| R6.2 | `date-picker` | The interface and tests in the table below. Days before `earliest` have `aria-disabled` and the BR-09 reason. Dates in PST (UTC+8). |
| R6.3 | `defense-form` | The table below. A read-only state after the verify or the close: values as text, no field (UX-023). |
| R6.4 | `verdict` | The table below. A read-only state after the close. |
| R6.5 | `consultation-log` | On `queue-table`, comfortable density. |
| R6.6 | Loading shapes | `LoadingBlocks` shapes for the Defense Day sheet and the slot list. No layout move when the data arrives. |
| R6.7 | Lab pages | `/lab/patterns/slot-list`, `date-picker`, `defense-form`, `verdict`, `consultation-log`, each with every state in light and dark. Rows in `_mock/pages.ts` with gate `UX-P-06`. |
| R6.8 | Validate and show | §4.5 checks. The issue #85 items for R6 (shell streaming, `RoleGate` fallback, lab `<Suspense>` fallbacks, a browser timing of client navigation). Then §4.2: show the owner and stop. |
| R6.9 | Integrate (after the gate only) | §4.4 list first. Move the A3, A4, P3, S4, A5 and P4 markup that R6 owns onto the patterns. |

**Decision points for UX-P-06 (show these at the gate, each with a recommendation):**

| ID | Question | Options | Recommended |
| :---- | :---- | :---- | :---- |
| R6-a | Where does `date-picker` replace the native input? | A: S4 only (the BR-09 case). B: S4 and the Coordinator date fields. | A. The Coordinator fields have no earliest-date rule. |
| R6-b | How does a closed or verified sheet show? | A: the values as text with a `done` stamp. B: disabled fields. | A. Disabled fields still look editable (UX-023). |
| R6-c | How does the verdict panel stay current? | A: refresh every 30 s while mounted, "Updated hh:mm" (plan). B: a Refresh button only. | A, with a Refresh button as well |
| R6-d | Score input | A: a number field with 48 px minus and plus buttons. B: a number field only. | A (UX-025, tablet use) |

**Environment facts:** one `pnpm dev` at a time (§13 R4 and R5 rows). No screenshot batch without the owner (owner rule, §13 R4 preview row): check the lab links as text, then take single shots and look at them. The first dev visit to `/lab/typography` takes about 20 s (12 fonts).

#### 10.6 R6 preview as built (27 Nov 2026)

**Branch:** `ui/r6-forms`, on `8b020e8` and the uncommitted issue #85 fixes. Not committed. No live page changed.

| Task | Pattern | As built | IDs |
| :---- | :---- | :---- | :---- |
| R6.1 | `slot-list` | `SlotList({ label, slots, empty, action? })`. 3 facts: the PHT time range, the place (and the meeting link only when the page passes it), one state pill. "Requested by" or "Confirmed with" names the Student. | UX-039, G5, FR-SCH-03 |
| R6.2 | `date-picker` | `DatePicker({ id, label, name?, earliest, value, onChange, today? })`. An inline month grid, Sunday first. **Change from the R6 table:** `value` and `onChange` use a PHT day string ("yyyy-mm-dd"), not a `Date`, so no day moves across UTC+8, and the hidden input sends the format that `proposeDateAction` reads. Blocked days: `aria-disabled`, focusable, a 2 px strike, linked to "At least 7 days after Gate 1b.". No new package (Base UI 1.9 has no calendar). | BR-09, BR-18, UX-022, R6-a A |
| R6.3 | `defense-form` | `DefenseForm({ rows, mode, onSave, blockedReason?, legend?, children })`. Base UI `NumberField` steppers (48 px minus and plus), inputs named `score_<id>` (fits `saveSheetAction`). The total is the plain sum. "Saved. Sign the paper sheet." in the feedback slot after a save only. `verified` and `closed`: values as text and a `done` stamp, no field. **Change from the R6 table:** no `saved` prop: the pattern shows the line after its own save. `noValidate` on the form (the hidden step=1 input refused 12.5 and blocked the submit; found in the keyboard walk). | FR-DEF-05, BR-01, BR-15, F4, UX-023, UX-025, R6-b A, R6-d A |
| R6.4 | `verdict` | `Verdict({ members, canRecord, recordReason?, recorded?, closed?, updatedAt, onRefresh, onRecord, student? })`. A table of member, total (ink), Action Taken. "n sheet(s) not saved yet." and the "differs" row flag never block. Refresh every 30 s while mounted, a 48 px Refresh button, "Updated hh:mm PHT". Record verdict opens the R3 `ConfirmDialog` (verdict copy). Closed: the recorded verdict as text with a `done` stamp. | FR-DEF-07, BR-17, BR-18, F2, F4, R6-b A, R6-c A |
| R6.5 | `consultation-log` | `ConsultationLog({ rows, empty, action?, caption? })` on `queue-table`, comfortable: Date and time, Place or platform, Topics (one line, full text on hover and focus), Adviser confirmation (pill). | FR-SCH-05, FR-SCH-06 |
| R6.6 | Loading | `LoadingBlocks` shapes `defense` (48 px stepper rows, total, 48 px button) and `slots` (56 px rows). | UX-D-15 |
| R6.7 | Lab | `/lab/patterns/{slot-list,date-picker,defense-form,verdict,consultation-log}`, rows in `_mock/pages.ts` (UX-P-06), `pnpm lab:shots r6`. | — |
| — | `PendingButton` | New size `defense` (48 px). | UX-025 |

**Gaps for R6.9 (integrate):** (1) `defensePage` gives the verdict seat no per-member totals or names; the live verdict panel needs a read-only addition after the same access checks, like `workspaceFor().identity` in R5.9. (2) A4 slot rows need the Student name for a requested or confirmed slot; `listSlots` must give it (read only). (3) The S4 date picker needs the earliest date from the tracker (`keyDates.earliestDefenseDate`). Each needs the owner's approval as a data addition (§2).

**Environment fact:** the running dev server kept the old `loading/index.tsx` after an edit and a `touch`, so the server and the client disagreed (a hydration error on 2 pages). A content change in the file reloaded it. If a `/lab` page shows a hydration error after an edit, change the file again before you look for a bug.

#### 10.7 R6.9 integrate (27 to 28 Nov 2026)

**Data additions approved:** 27 Nov 2026, owner's words "start R6.9", in answer to the question on the 3 read-only additions (§10.6). No server action, route or write changed.

**§4.4 list, before the change.**

| Component | Props and data | Server action and result | Blocked | Loading and error | After R6.9 |
| :---- | :---- | :---- | :---- | :---- | :---- |
| `AvailabilityPage` own slots (A4, P3) | `listSlots` rows: time, mode, status, link | `withdrawSlotAction` through `WithdrawButton` | none | none | `SlotList` with `WithdrawButton` as the row action. The Student shows on a requested or confirmed slot (`studentName`, UX-039). |
| S4 "My requests" | `listBookings` | none | none | none | One state word (the booking state); the slot state is gone (UX-039). The markup moves in R7. |
| S4 defense date | native `type="date"` in `ActionForm` | `proposeDateAction` (`date`, yyyy-mm-dd) | "Locked until Gate 1b." or "A date is proposed already." | the `ActionForm` slot | `DefenseDateField` (`date-picker`, R6-a A) with `studentTracker().keyDates.earliestDefenseDate`; the same field name and action. Blocked: no calendar, the button shows its reason. |
| `ScoreSheet` and the sheet `ActionForm` (A5, P4) | `defensePage().rubric`, `own` | `saveSheetAction` → `Result`; refresh on ok | `editBlock` | the `ActionForm` slot | `DefenseSheet` (`defense-form`): verified or closed as text (R6-b A), else the form with `editBlock` as the reason; refresh on ok. TDW 10 (comments only, no scores) keeps `ActionForm` until R7. The header line "Encode your own sheet and sign the paper …" is removed (G4: the paper line shows after the save). |
| Verdict `ActionForm` and `FlagBanner` (P4) | `attempt.verdict`, `warnings`, `verdictBlock` | `recordVerdictAction` through `ConfirmDialog` (R3.10) | `verdictBlock` | the `ActionForm` slot | `VerdictPanel` (`verdict`) with `defensePage().members` (verdict seat only), the same action through `ConfirmDialog`, refresh every 30 s and on Refresh, read only after the scheduled state. "Mark the defense held" stays `ActionForm`. |
| A3 TDW 03 log | `listLogEntries` | `confirmLogAction` | "The Student adds the topic first." | the `ActionForm` slot | `ConsultationLog` table for every entry, then "Entries to confirm" with the same forms. **For the owner at R7:** a confirmed entry's recommendations show in the Topics cell (the approved columns have no Recommendations column). |

**Data (read only, with tests):**

| Function | Addition | Access | Tests |
| :---- | :---- | :---- | :---- |
| `defensePage` | `members`: each expected member's name, designation (Adviser, Lead Panel Member, Panel Chair, Panel Member), total (plain sum), Action Taken, `differs` | The verdict seat only; `[]` for every other actor | `defense.test.ts`: the seat gets 3 rows with the right values; the Panel Chair seat, the Adviser and the Student get `[]` |
| `listSlots` | `studentName` for a pending or confirmed booking | The slot owner only; `null` for the Student and for a declined booking | `consultations.test.ts` |
| S4 page | calls `studentTracker` (existing, with its own checks) for `earliestDefenseDate` | — | — |

**Live check (dev server, saved sessions):** A4, P3, S4 and A3: HTTP 200, no console error. A4 shows "Confirmed with Fake Student" (UX-039). The first S4 visit with the 23 Nov student session threw "Cookies can only be modified in a Server Action or Route Handler" once; the next visits of S4, S1 and PROCESS loaded clean (a session refresh during render, not this change). Not checked live: the S4 calendar (no thesis past Gate 1b in the dev data), A5 and P4 (no defense in the dev data, UX-X-06: no re-seed). The `/lab` walk covers those patterns.

**Left for R7 and R8:** the S4 open-slot request forms and "My requests" rows on `slot-list`; TDW 10 on a comments pattern; `score-sheet.tsx` has no caller now (remove at R8).

| Pattern | Interface | Tests |
| :---- | :---- | :---- |
| `slot-list` | Move `src/app/_components/slot-list.tsx`. Same props. | Check against S4, A4 and P3 |
| `date-picker` | `DatePicker(props: { earliest: Date; value: Date \| null; onChange(d) })` | A day before `earliest` has `aria-disabled` and "At least 7 days after Gate 1b." (BR-09). Full keyboard grid (arrows, Home, End, Page Up, Page Down). Dates in PST (UTC+8). Build it on Base UI parts. No new package without the gate. |
| `defense-form` | `DefenseForm(props: { rows: { code; name; weight; score }[]; onSave; saved })` | 48 px number steppers. The total is the sum. No grade word, no color class on a score (F4). "Saved. Sign the paper sheet." only after a save. No autosave (AGENTS.md §9). |
| `verdict` | `Verdict(props: { members: { name; total; actionTaken }[]; canRecord; recordReason?; updatedAt; onRefresh })` | A member with `total: null` gives the flag "1 sheet is not saved yet.", and the record control stays enabled when `canRecord` (F2, BR-17). Refresh every 30 s while mounted, "Updated hh:mm". |
| `consultation-log` | `ConsultationLog(props: { rows; empty })` on `queue-table` | Carbon-style columns, comfortable density |

**Commit for each round (when told):** for example `feat: queue table, KPI strip, inbox, Return composer, dialog and side sheet patterns (DESIGN.md §5.4, §8.9, BR-13, BR-19)`.

---

## 11. Round R7: screens, one role at a time (old Task 10)

Sub-rounds: **R7a Student** (S1 to S6, PROCESS from R4), **R7b Adviser** (A1 to A5), **R7c Panel Member** (P1 to P4), **R7d Coordinator** (C1 to C10), with **SV** and **LOGIN** in the last sub-round.

**For each screen:**

1. Read `design/screens/<ID>.md` and the audit findings for the screen.
2. Write a test for its "First day" state (the exact empty-state text in the spec) and for one rule in its "Rules" section. Run it. Expected: FAIL.
3. Split the route: `page.tsx` keeps the access check, the data calls and the server actions, and passes them to a new `view.tsx`. `view.tsx` composes patterns only. Its props are the page's data and the actions.
4. Add `/lab/screens/<ID>` with the real `view.tsx` and mock props, in the "First day" state and one working state.

**At the end of each sub-round:**

5. Run `pnpm lab:shots r7a` (and `LAB_LIVE=1` for the live pages, after the gate).
6. **Gate `UX-P-07a` (and so on).** Do not replace the live `page.tsx` markup before it passes. Steps 2 to 4 are in the branch, but the old page still renders its old markup until the gate.
7. Integrate: `page.tsx` renders `view.tsx`. Remove the old markup.
8. Validate (§4.5), with `pnpm test:e2e`.

**Notes that the specs do not settle:**
- **C4:** uses `reviewDocument(…, { to: "verified" | "returned" })`. Verify opens `ConfirmDialog`. Return opens `ReturnComposer` inline. "File details" always shows.
- **C6 sheets:** label the existing `match_result` actions "Verify" (`matched`) and "Return" (`mismatch`, with a reason). No schema change.
- **C10 (R7d.1):** `/coordinator/audit` (FR-RPT-01, FR-RPT-02, AS-06). If no data function lists audit rows with filters, add `listAudit(ctx, filters)` to `src/server/data/audit.ts` with a Coordinator-only access check (NFR-01). Write its tests first: a refused role gets `AccessDeniedError` and makes no query, and the filters work. Then build the page on `queue-table`, with the CSV export. Tell the owner about this data function in the R7d preview.
- **Session refresh (R7d.2, found at R7c.6, §11.12):** a portal page fails with "This page couldn't load" (React #441) when the Neon Auth session cookie needs a refresh. The server log says "Cookies can only be modified in a Server Action or Route Handler": `getAuth().getSession()` refreshes the cookie inside the page render, because `src/proxy.ts` runs the Neon Auth middleware only on `/auth/after-sign-in`. Seen with e2e sessions that were 2 days old (A5, P1); a real user with an old session can see it too. Fix: let the proxy refresh the session before the render on the portal routes (FR-ACC-01, NFR-01, NFR-04). Read the Neon Auth middleware docs first. Keep the role checks in the portal layouts and the security headers. Test first: an e2e test with an old session opens a portal page with no error. Check that the public pages (LOGIN) and the static pages keep their cache shape.
- **Review notes from PR #100 (agent-r, 3 Dec 2026; owner put them into R7d):**
  - **R7d.3, A5 identity test:** the 2 "A5 page identity" tests in `tests/unit/screens/a5-defense-day.test.ts` match the page source text. A rename breaks them, and a wrong value can still pass. Replace them with a test that renders the A5 page with a mocked `defensePage` (title, Student and degree level set, `prId` null) and finds the 3 values in the output. Keep a check that the page makes no `workspaceFor` call (FR-DEF-05, BR-21).
  - **R7d.4, verdict panel time:** `src/app/panel/defense/[defenseId]/view.tsx` passes `updatedAt={new Date()}` to `VerdictPanel`, so the panel shows the render time as its update time. Pass the time of the last change instead: the latest sheet save or verdict of the attempt, from `defensePage` (add the field if it is missing, with a test). If no row has a time, show no time (FR-DEF-07, BR-17).
  - **R7d.5, P1 action text:** `src/app/panel/dashboard/queue.tsx` shows "Answer the Coordinator" on each row with no link. `view.tsx` sets no link when a gate row has no Submission PR or no manuscript access, or when the request is not a sheet or a verdict. Show the true next step for each case, for example the access reason (BR-08, BR-21). Write a test for each case first (FR-TRK-03, BR-18).
- **S1 title edit, C2 title field, S3 advising copies, C8 advisee limit, A1 and C3 flags:** use the data functions from PR #81 (D-24 to D-28).
- **LOGIN:** has the theme toggle. Keep the sign-in behavior (email and password, Google, D-23, the linking rules). The scope is issue #89. The error messages change only as issue #88 says: add `account_not_linked`, and add one general message for any other `error` value, so no sign-in error is silent. Decide UX-X-04 (`/login/reset`).
- **SV:** one `view.tsx` for the four routes, with the role as a prop.

**Commit for each sub-round (when told):** for example `feat: Student screens on the Guided Ledger patterns, light and dark (design/screens S1 to S6, PROCESS)`.

### R7.0 Brief for R7a (new session)

Read this before you start R7a. It holds what the R1 to R6 sessions learned.

**State on 28 Nov 2026:** branch `ui/r6-forms`, pushed to `origin/ui/r6-forms`. It holds R1 to R6. The R6 commits are `b02175b` (issue #85 speed fixes: one session read for each request, `<Link>` in the commit list, the thread "p. 14" link and the lab option links) and `d50f1f2` (the R6 patterns and the R6.9 integrate). R1 to R6 are approved (UX-P-01 to UX-P-06) and integrated. `DESIGN.md` is v0.8. PR #81 (`feat/guided-ledger`) is still open (checked 28 Nov 2026). No pull request is open for the `ui/` branches.

**Branch:** `ui/r7-student`, made from `ui/r6-forms` (`d50f1f2`) on 28 Nov 2026. Commit and push only when the owner says so (AGENTS.md §2).

**Baseline on `ui/r7-student` (28 Nov 2026, §1 step 5):** lint 0 errors, the same 1 warning (`loadMilestoneContext`); typecheck pass; full `pnpm test` 100 files, 1212 tests, all pass (§13).

**Reading order for the build session:**

1. `AGENTS.md`: §2, §5, §7 (BR-01, BR-05, BR-07, BR-09, BR-11, BR-15, BR-17, BR-18, BR-19), §8, §9.
2. This file: §1, §2 (the page and `view.tsx` layer rule), §3, §4, §10.6, §10.7, §11 (this brief), §13.
3. `docs/ui-ux-audit/DESIGN_DECISIONS.md`: UX-D-01 to UX-D-16, the UX-P-04 record (its 3 open facts on PROCESS), UX-P-05, UX-P-06, and "Notes for UX-P-07" (`ActionButton`, `Docket`, `MilestoneStepper`, `FlagBanner`).
4. `DESIGN.md` v0.8: §2 (G1 to G11, F1 to F5), §2.1, §5.2 (identity line), §5.3 (Docket), §7.4 (the registry), §8.1, §8.11 (empty states), §8.12 (Download form), §10.
5. `design/screens/README.md`, then `S1.md` to `S6.md` and `PROCESS.md`.
6. `docs/ui-ux-audit/UI_UX_AUDIT.md` §5 rows S1 to S6 and PROCESS, and the findings named in the tasks below.
7. GitHub issues #83 (item 1, the title editor), #84 (no Student effect; read for context) and #85.

**What R1 to R6 built that R7a uses (do not rebuild a pattern):**

| Pattern | Where | Use in R7a |
| :---- | :---- | :---- |
| `identity-line` | `patterns/identity-line` | Region 1 of S1 to S6 (UX-030). `ownView` for the Student. |
| `docket` | `patterns/docket` | S1 region 2: step, milestone, status, blocker, one action, `formLink`, `processLink` (UX-031). Replaces the old `src/components/docket.tsx`. |
| `stepper` | `patterns/stepper` | Inside the S1 Docket. Replaces `MilestoneStepper` (`current` 1 to 4, `completed`). |
| `task-list` | `patterns/task-list` | S1 region 4, S3 regions 2 to 4, S5 region 5, S6 regions 2 and 3. Collapsed groups (R4-a B). |
| `step-by-step` | `patterns/step-by-step` | PROCESS (live since R4.6) |
| `workspace`, `merge-box`, `commit-selector`, `thread-feed`, `pdf-viewer` | `patterns/*` | S2 (R5-e A left the S2 markup for R7). The upload region at the foot of the Manuscript column (R5-b A adapted). |
| `slot-list` | `patterns/slot-list` | S4 open slots (with the request form as the row `action`) and "My requests" |
| `date-picker` | `patterns/date-picker` | S4 defense date (live since R6.9 through `defense-date-field.tsx`) |
| `consultation-log` | `patterns/consultation-log` | S4 consultation log, with the Student's "Save topic" as the row action |
| `status` (pill, stamp, outside chip, `formLabel`) | `patterns/status` | Every state word. One label map, no codes in the UI (UX-016). The S5 verdict pill (F5). |
| `blocked-action` | `patterns/blocked-action` | Every blocked control with its reason (BR-18). Replaces `ActionButton` (`blockedReason` becomes `reason`). |
| `flag` | `patterns/flag` | The S1 residency line (BR-17). Replaces `FlagBanner`. |
| `empty-state` | `patterns/empty-state` | Every first-day text, word for word from the spec (UX-035). Replaces `src/components/empty-state.tsx` (`detail` becomes `body`). |
| `form-field`, `form-feedback` (`PendingButton`) | `patterns/form-field`, `patterns/form-feedback` | The S1 title editor (#83), the S4 request, topic and date forms, the S3 upload status line |
| `toast` | `patterns/toast` | Small results only (UX-D-04): "Slot requested.", "Topic saved.", a scan saved |
| `loading` | `patterns/loading` | Each screen's own `loading.tsx` (UX-D-15). Shapes `docket`, `tasks`, `steps`, `workspace`, `slots`, `rows`, `list`. |
| `error` | `patterns/error` | Inline errors with "Try again" |
| Lab | `src/app/lab/screens/PROCESS/page.tsx`, `_mock/pages.ts` | The model for `/lab/screens/<ID>`: the real `view.tsx` with mock props. A row in `_mock/pages.ts` with round `R7a` and gate `UX-P-07a`. |

**Today's markup (the start of the §4.4 list):**

| Screen | File | Lines | Data calls | Server actions | Users |
| :---- | :---- | :---- | :---- | :---- | :---- |
| S1 | `src/app/student/dashboard/page.tsx` | 165 | `getRoleState`, `studentTracker`, `submissionFor` (for the "Open the manuscript" link) | none on the page | Student |
| S1 | `src/app/student/dashboard/title-editor.tsx` | 75 | — | `updateTitleAction` (`dashboard/actions.ts`, `updateThesisTitle`) | Student |
| PROCESS | `src/app/student/process/page.tsx`, `view.tsx`, `steps.ts` | 29, 105 | `getRoleState`, `studentTracker` | none (form downloads only) | Student. Already split (R4.6). The first-day empty state is still in `page.tsx`. |
| S2 | `src/app/student/pr/[prId]/page.tsx` | 8 | through `PrWorkspace` | through `PrWorkspace` | Student |
| S2 | `src/app/_components/pr-workspace.tsx` | 198 | `getRoleState`, `workspaceFor`, `checkTransition`, `gate1bBlock`, `gate1bLocksOnEndorse`, `gate2Block`, `threadPostBlock`, `listAttempts` | — | S2, A2, P2 |
| S2 | `src/app/_components/workspace-controls.tsx` | 258 | — | `markReady`, `endorseGate1a`, `returnToStudent`, `endorseCommit`, `approveFinalAction`, `postThreadAction`, `replyAction`, `resolveAction` (`_lib/pr-actions.ts`) | S2, A2, P2 |
| S2 | `src/app/_components/commit-uploader.tsx` | 84 | — | `requestCommit`, `confirmCommit` | S2 |
| S3 | `src/app/student/documents/page.tsx` | 121 | `getSessionState`, `readableMilestones` (twice), `deliverables`, `advisingCopies` | through `ScanUploader` | Student |
| S3 | `src/app/student/documents/scan-uploader.tsx` | 78 | — | `requestScan`, `requestAdvisingCopy`, `confirmScan` (`documents/actions.ts`) | Student |
| S4 | `src/app/student/schedule/page.tsx` | 180 | `getRoleState`, `readableMilestones`, `listSlots`, `listBookings`, `listLogEntries`, `listThreads`, `commonDefenseWindows`, `listAttempts`, `studentTracker` | `requestBookingAction`, `topicAction`, `proposeDateAction` (`_lib/schedule-actions.ts`) through `ActionForm` | Student |
| S4 | `src/app/student/schedule/defense-date-field.tsx` | 12 | — | — (a field in the `proposeDateAction` form) | Student |
| S5 | `src/app/student/defense/[defenseId]/page.tsx` | 95 | `getRoleState`, `defensePage`, `listAttempts` | none | Student |
| S6 | `src/app/student/clearance/page.tsx` | 48 | `getRoleState`, `readableMilestones`, `clearanceView` | none (evidence is uploaded on S3) | Student |
| Shell | `src/app/_components/role-shell.tsx`, `role-gate.tsx` | 75, 20 | `getSessionState`, the user name, notifications, unread count, preferences, the sidebar facts (`studentTracker`, `submissionFor`) | — | All four portals |
| Loading | `student/*/loading.tsx` | 1 to 6 | — | — | S1 `dashboard` preset; S3, S4, S6 `queue` preset; S2, S5, SV `record` preset; PROCESS `process` preset |

**Tasks.** Each screen task follows §11 steps 1 to 4. Write the test first and see it fail. `page.tsx` keeps the role check, the data calls and the server actions; `view.tsx` composes patterns only and imports nothing from `src/server/` except types. The live page keeps its old markup until UX-P-07a passes.

| Task | Screen | Test first (First-day text and one rule) | Also | Done when |
| :---- | :---- | :---- | :---- | :---- |
| R7a.1 | S1 | First day: "No dates yet. Your defense date appears here after the Coordinator confirms it." and "No comments yet.". Rule: one maroon button on the page (the Docket action). | `identity-line` with the title fallback (#83); `docket` with "Step x of 4", `processLink` and `formLink` (UX-031); key dates in one card; "This milestone" on `task-list`; "Adviser and comments" with the total of open threads and the next consultation; residency on `flag` (BR-17); outside status only as a blocker (S1 rules: the "Outside statuses" section goes); the title editor on `FormField`, `FormFeedback`, `PendingButton` and the locked state per R7a-d (#83 item 1, FR-ACC-09, BR-07); a link to S5 while a defense exists (UX-028); the `loading.tsx` composition (docket, card, tasks). | The test passes; `/lab/screens/S1` shows first day and working, light and dark; no rule ID or code in the text (UX-016, UX-017) |
| R7a.2 | PROCESS | First day: the "record is not open yet" state moves from `page.tsx` into `view.tsx`. Rule: only the forms and counts of the Student's degree level (G2). | Keep the R4 tests. Ask the owner the 3 open UX-P-04 facts again at the gate (no change before an answer). | The view renders both states; `/lab/screens/PROCESS` gets the first-day state |
| R7a.3 | S2 | First day: "No version yet. Upload your first version below." (the UX-P-05 text). Rule: the Student sees Reply and no Resolve (BR-05); no edit or delete control on a commit (BR-19). | Split `PrWorkspace` per R7a-a: a shared loader and a `view.tsx` on `workspace`, `merge-box`, `commit-selector`, `thread-feed`, `pdf-viewer`; the identity line with title, degree level and milestone (UX-030); the lock banner (BR-07); the `workspace` loading preset (exists). The `workspace-controls` forms and `commit-uploader` stay as they are. | `/lab/screens/S2` shows first day, working, Ready and locked; A2 and P2 render as before |
| R7a.4 | S3 | First day: every row shows "Not started" and "Download form". Rule: an uploaded scan is locked; "Upload scan" is blocked with "Locked. A replacement needs a Return." (BR-19, FR-DOC-03). | `identity-line`; "Completed milestones" collapsed and read only; "Advising forms · optional" (exists); the Returned reason word for word under the row (see data gap D-3); the History tab per R7a-b; `BlockedAction` for `ActionButton`; no header helper line (G4). | The test passes; `/lab/screens/S3` shows first day and a working state with Returned and Verified rows |
| R7a.5 | S4 | First day: "No consultation booked. Pick one of your Adviser's open slots." and "Your Adviser has no open slots yet.". Rule: the meeting link shows only to the booked Student (FR-SCH-03). | Tabs Consultations and Defense date (R7a-b); the next booking card; open slots on `slot-list` with the request form as the row action; "My requests" on `slot-list` (R7a-f); the consultation log on `consultation-log` with "Save topic" (R7a-e); the defense date: "Locked until Gate 1b." with the next step, the `date-picker`, "Propose date", a TDW 07 link; the proposed date with a `pending` pill; "(BR-09)" out of the text (UX-017); the `loading.tsx` composition (tabs, `slots`). The 3 server actions, their field names and results stay. | The test passes; `/lab/screens/S4` shows first day, slots and requests, and date proposed |
| R7a.6 | S5 | First day (before the results): "The results are not ready." state. Rule: totals are ink numbers; no grade and no grade word (BR-15, F4). | `identity-line` with the milestone and the defense date; the verdict in words with its status pill (F5); the member results table (data gap D-1); the Minutes; next steps on `task-list` from `listRevisionItems` (existing, BR-11); the attempt history collapsed. | The test passes; `/lab/screens/S5` shows not ready and verified |
| R7a.7 | S6 | First day: "Clearance opens after the Final Defense." (today's text; the sidebar lock gives "Opens at Milestone 3."). Rule: the Student has no verify control; the Coordinator verifies each item. | `identity-line`; each item with its outside chip or document stamp and its blocking reason; "Upload evidence" per R7a-c; the Returned reason (data gap D-2); the exit checklist; the `achieved` pill when Cleared. | The test passes; `/lab/screens/S6` shows open, returned and cleared |
| R7a.8 | Shell (issue #85) | Test first: the shell renders the brand, the top bar and the sidebar items before the notifications and the sidebar facts resolve; `RoleGate` has a non-null fallback. | In `role-shell.tsx`, put the notification center and the sidebar facts in their own `<Suspense>` boundaries; give `RoleGate` a shell-shaped fallback; no access check changes (NFR-01). Measure a full load and a client navigation of S1 on the production build, before and after. | The test passes; the numbers are in §13; `DESIGN_DECISIONS.md` records the `staleTimes.dynamic` decision or why not |
| R7a.9 | Validate and show | — | §4.5 checks (full `pnpm test`, never part). Text checks of every `/lab/screens/<ID>` page, then single shots that you look at (no batch). A keyboard walk of the tabs, the request form, the date grid and the title editor. Then §4.2: the gate message with R7a-a to R7a-f and the data gaps. Stop. | The owner has the gate message |
| R7a.10 | Integrate (after "R7a approved" only) | — | §4.4 list first (this table is its start). Each `page.tsx` renders its `view.tsx`; remove the old markup. Approved data additions with their tests first. Replace the old `ActionButton`, `Docket`, `MilestoneStepper`, `FlagBanner`, `EmptyState` uses on Student pages; leave the old files for R8. Validate (§4.5) with `pnpm test:e2e` on the production build. Live check of the Student screens (text checks, one shot each). | §3, §13, the UX-P-07a record and the R7a checkboxes are updated |

**R6 leftovers for R7a (§10.7):**

| Item | Task |
| :---- | :---- |
| S4 open-slot request forms on `slot-list` (the form as the row `action`) | R7a.5 |
| S4 "My requests" rows on `slot-list` (one state word, UX-039 is already fixed in the data) | R7a.5, with R7a-f |
| S4 Student log topics: the `topicAction` forms on `consultation-log` | R7a.5, with R7a-e |
| Not Student-side, so not R7a: A3 recommendations in the Topics cell (R7b), TDW 10 on a comments pattern (R7b, R7c), `score-sheet.tsx` with no caller (R8) | — |

**Issue #85 items to carry:**

| Item | Task |
| :---- | :---- |
| Shell streaming in `role-shell.tsx` (notifications and sidebar facts in their own `<Suspense>`) | R7a.8 |
| `RoleGate` fallback (a shell shape, not `null`) | R7a.8 |
| `loading.tsx` composed from the R2 to R6 shapes, for each Student screen | R7a.1 to R7a.7 (each screen task), checked in R7a.9 |
| Measure full load and client navigation in the browser and on the production build | R7a.8 |
| `staleTimes.dynamic` decision | R7a.8 (recorded in `DESIGN_DECISIONS.md`) |
| Lab `<Suspense>` fallbacks, `<Link>` check of every app link | R7a.9 (record the result; a fix goes in only if it is small) |

**Data gaps.** Each item is a read-only addition after the same access checks, with tests. Each needs the owner's approval. Do not add any of them before the approval.

| ID | Screen | Need | Existing source | Gap |
| :---- | :---- | :---- | :---- | :---- |
| D-1 | S5 | Each member's name and designation in "Member results" | `listAttempts().entries` (total, action taken, no name). `defensePage().members` is for the verdict seat only (R6.9). | A Student-side member list after the results are visible (BR-11). Without it, the rows say "Sheet 1", "Sheet 2" as today. |
| D-2 | S6 | The document state and the Coordinator's Return reason of each evidence item | `clearanceView().rows` (kind, label, source, done, `verifiedAt`) | No link from an item to its document record, so no stamp and no Returned reason |
| D-3 | S3 | The Returned reason word for word, and the History tab | `deliverables()` records (state only); `documentHistory(ctx, id)` (events with the reason) | No new function is needed: one `documentHistory` call for each record. This is many reads on one page. Option: a `returnReason` field on the `deliverables` records. |
| D-4 | S2 | The degree level in the identity line | `workspaceFor().identity` (title, Student name) | S2 can call `studentTracker` (existing). A2 and P2 need a field in `workspaceFor` later (R7b, R7c). |
| D-5 | S1 | The form of the current step for the Docket `formLink` | `NextAction` has no form code | Option with no data: take it from `process/steps.ts` by milestone and status. Prefer that. |
| D-6 | PROCESS | The Final Panel counts from the template, not the v1 defaults (UX-P-04 fact 3) | `steps.ts` constants | A template read. Still open from UX-P-04. |

**Decision points for UX-P-07a (each with 2 or 3 options and a recommendation):**

| ID | Question | Options | Recommended |
| :---- | :---- | :---- | :---- |
| R7a-a | How does S2 leave `PrWorkspace`? | A: one shared loader and one workspace `view.tsx` with the role as a prop; only the Student route switches at R7a.10, A2 and P2 switch at their own gates. B: all three routes switch at R7a.10. | A. Each gate approves its own role's screen, and A2 and P2 do not change before UX-P-07b and 07c. |
| R7a-b | S3 History and S4 tabs: there is no `tabs` pattern in the §7.4 registry. | A: a small `tabs` pattern from the tab code of `workspace` and `thread-feed` (`src/lib/tabs.ts`), with a registry row. B: no tabs: S4 shows the two regions in order, and S3 shows the history as a disclosure under each row. | A. The specs ask for tabs, and the keyboard code exists. |
| R7a-c | "Upload evidence" on S6 | A: each item links to its S3 row (the upload stays in one place, no new data). B: `ScanUploader` on the S6 row (needs the item-to-document link of D-2). | A |
| R7a-d | The S1 "Edit title" after Gate 1b (#83 item 1) | A: the button stays, blocked with "The title is locked since Gate 1b.". B: hidden, as today. | A (G10, BR-18) |
| R7a-e | Where does the S4 consultation log go? The S4 spec has no log region. | A: in the Consultations tab, after "My requests", on `consultation-log`. B: a third tab "Log". | A. Two tabs as the spec says. |
| R7a-f | A declined request in "My requests": `slot-list` has no `declined` state. | A: add `declined` to `slot-list` (a pattern change, shown at the gate). B: leave declined requests out of the list. | A. The Student must see the Adviser's answer. |

**Environment facts:**

- No screenshot batch without the owner's approval. Check the pages as text first (HTTP 200, the expected content, no error text). Then take single shots and look at them.
- One `pnpm dev` at a time. Run the end-to-end tests with `E2E_PORT=3100`.
- The dev server can keep an old module after an edit. Change the file's content again before you look for a bug. Use the Edit tool, not an in-place script write.
- The Windows checkout uses CRLF line endings. Tests that read source files must accept `\r?\n`.
- The saved sessions in `tests/e2e/.auth/` are old. The dev data has no defense and no thesis past Gate 1b, so S4 after Gate 1b, S5 with results and S6 can be checked only in `/lab`. Do not re-seed (UX-X-06).
- Every page has "This page could not be found." in the Next.js page data. A text check must not count it as an error.
- A server `view.tsx` can pass its own functions to its helpers, but only elements and plain data into a client pattern.

### 11.2 R7.1 Brief for the next session (R7a.10, then R7b)

**Done 30 Nov 2026:** steps 1 to 5 (§11.3, R7b.0). Keep this brief as history.

**State on 28 Nov 2026:** branch `ui/r7-student` (from `d50f1f2`), **nothing committed or pushed**. The R7a preview and feedback passes 1 to 3 are built (§11.1). **UX-P-07a approved on 28 Nov 2026, all points closed** (`DESIGN_DECISIONS.md` UX-P-07a): R7a-a to R7a-f A, D-1 to D-6 (D-3, D-5 and D-6 built on 28 Nov 2026), `staleTimes.dynamic` not set, the S6 link to the S3 row, and the title lock option A (the title follows the manuscript lock). Open elsewhere: issue #86.

**Steps:**

1. §1 session start. Ask the owner to commit the R7a work on `ui/r7-student` (AGENTS.md §2), or commit when told.
2. Add the `tabs`, `reveal` and `slot-list` declined rows to `DESIGN.md` §7.4, and the `--skeleton` and `--motion-reveal` tokens to §12 (a new version; the old one goes to `docs/stale/`).
3. **Title lock, option A (tests first):** `titleLocked` (`src/server/data/students.ts`) and the tracker's `titleEditable` follow the manuscript lock: editable while the manuscript is unlocked, locked from each Gate 1b until that defense closes. Keep the audit record of each change (FR-ACC-09, BR-07, D-24). Update the S1 locked reason text if it no longer fits ("The title is locked since Gate 1b." becomes the lock of the current milestone).
4. **R7a.10 integrate:** §4.4 list first (§11 R7.0 table). Rename each `page.r7a.tsx` to `page.tsx` (S1, PROCESS, S2, S3, S4, S5, S6); S1 drops `title-editor-legacy.tsx`; compose each `loading.tsx` from the R7a presets; move the `ScanUploader` status line onto `FormFeedback`. D-3, D-5 and D-6 are already built in the `page.r7a.tsx` loaders (28 Nov 2026); check them live after the rename. Validate (§4.5): full `pnpm test`, `pnpm build`, `pnpm test:e2e` with `E2E_PORT=3100`, live text checks and single shots of the Student routes. Update §3, §13 and the UX-P-07a record.
5. **R7b (Adviser: A1 to A5):** write the R7b.0 brief in the R7.0 shape, then stop for the owner. Carry: the shared workspace loader (R7a-a A: A2 and P2 move in R7b and R7c), the A3 recommendations column (§10.7), the TDW 10 comments pattern; issue #84 stays a rule question.

**Environment facts:** §11 R7.0 list, plus: the dev server kept 6 stale modules in R7a (a content change reloads each); the `RoleGate` fallback must read no URL (Cache Components prerender); run the build before the e2e run to catch it.

### 11.1 R7a preview as built (28 Nov 2026)

**Branch:** `ui/r7-student`, on `d50f1f2`. Not committed. The owner said "proceed with the plan. Approve D1 and D2, then show me the gaps later in the lab" (`DESIGN_DECISIONS.md` UX-P-07a). Each decision point R7a-a to R7a-f is built with the recommended option, for the gate to confirm.

**The live Student pages did not change (§11 step 6).** Each screen has its new loader beside the live page as `page.r7a.tsx`. Next.js reads only `page.tsx`, so it is not a route. R7a.10 renames each one to `page.tsx`. The live S1 uses `title-editor-legacy.tsx` (the old editor) until then; `title-editor.tsx` is the R7a form. The `loading.tsx` files also wait for R7a.10; the new presets show in `/lab`.

| Task | Screen | As built | IDs |
| :---- | :---- | :---- | :---- |
| D-1 | data | `defensePage().members` also goes to the Student of the thesis, only when every expected sheet is verified. The other members still get `[]`. Test: `defense.test.ts` (failed first). | FR-DEF-11, BR-11, NFR-01 |
| D-2 | data | `ClearanceRow.evidence`: the form, the document state and the last Return reason of each Coordinator item (`null` for an item from its own record). An optional copy is not evidence. Test: `clearance.test.ts` (failed first). | FR-CLR-02, NFR-01 |
| R7a.1 | S1 | `dashboard/view.tsx`: identity line, stepper and Docket ("Step x of 4", one maroon action with its sentence, "See the whole process" on the first day), residency flag, key dates card, "This milestone" task list, "Adviser and comments" (open thread count from `listThreads`, next consultation from `listBookings`, both existing). The "Outside statuses" section is gone (S1 rules). Title editor on `FormField`, `FormFeedback`, `PendingButton`; after Gate 1b a blocked "Edit title" with "The title is locked since Gate 1b." (R7a-d A, #83). | UX-030, UX-031, UX-028, BR-17, BR-18, G1 |
| R7a.2 | PROCESS | `ProcessEmptyView` in `view.tsx` (the first-day state left `page.tsx`); `/lab/screens/PROCESS?at=none`. | G2 |
| R7a.3 | S2 | `pr/[prId]/view.tsx` on `workspace`, `merge-box`, `commit-selector`, `thread-feed`; the parts that call the server come in as slots (`ready`, `viewer`, `upload`); Reply and Resolve are the existing server actions. The Student never sees Resolve. `PdfPane` takes an optional `locked` text (the lock banner, BR-07). R7a-a A: only the Student route moves; **change from the brief:** no shared loader yet, because A2 and P2 do not move in R7a. R7b extracts it. | BR-05, BR-07, BR-19, UX-030 |
| R7a.4 | S3 | `documents/view.tsx`: identity line, "This milestone · <name>", read-only rows for the Adviser's and the Coordinator's forms (no blocked Upload button), "Locked. A replacement needs a Return." (spec text), "Completed milestones" and "Advising forms · optional" closed, no header helper line. The uploader comes from the page (`renderUpload`). Return reason and History tab only with gap D-3 (lab toggle). | FR-DOC-03, BR-19, G4, UX-016, UX-020 |
| R7a.5 | S4 | `schedule/view.tsx` on the new `tabs` pattern: Consultations (next booking card, open slots on `slot-list` with `request-slot.tsx` as the row action, "My requests" on `slot-list`, the log on `consultation-log` with "Save topic" forms) and Defense date (the reason and the next step when locked, the calendar after Gate 1b, the free periods, "Propose date", TDW 07 link, the proposed date with a `pending` pill). No rule ID in the text. The 3 server actions and their field names are the same. | FR-SCH-02 to 05, FR-SCH-08, FR-DEF-01, BR-09, UX-017, UX-035, UX-039 |
| R7a.6 | S5 | `defense/[defenseId]/view.tsx`: identity line with the milestone and the date, the verdict in words with its pill (F5), a real table of members (name, designation, total in ink, Action Taken) from D-1, the Minutes, "Next steps" from `listRevisionItems` (existing), the attempt history closed. | BR-11, BR-15, F4, F5, UX-028 |
| R7a.7 | S6 | `clearance/view.tsx`: identity line, each item with its outside chip, evidence stamp (D-2) or status pill, the Return reason word for word, "Upload evidence" as a link to S3 (R7a-c A), the exit checklist, the `achieved` pill when Cleared. No verify control. | FR-CLR-01, FR-CLR-02 |
| R7a.8 | Shell | `shell-fallback.tsx`; `RoleGate` shows a static copy of the shell frame (no URL read, so it can be prerendered under Cache Components) with a loading region while it checks the role; the sidebar fallback shows the item names only, with no lock state and no links, so nothing flips from locked to open (found by `shell.spec.ts`); `RoleShell` renders the brand, the top-bar frame and the sidebar items at once, and streams the sidebar facts and the top-bar data in their own `<Suspense>`, read once per request (`cache()`). Access checks unchanged. **This is live on the branch** (it is not page markup). Measured on 2 production builds with the saved student session (2 runs each): the shell shows at 0.36 s and 0.16 s on S1 (base `d50f1f2`: 3.1 s and 1.9 s), 0.12 s and 0.11 s on S3 (base 1.5 s and 1.5 s); the full response is about 0.3 to 1 s shorter; a client navigation S1 to S4 takes 2.4 to 2.6 s in both builds (the page's own data reads). `staleTimes.dynamic`: not set (proposal for UX-P-07a: the client navigation time is the data reads, and old data on a workflow screen, such as Ready or a gate, is a risk). | issue #85, UX-D-15, NFR-01 |
| Patterns | `tabs` (new, R7a-b A), `slot-list` state `declined` (R7a-f A), `loading` presets `student-dashboard`, `documents`, `schedule`, `results`, `clearance` | `DESIGN.md` §7.4 gets the `tabs` row after the gate. | R7a-b, R7a-f, UX-D-15 |
| Lab | `/lab/screens/{S1,S2,S3,S4,S5,S6}`, `PROCESS?at=none`, `/lab/patterns/tabs`, `_mock/r7-demos.tsx`, rows in `_mock/pages.ts` (gate `UX-P-07a`). The new lab pages have a `<Suspense>` fallback (issue #85 finding 4). | — |

**Tests:** `tests/unit/screens/s1` to `s6` (31 tests), `tabs.test.ts`, `shell-streaming.test.ts`, new cases in `process`, `slot-list`, `defense` and `clearance`. Each failed first except the S1 view tests, which I wrote after the view.

**Gaps accepted and built (28 Nov 2026, owner: "Accept the data gaps"):** D-3 (S3 Return reason and History tab from `documentHistory`, `documents/history.ts`), D-5 (`docketFormLink`: TDW 07, 09 or 12 while the next action is "Choose a date"), D-4 (S2 uses `studentTracker`, no new field), D-6 (`processCounts` in `templates.ts`: PROCESS reads the template counts). They are in the `page.r7a.tsx` loaders and go live with the R7a.10 rename. `DESIGN_DECISIONS.md` UX-P-07a.

**Feedback pass 1 (28 Nov 2026, `DESIGN_DECISIONS.md` UX-P-07a):** these approved patterns changed in the preview: `tabs` (no scroll bar), `step-by-step` content on PROCESS (a numbered checklist with automatic ticks; `steps.ts` texts name the actor), `pdf-viewer` (one scroll region, pages render near the view), `loading` (`--skeleton`, deeper pulse, visible caption), `thread-feed` Reply and `gate-box` Return (inside `reveal`), and the new `reveal` pattern. **Live on the branch:** the PROCESS texts and numbers, the PDF viewer on S2, A2, P2, C4 and SV, the Return and Reply motion, and the loading look (all shared components). The PROCESS ticks show live only after R7a.10 renames `process/page.r7a.tsx` (status and the Coordinator's existing records: printed-copy receipt, outside statuses, clearance items; no manual tick, owner 28 Nov 2026).

**Known limits:** the S3 upload status line is still the old `ScanUploader` line (not on `FormFeedback`), because the live S3 uses the same component; it moves at R7a.10. The R5 lab upload mock in `/lab/screens/S2` lets a long thread line run past the edge (lab mock only; the live `CommitUploader` is different). `slot-list` rows have no place, because the slot table has no place column.

### 11.3 R7a.10 as built (30 Nov 2026)

**Branch:** `ui/r7-student`. The R7a preview is commit `4b17a7d` (owner: "commit"); `d43139a` (docs) records D-3 to D-6 as accepted. The R7a.10 changes below are commit `428f7a6`.

| Step | As built | IDs |
| :---- | :---- | :---- |
| `DESIGN.md` v0.9 | §7.4 rows: `tabs` and `reveal` (new), `slot-list` with `declined`, `loading` (the Student presets, `--skeleton`, the caption), `pdf-viewer` (the scroll region). §6.1: the 200 ms reveal timing. §12.2 and §12.5: `--skeleton`. §12.4: `--motion-reveal`. v0.8 is in `docs/stale/DESIGN_v0.8.md`. The AGENTS.md §6 row still says "Draft v0.8": AGENTS.md changes only when the owner asks (AGENTS.md §3). | UX-P-07a |
| Title lock, option A | `titleLocked` reads `submission_pr.locked_at` for the milestones of the thesis, not the first Gate 1b action. Gate 1b sets the lock at the last endorsement; the defense close or a Return clears it. The tracker's `titleEditable` uses the same function. New reason on the server and on the S1 button: "The title is locked while the manuscript is locked. It opens when the defense closes." Each change still writes a `thesis.title` audit record; a refused change writes none. Tests first (`students.test.ts`, `tracker.test.ts`, `s1-dashboard.test.ts`): locked at Gate 1b, open after the close, locked again at the next milestone, open after a Gate 1b endorsement that did not lock. The old test "refuses the edit after the first Gate 1b" is replaced, because the approved rule changed. | FR-ACC-09, BR-07, D-24 |
| Rename | `page.r7a.tsx` became `page.tsx` for S1, PROCESS, S2, S3, S4, S5, S6. `title-editor-legacy.tsx` is deleted. No Student page imports `ActionButton`, `Docket`, `MilestoneStepper`, `FlagBanner` or the old `EmptyState` now. The old files stay for R8. | — |
| §4.4 check | Every data call and server action of the old pages is kept (the new loaders only add reads). **Found:** the new S2 loader had no revision items. `PrWorkspace` shows `RevisionPanel` (FR-REV-13) after a held attempt at Proposal and Pre-Final, where the Student links a commit to each item. Restored: `listAttempts` in the S2 loader and a `revisions` slot under the workspace in `view.tsx` (test first). | FR-REV-13 |
| `loading.tsx` | One file for each Student route on its preset: S1 `student-dashboard`, S2 `workspace`, S3 `documents`, S4 `schedule`, S5 `results`, S6 `clearance`, PROCESS `process` (as before). | UX-D-15, issue #85 |
| `ScanUploader` | On the form-feedback contract: a `PendingButton` ("Uploading…", the same width) inside a form that opens the file picker, and one 2-line `FormFeedback` slot for the error or "Scan saved. It is now locked as submitted.". The advising-form copy still confirms with a toast. The 3 server actions are the same. The hidden file input left the tab order (one stop, not two). **Also on A1** (the TDW 03 upload): the same look there. | UX-011, UX-D-16, NFR-02 |
| D-3 | Built in the preview and live now: one `documentHistory` read for each record gives the Return reason and the History tab. New view test for the tab. | FR-DOC-07, FR-DOC-11 |
| D-5 | Built in the preview and live now: `docketFormLink` gives TDW 07, 09 or 12 while the next action is "Choose a date". New view test: the link shows as a plain link, and the page keeps one maroon button. | FR-DOC-01, UX-031, G1 |

**Validation:** §13 rows of 30 Nov 2026.

**Known limits:** S5 has no live check (no defense in the dev data). The S3 rows with an upload are taller by the 2-line feedback slot (UX-D-16). The live S1 shows "Your thesis", because the dev data has no title.

### 11.4 R7a.11: navigation quick fix (issues #85, #90, #92)

**Status:** planned 30 Nov 2026 (owner: "yes write them"). Built and committed 30 Nov 2026 (§11.6, `8f4877d`, `47d7db0`). Approved by the owner: "Aside from my comments, everything works as intended." Estimate: 2 h.

**When:** after the R7a.10 commit and before R7b. Build it on `ui/r7-student`. Then make `ui/r7-adviser` from the result.

**Rule:** measure first. Do not copy in the client what Next.js already does. `partialPrefetching` and each `loading.tsx` give the skeleton in production. `pnpm dev` does not prefetch, so a lag in dev is not proof of a defect.

| Step | Work | Done when |
| :---- | :---- | :---- |
| 1. Measure | Production build (`pnpm build`, `pnpm start`, port 3100), Student test session. For each sidebar item: the requests for 1 click and for 5 fast clicks, and the time from click to skeleton with a throttled network. Check that each route gets its `loading.tsx` shell before the click (the Next.js DevTools Navigation Inspector, if it is available on the build). Also (#92): the links outside the sidebar (the S1 Docket action, the queue-table row links, the commit list) and a change of `?commit=` or `?page=` in one route, where `loading.tsx` does not show again. Also (#85 "Done when"): one full load of each portal dashboard (Student, Adviser, Panel Member, Coordinator sessions): the shell shows before the notification and sidebar data. | The numbers are in §13 |
| 2. Current page (#90) | Test first. A plain click on the exact current page starts no navigation and still closes the drawer. A click with Ctrl, Cmd or Shift, and a middle click, still work. A click on a section item from a child page still navigates. Change `patterns/sidebar` only. | The test passes. The decision is in `DESIGN_DECISIONS.md`. |
| 3. Only if step 1 shows a delay | Fix the `<Suspense>` boundary that blocks. If repeated clicks still start repeated renders, or a click has no visible response, add a small pending mark with `useLinkStatus` (`next/link`) and ignore more clicks on that item. Test first (#90): 5 fast clicks on one item start one navigation, and the pending mark shows (e2e, `E2E_PORT=3100`). | Step 1 run again shows the fix. If step 1 shows no delay, record "not needed". |
| 4. Skeleton test (#92) | One Playwright test: delay the destination request, click a sidebar item, and see the skeleton before the response. No new dependency. | The test passes on the production build |
| 5. Close #85 | Record the after numbers. Check that each link to an app route uses `<Link>`. Record the lab fallback decision. | Each box of #85 is done or has a recorded reason |
| 6. Validate | `pnpm lint`, `pnpm typecheck`, the full `pnpm test`, `pnpm test:e2e` (`E2E_PORT=3100`), `pnpm build` | A §13 row is filled |

**Not in this task:** a client-side skeleton that copies `loading.tsx`, `@next/playwright`, and `staleTimes.dynamic` (owner decision, UX-P-07a). #92 proposes `instant()` from `@next/playwright`: it is a new package, so it needs a row in `DESIGN_DECISIONS.md` §4 and the owner's approval (UX-D-05). Step 4 uses plain Playwright (`page.route` with a delay) instead. Say this in #92. If production does not show the skeleton before the server answers, fix the cause first. Ask the owner before you build a client skeleton.

**Issues:** close #90 and #92 only when their "Done when" or proposed fix is true or has a recorded reason. For #92, say in the issue that `pnpm dev` behaves differently.

IDs: NFR-01, NFR-04, UX-D-15.

### 11.5 Open GitHub issues and where they go (checked 30 Nov 2026)

| Issue | Subject | Where | Note |
| :---- | :---- | :---- | :---- |
| #85 | Navigation speed and shell loading | R7a.11 step 5 | Shell streaming, `RoleGate` fallback, measurements and `staleTimes.dynamic` are done in R7a.8 (§11.1). The lab fallback and the `<Link>` check are left. |
| #90 | Repeated sidebar clicks, late skeleton | R7a.11 steps 1 to 3 | — |
| #92 | Destination skeleton at once | R7a.11 steps 1 and 4 | No `@next/playwright` (§11.4 "Not in this task") |
| #83 | Title editor, account settings, preferences | Item 1: done in R7a (R7a.1, R7a.10), except the C2 `[CONFIRM]` (does the Coordinator correct the title?), which goes to R7d (C2). Items 2 and 3: R7d or later, after the owner decides | Tick the item 1 boxes in the issue when the owner says so |
| #84 | Return on P2 | R7c | A rule question. P2 has no Return until the owner decides. |
| #86 | Signed TDW forms back to the Student | — | A rule question. No change. |
| #87 | Clearance start (UX-P-04 fact 2) | — | Deferred by the owner. PROCESS keeps `FINAL_APPROVED`. |
| #88 | `account_not_linked` shows no message | R7d with LOGIN (#89) | A 1 h bug: a silent sign-in failure. The owner can move it earlier as a hotfix, like Round H. |
| #89 | LOGIN revamp | R7d | §11 "LOGIN" note |
| #82 | Notifications open the matter | Not the retrofit | A feature change (UX-P-02). It needs the owner's answers to its open points. |
| #91 | Super Admin page | Not the retrofit | Opened by another account. A new role conflicts with BR-03 (four exclusive roles), and the password reset is FR-ACC-08. It needs an owner decision before any work. |
| #93 | Signed-out portal link: skeleton, then the sign-in forgets the link | After R7, own branch (owner, 30 Nov 2026); it can join R7d with LOGIN (#89) | Safe return path rule (OWASP open redirect) |
| #94 | Access Denied page, option A | After R7, own branch; it can join R7d | `/lab` preview first |
| #95 | "Mark read" pending state | After R7, own branch | — |
| #96 | Locked sidebar item: reason on click or tap, fuller text | After R7, own branch | `/lab` preview first; the new texts need the owner's approval |
| #97 | Portal page speed: fewer and parallel database reads | After R7, own branch | Measure first |

### 11.6 R7a.11 as built (30 Nov 2026)

**Branch:** `ui/r7-student`, on `428f7a6`. Committed as `8f4877d` and `47d7db0` (owner: "commit and push"). Approved 30 Nov 2026; #90 and #92 closed. The owner's review comments are issues #93 to #97.

**Method:** production build, `pnpm start -p 3100`, the saved sessions of `auth.setup.ts`, plain Playwright scripts outside the repository. "Skeleton" is the time from the click to the `loading.tsx` blocks (`main [aria-busy][data-page]`). "Content" is the time from the click until the blocks are gone. "Requests" counts the RSC requests that are not a prefetch. "Fast 3G" is the Chrome preset (562.5 ms latency). The Next.js DevTools Navigation Inspector is a dev-server tool, so it was not used on the build; the request log shows the prefetches instead.

| Step | Result | IDs |
| :---- | :---- | :---- |
| 1. Measure | Numbers below. No sidebar item has a late skeleton. Two gaps: a click on the current page renders the page again on the server, and a query change in one route (`?commit=`, `?thesis=`) shows no mark while it waits. | NFR-04, UX-D-15 |
| 2. Current page (#90) | `staysOnCurrentPage` in `patterns/sidebar/nav.ts`: a plain click on the exact current page (no query, no hash) cancels the navigation. A click with Ctrl, Cmd, Shift or Alt, a middle click, a hash link, a child page and a page with a query still navigate. **Change from the step (owner, 30 Nov 2026):** the drawer closed only on a path change, so it stayed open on this click before and after the sidebar change. The owner chose to edit `patterns/app-shell/nav-drawer.tsx`: a plain click on a link in the drawer closes it. Tests first: 7 unit tests (`sidebar.test.ts`) and 3 e2e tests (`shell.spec.ts`: no request for 3 clicks, Ctrl and middle click open a tab; the drawer closes with no request; C4 `?thesis=` to the list). All failed first, except the C4 test, which guards the query case. | UX-D-17, NFR-04 |
| 3. Only if step 1 shows a delay | **Not needed for the sidebar.** The skeleton shows 7 to 54 ms after each click, also on Fast 3G. The repeated clicks no longer render again after step 2: after the first click the item is the current page. The repeated-click test of #90 is the step 2 test. Not built: a pending mark with `useLinkStatus`. | — |
| 4. Skeleton test (#92) | `shell.spec.ts` "shows the destination skeleton before the server answers, for each sidebar item": `page.route` holds each navigation request for 2 s; the test clicks each open Student item and sees the blocks while the request is held. No new package. **Check that it can fail:** with the prefetches blocked (a cold cache), the skeleton shows only after the answer (2.4 s), so the assertion fails. | UX-D-15 |
| 5. #85 | See the box list below | NFR-01 |

**Numbers, before (the `428f7a6` code) and after (step 2):**

| Measure | Before | After |
| :---- | :---- | :---- |
| Full load, shell (2 runs each role) | 33 to 130 ms | 37 to 221 ms |
| Full load, top-bar data | 127 to 469 ms | 131 to 517 ms |
| Full load, sidebar facts | Student 1155 to 1689 ms, Adviser 645, Panel Member 654 to 655, Coordinator 344 to 351 | Student 1131 to 1591 ms, Adviser 649 to 670, Panel Member 647 to 660, Coordinator 354 to 355 |
| Full load on Fast 3G | All parts at 1.6 to 2.1 s: the stream ends before the CSS arrives, so the first paint shows all | Not run again (step 2 changes no server code) |
| Sidebar click to skeleton (17 items, 4 roles) | 7 to 54 ms; Fast 3G (Student) 11 to 14 ms | 8 to 14 ms; Fast 3G 9 to 14 ms |
| Sidebar click to content | Student 1.4 to 2.5 s, Panel Manuscript 2.4 s, Adviser 0.6 to 0.7 s, Coordinator 0.4 to 0.8 s (from the 5-click runs) | Student 1.2 to 2.3 s, Panel Manuscript 2.5 s, Adviser 0.3 to 0.4 s, Coordinator 0.3 to 0.55 s; Fast 3G Student 1.3 to 2.9 s |
| 5 fast clicks on one item | 5 requests on each item | **1 request** on each item |
| 1 and 5 clicks on the current page | 1 and 5 requests, no skeleton (a silent render on the server) | **0 and 0** |
| S1 Docket "Open the manuscript" | Not measured before (step 2 does not change it) | Skeleton 21 ms (Fast 3G 18 ms), content 1.6 s (2.3 s) |
| A1 and P1 queue row links | Not measured before | Skeleton 15 ms, content 0.8 s (A1) and 2.4 s (P1); Fast 3G 14 ms, 1.5 s and 2.6 s |
| C1 queue rows | — | No row link in the dev data (every count is 0) |
| C4 `?thesis=` (one route) | — | 0.53 to 0.58 s (Fast 3G 0.66 s), 1 request, **no mark while it waits** |
| P2 `?commit=` (one route) | — | 2.47 to 2.5 s (Fast 3G 2.6 s), 1 request, **no mark while it waits**. The dev Student has no commit, so S2 was not measured. |
| Cold cache (prefetch blocked) | — | Skeleton at 2.4 s, after the answer: **no response at the click** |

**#85 boxes:**

| Box | State |
| :---- | :---- |
| Stream the shell | Done in R7a.8 (§11.1) |
| `RoleGate` shell fallback | Done in R7a.8 |
| Measure the portal pages with a signed-in account, full load and client navigation, before and after | Done: R7a.8 (§11.1) and the table above |
| Measure client navigation in the browser | Done: Playwright, the table above |
| The same in a production build | Done: every number above is on the production build |
| `staleTimes.dynamic` | Decided: not set (UX-P-07a) |
| Lab `<Suspense>` fallback | The R7a lab screens have one. 9 older pattern pages (`app-shell`, `commit-selector`, `dialog`, `gate-box`, `inbox`, `kpi-strip`, `pdf-viewer`, `queue-table`, `side-sheet`) have none. **Proposal: not needed** (`DESIGN_DECISIONS.md` UX-P-07a, R7a.11 line). `/lab` is a 404 in production, it reads only the query, and its wait in `pnpm dev` is the route compile. |
| Every app-route link uses `<Link>` | Done: each `<a>` in `src/` is a hash link, a download, an outside meeting link or the skip link |
| "Done when": the shell shows before the notification and sidebar data | True for the 4 portal dashboards (table above) |

**Open for the owner:** the two "no mark" cases (a query change in one route, and a cold cache). A small pending mark with `useLinkStatus` on the clicked link covers both, with no client skeleton. Not built (owner instruction: step 3 only after a measured delay in the sidebar; no client skeleton without asking).

### 11.7 R7b preview as built (30 Nov 2026)

**Branch:** `ui/r7-adviser`, on `4b06ee1`. Not committed. The decision points R7b-a to R7b-e and the data gaps D-4b, D-7, D-8 were approved before the build (`DESIGN_DECISIONS.md` UX-P-07b); each is built with the approved option.

**The live Adviser pages did not change (§11 step 6).** Each screen has its new loader beside the live page as `page.r7b.tsx`. R7b.7 renames each one to `page.tsx`. The `loading.tsx` files also wait for R7b.7; the new presets show in `/lab`.

| Task | Screen | As built | IDs |
| :---- | :---- | :---- | :---- |
| D-4b | data | `workspaceFor().identity` adds `degreeLevel` and `committee` (name and designation of each member of the milestone's committee: the Evaluation Committee at Milestones 1 and 2, the Final Panel at 3; no declined member). Same access checks. Tests: `manuscript.test.ts` (2, failed first). | UX-030, FR-CMT-01, NFR-01 |
| D-7 | data | `AdviseeRow` adds `openComments` (one grouped count of the open threads on the advisees' current manuscripts) and `defenseDate` (the scheduled or held defense start). The next consultation comes from `listBookings` in the loader (no new data). Tests: `queues.test.ts` (2, failed first). | FR-TRK-02, NFR-01 |
| D-8 | data | **Reading of "a field on the log read":** a new read `logBook(ctx, milestoneId)` in `consultations.ts` with the access check of `listLogEntries` (no Panel Member; a reader of the thesis). One read for each milestone gives the phase (code, status), the Student name, the entries and the TDW 03 state with its template item. `listLogEntries` stays as it is for S4. Tests: `consultations.test.ts` (2, failed first). | FR-SCH-05, FR-SCH-06, NFR-01 |
| R7b-b | loader | `src/app/_lib/workspace-loader.ts` (`loadWorkspace`): the reads of the old `PrWorkspace` (`workspaceFor`, `checkTransition`, `gate1bBlock`, `gate1bLocksOnEndorse`, `gate2Block`, `threadPostBlock`, `listAttempts`) with the same role rules, as one result (`denied`, `missing`, or `ok`). A2 uses it now. **Change from the brief:** S2 is not moved onto it yet, because S2 is live and the preview changes no live page; S2 moves at R7b.7, P2 at R7c. Tests: `workspace-loader.test.ts` (3). | BR-05, BR-18, NFR-01 |
| R7b.1 | A1 | `dashboard/view.tsx` and `action-queue.tsx` (the queue on `queue-table`): oldest first; each row the Student and milestone, the request in plain words with its gate tag, the days waiting (amber with "late" after 5 days, never red), one action (a link, or the approve form or the TDW 03 uploader in the row). "Your advisees": the full stepper, the pill, two facts (open comments or the defense date; the next consultation) and the links. The advisee-limit and pacing lines on `flag` (no rule ID in the text). `FlagBanner` and the old `EmptyState` are not used. | FR-TRK-02, FR-TRK-06, FR-WFL-11, BR-17, UX-014, UX-035 |
| R7b.2 | A2 | `pr/[prId]/view.tsx` on `workspace` and `gate-box`: the identity line with the Student, the degree level and the committee (D-4b); the gate rows from the data layer's one reason (`a2Checks`): Gate 1a "The Student marked vN Ready" and "Your threads are resolved", plus "IPMO check passed" at Milestone 2; Gate 1b the Gate 1a row, the threads row, plus "Pre-Final revisions accepted" at Milestone 3. A row after the failing one says "Checked after the item above passes." (the data layer stops at the first reason, so the screen does not claim a pass). Return only at READY (the domain allows it there only), an outline button, never disabled. Own threads with the amber edge; Resolve only on own threads (BR-05). The composer has "Page (optional)". The lock text in the PDF pane and the gate box. `RevisionPanel` kept as a slot (FR-REV-13). | FR-REV-04, FR-WFL-03 to 05, BR-05, BR-07, BR-18, F3 |
| R7b.3 | A3 | `consultations/view.tsx` and `overview.tsx`: name chips with "All advisees" first (a select above 8 advisees, R7b-e); the overview on `queue-table` (phase, entries to confirm, last and next meeting, the TDW 03 stamp; the name opens the log); phase tabs (current open, earlier read only, later "Opens when the … milestone starts."); "Add to the log" (the existing draft action); the log on `consultation-log` with the recommendations in the Topics cell (§10.7); "Entries to confirm" with "Confirm entry" blocked by "The Student adds the topic first."; the TDW 03 card (stamp, "Download form", "Upload scan", the date-confirmation note). No page subtitle. One advisee: no picker and no overview. | FR-SCH-05, FR-SCH-06, BR-16, BR-18, G4, UX-021 |
| R7b.4 | A4 | `availability/view.tsx` and `parts.tsx`: requests on `queue-table` (Student, slot, agenda; Confirm and Decline, outline, one width); "My slots" on `slot-list` in two groups, Consultation and Defense availability (the pattern has no kind field), Remove on an open slot; "Publish a slot" (the one maroon action) opens the 480 px side sheet with kind, mode, meeting link, start, end and weekly repeat (R7b-c). The same 4 server actions and field names. | FR-SCH-01 to 03, FR-SCH-07, G1 |
| R7b.5 | A5 | `defense/[defenseId]/view.tsx` and `tdw10-form.tsx`: the identity line (from `workspaceFor` through the defense's PR, existing read), "My evaluation" only (no tab list: one tab), before the start "Opens at the scheduled start." with the date, the rubric sheet on `defense-form` (the existing `DefenseSheet`), read only with the `done` stamp after the verify, TDW 10 as text areas on `form-field` with the save line (R7b-d B), and at the Final no sheet but the verdict and the sheet count. | FR-DEF-05, FR-DEF-06, BR-01, BR-10, BR-15, F4 |
| Patterns | `loading` presets `advisees`, `consultations`, `availability`, `defense-day` (A2 uses `workspace`) | No other pattern changed. | UX-D-15 |
| Lab | `/lab/screens/{A1,A2,A3,A4,A5}`, `_mock/r7b-demos.tsx`, rows in `_mock/pages.ts` (gate `UX-P-07b`) | Each page has a `<Suspense>` fallback. | — |

**Known limits:** A1 has no "consultation log entries" queue item (the queue data has none; the A3 "Entries to confirm" holds them). A4 slots have no room field (the slot table has no place column, as in R7a). A5 at the Final shows the recorded verdict only: the members' totals are for the verdict seat (R6.9), and the Adviser is not that seat. The A4 answer buttons and the A3 confirm forms sit higher in their rows because of the reserved 2-line message slot (UX-D-16), as on S3. The A3 phase tab of a locked phase is a normal tab with a lock sentence (the `tabs` pattern has no locked tab state). A3 chip links in `/lab` drop the `state` query (the default state shows all advisees).

### 11.8 R7b.7 integrate: plan (1 Dec 2026)

**Status:** built 1 Dec 2026 (§11.9). UX-P-07b is approved (30 Nov 2026), #99 is in `dev` (`5674992`), and the A3 picker stays as built (1 Dec 2026). Estimate: 2 h.

**Branch:** `ui/r7b-integrate` from `origin/dev`. Commit and push only when the owner says so (AGENTS.md §2).

**§4.4 check (done while planning).** Each old data call and server action of the 5 Adviser routes is in the new loader, or the Adviser cannot reach it:

| Screen | Old page | Kept in `page.r7b.tsx` | Dropped, and why |
| :---- | :---- | :---- | :---- |
| A1 | `adviserDashboard`, `approveDataGatheringAction`, `ScanUploader` | All, plus `listBookings` (D-7) | — |
| A2 | `PrWorkspace` reads (now `loadWorkspace`), `endorseGate1a`, `endorseCommit`, `returnToStudent`, the 3 thread actions, `RevisionPanel` | All | `approveFinalAction` (Gate 2): `PrWorkspace` shows it only to a Panel Member |
| A3 | `listBookings`, `readableMilestones`, `listLogEntries`, `draftLogAction`, `confirmLogAction` | All; `logBook` replaces `listLogEntries` (D-8) | — |
| A4 | `AvailabilityPage` with consultations: `listSlots`, `listBookings`, `decideBookingAction`, `publishConsultation`, `publishDefense`, `withdrawSlotAction` | All | — |
| A5 | `DefenseDay`: `defensePage`, `saveSheetAction`, `markHeldAction`, `recordVerdictAction` | `defensePage`, `saveSheetAction`, plus `workspaceFor` (identity) | `markHeldAction` and `recordVerdictAction`: shown only to the verdict seat, and `isVerdictSeat` is false for every non-Panel Member |

P2, P3 and P4 keep `PrWorkspace`, `AvailabilityPage` and `DefenseDay` until R7c (R7b-a A). No old component is deleted (R8).

**Steps:**

| Step | Work | Done when |
| :---- | :---- | :---- |
| 1. Start | §1 session start on the new branch. Baseline: `pnpm lint`, `pnpm typecheck`, full `pnpm test`. A §13 row. | The baseline passes |
| 2. Skeleton test first | Extend the `shell.spec.ts` test "shows the destination skeleton before the server answers" to the Adviser menu items (saved Adviser session). It fails on the old `PageLoading` files only if they have no `data-page`; if it passes at once, record it as a guard. | The test exists |
| 3. Rename | `git mv` each of the 5 `page.r7b.tsx` to `page.tsx` (over the old file), then `git restore --staged` until the owner says "commit". Update the "Not a route yet" header comment of each file. | No `page.r7b.tsx` is left; `pnpm typecheck` passes |
| 4. `loading.tsx` | Each of the 5 routes on its preset with `PageLoadingBlocks`: dashboard `advisees`, pr `workspace`, consultations `consultations`, availability `availability`, defense `defense-day`. `submission/[id]` keeps `RecordLoading` (not an R7b screen). | Step 2 passes on the production build |
| 5. S2 onto the loader (R7b-b A) | `student/pr/[prId]/page.tsx` calls `loadWorkspace` in place of its own `workspaceFor`, `listAttempts`, commit and page parsing. The degree level comes from `ws.identity.degreeLevel` (D-4b), so the `studentTracker` read goes (one read less). Same view props and server actions. The S2 view tests and `workspace-loader.test.ts` cover it; add one loader case for the Student role (no gate open, `postBlock` undefined) first. | The S2 tests pass; S2 live renders as before |
| 6. Header comments | Remove the "A2 and P2 keep `PrWorkspace`" note in the S2 page and view and in `lab/screens/S2`. | — |
| 7. Validate (§4.5) | `pnpm lint`, `pnpm typecheck`, full `pnpm test`, `pnpm build`, `pnpm test:e2e` with `E2E_PORT=3100`. | A §13 row |
| 8. Live check | Production build, saved Adviser session: A1, A2, A3, A4 (and A5 if the dev data has a defense): HTTP 200, no console error, the expected text. One light shot of each that I look at. S2 with the Student session. | Results in §11.9 and §13 |
| 9. Records | §3 state, the UX-P-07b record (integrated), §11.9 "as built". Then stop for the owner. | The owner has the result |

**Not in this task:** P2, P3, P4 (R7c); deleting `PrWorkspace`, `AvailabilityPage`, `DefenseDay`, `dash.tsx` or the old `EmptyState` (R8); the reviewer notes (`adviseeLimit`, `ADVISING_LABEL`, the unused import in `manuscript.ts`, the one-time email script). The unused import is the old lint warning: remove it only if the owner says so.

**Known limit:** A5 has no live check if the dev data has no defense (as in R6.9 and the R7b preview). `/lab/screens/A5` and the A5 tests cover it.

IDs: UX-P-07b, R7b-a A, R7b-b A, D-4b, FR-REV-13, NFR-01, UX-D-15.

### 11.9 R7b.7 as built (1 Dec 2026)

**Branch:** `ui/r7b-integrate`, from `origin/dev` (`5674992`). Owner's words before the build: "yes, proceed". Committed and pushed 1 Dec 2026 (owner: "commit and push it").

| Step | As built | IDs |
| :---- | :---- | :---- |
| Pages | Each `page.r7b.tsx` replaced the `page.tsx` of A1 to A5. The "Not a route yet" and "old markup" comments are gone. | UX-P-07b |
| `loading.tsx` | A1 `advisees` (label "Loading the advisees"), A2 `workspace`, A3 `consultations`, A4 `availability`, A5 `defense-day`. New test `a-loading.test.ts` (5, failed first). `submission/[id]` keeps `RecordLoading`. | UX-D-15, issue #85 |
| S2 | `loadWorkspace` replaces its own reads. The degree level comes from `workspaceFor().identity`, so the `studentTracker` read is gone. 3 assertions added to the Student case of `workspace-loader.test.ts` (guards: they passed at once). | R7b-b A, D-4b, NFR-01 |
| e2e | The skeleton test of `shell.spec.ts` is now one function, used for the Student and the Adviser menu (the Adviser run is a guard). `portals.spec.ts` expects the heading of each role from `roles.ts`: A1 is "Advisees" (`design/screens/A1.md`), not "Dashboard". The first e2e run failed on that one test. | UX-D-15, FR-ACC-02 |
| A3 fix | **Found in the live check:** at 1280 px the overview table was 1053 px in a 990 px box and cut the TDW 03 column. "Last meeting" now shows the date with no time; the table is 990 px. Test first (failed first). | FR-SCH-05 |
| §4.4 | As the §11.8 table. Dropped on the Adviser routes only: `approveFinalAction`, `markHeldAction`, `recordVerdictAction`, which the Adviser could never use. P2, P3 and P4 are unchanged. | FR-WFL-07, FR-DEF-07 |

**Live check** (production build, port 3100, saved sessions, 1280 px, light): A1, A2, A3, A4, S1 and S2 HTTP 200, no console error, the expected text. One shot each of A1, A2, A3 (before and after the fix), A4 and S2 that I looked at.

**Known limits:** A5 has no live check (no defense in the dev data); `/lab/screens/A5` and its tests cover it. The A1 queue and the A4 requests are empty in the dev data, so no live row action was seen. The A3 overview table scrolls sideways at 800 px (822 px in 750 px). The A2 composer of the Adviser says "Upload a commit first." when no commit exists, as the old page did; the Adviser cannot upload one.

### R7b.0 Brief for R7b (new session)

Read this before you start R7b. It holds what the R7a sessions learned.

**State on 30 Nov 2026:** branch `ui/r7-student`. `4b17a7d` holds the R7a preview; `428f7a6` holds R7a.10 (§11.3). UX-P-07a is approved and integrated. `DESIGN.md` is v0.9. PR #81 is still open. Issue #84 (Return on P2), issue #86 (paper custody) and issue #87 (the PROCESS Clearance start, UX-P-04 fact 2) are open questions. Commit `d43139a` (28 Nov 2026) recorded D-3 to D-6 as accepted and built.

**Branch:** make `ui/r7-adviser` from `ui/r7-student` after R7a.11 (§11.4) is approved and committed. Commit and push only when the owner says so (AGENTS.md §2).

**Reading order for the build session:**

1. `AGENTS.md`: §2, §5, §7 (BR-01, BR-05, BR-07, BR-10, BR-15, BR-17, BR-18, BR-19), §8, §9.
2. This file: §1, §2 (the page and `view.tsx` layer rule), §3, §4, §10.7, §11 (R7.0, §11.1, §11.3, §11.4, §11.5 and this brief), §13.
3. `docs/ui-ux-audit/DESIGN_DECISIONS.md`: UX-P-05 (gate box, issue #84), UX-P-06 (`defense-form`, `verdict`), UX-P-07a.
4. `DESIGN.md` v0.9: §2, §2.1, §5.2, §5.3 (gate box), §5.4 (densities, Defense Day), §7.4, §8.3, §8.4, §8.8, §8.9, §8.10, §8.11, §10.
5. `design/screens/README.md`, then `A1.md` to `A5.md` and `P4.md` (A5 follows P4).
6. `docs/ui-ux-audit/UI_UX_AUDIT.md` §5 rows A1 to A5, and the findings named in the tasks below.

**What R1 to R7a built that R7b uses (do not rebuild a pattern):**

| Pattern or part | Where | Use in R7b |
| :---- | :---- | :---- |
| `queue-table` | `patterns/queue-table` | A1 action queue (oldest first, late in `pending` amber after 5 days), A3 overview, A4 requests |
| `stepper`, `status`, `flag` | `patterns/*` | A1 advisee rows (the full stepper, the pill); the advisee-limit and pacing flags (BR-17) |
| `identity-line` | `patterns/identity-line` | A2 region 1 (title, Student, degree level, milestone, committee) |
| `workspace`, `gate-box`, `commit-selector`, `thread-feed`, `pdf-viewer`, `reveal` | `patterns/*` | A2. `gate-box` holds the Gate 1a, Gate 1b and Gate 2 rows with the first failing reason, and Return in `reveal` |
| S2 split | `src/app/student/pr/[prId]/page.tsx`, `view.tsx` | The model for the A2 split (R7a-a A: A2 moves now, P2 in R7c) |
| `tabs` | `patterns/tabs` | A3 phase tabs (current open, earlier read only, later locked) |
| `consultation-log` | `patterns/consultation-log` | A3 log, with "Confirm entry" as the row action |
| `slot-list`, `side-sheet`, `form-field`, `date-picker` | `patterns/*` | A4 "My slots"; "Publish a slot" in the 480 px side sheet |
| `defense-form`, `verdict`, `dialog` | `patterns/*` | A5 (My evaluation only, no Verdict tab; no sheet at the Final Defense) |
| `task-list`, `blocked-action`, `empty-state`, `form-feedback`, `toast`, `loading`, `error` | `patterns/*` | Every screen |

**Today's markup (the start of the §4.4 list):**

| Screen | File | Lines | Data calls | Server actions | Users |
| :---- | :---- | :---- | :---- | :---- | :---- |
| A1 | `src/app/adviser/dashboard/page.tsx` | 149 | `getRoleState`, `adviserDashboard` (queue, advisees, `adviseeLimitFlag`) | `approveDataGatheringAction` (`dashboard/actions.ts`) through `ActionForm`; the TDW 03 upload through `ScanUploader` (`requestScan`, `confirmScan`) | Adviser |
| A2 | `src/app/adviser/pr/[prId]/page.tsx` → `src/app/_components/pr-workspace.tsx` | 8, 198 | `getRoleState`, `workspaceFor`, `checkTransition`, `gate1bBlock`, `gate1bLocksOnEndorse`, `gate2Block`, `threadPostBlock`, `listAttempts` (+ `RevisionPanel`: `listRevisionItems`) | `endorseGate1a`, `returnToStudent`, `endorseCommit`, `approveFinalAction`, `postThreadAction`, `replyAction`, `resolveAction`; `acceptItemAction` in `RevisionPanel` | A2 and P2 (P2 stays on `PrWorkspace` until R7c) |
| A3 | `src/app/adviser/consultations/page.tsx` | 108 | `getRoleState`, `listBookings`, `readableMilestones`, `listLogEntries` | `draftLogAction`, `confirmLogAction` (`_lib/schedule-actions.ts`) | Adviser |
| A4 | `src/app/adviser/availability/page.tsx` → `src/app/_components/availability-page.tsx` | 6, 87 | `getRoleState`, `listSlots`, `listBookings` (pending) | `decideBookingAction`; `SlotPublishForm`; `WithdrawButton` | A4 and P3 (`withConsultations` only on A4) |
| A5 | `src/app/adviser/defense/[defenseId]/page.tsx` → `src/app/_components/defense-day.tsx` | 7, 163 | `getRoleState`, `defensePage` | `saveSheetAction`, `markHeldAction`, `recordVerdictAction` (`_lib/defense-actions.ts`) | A5 and P4 |
| Loading | `adviser/*/loading.tsx` | 1 each | — | — | A1 `dashboard` preset; A3, A4 `queue`; A2, A5, SV `record` |

**Tasks.** Each screen task follows §11 steps 1 to 4. Write the test first and see it fail. `page.tsx` keeps the role check, the data calls and the server actions; `view.tsx` composes patterns only and imports nothing from `src/server/` except types. The live page keeps its old markup until UX-P-07b passes (new loaders as `page.r7b.tsx`, as in R7a).

| Task | Screen | Test first (First-day text and one rule) | Also | Done when |
| :---- | :---- | :---- | :---- | :---- |
| R7b.1 | A1 | First day: "No requests are waiting. Requests appear here when an advisee marks a version Ready." and "No advisees yet. The Coordinator assigns advisees when they make a Student account." (UX-035: today "Nothing waits for you."). Rule: a late item is amber (`pending`), never red; a flag never blocks (BR-17). | The queue on `queue-table` with one action for each row and the gate tag; the advisee rows with the full stepper, the pill and two facts (data gap D-7); "Approve data gathering" after CERTIFIED (FR-WFL-11); the TDW 03 upload row; the advisee-limit flag on `flag` (FR-TRK-06); `FlagBanner` and the old `EmptyState` out (UX-014). | The test passes; `/lab/screens/A1` shows first day and working, light and dark |
| R7b.2 | A2 | First day: "Waiting for the Student to mark a version Ready." with the gate button blocked by that reason. Rule: the Adviser resolves only own threads (BR-05); Return is an outline button and always available (F3, FR-WFL-05). | Split per R7a-a A: a shared workspace loader for A2 and P2 (§11.1 R7a.3 deferred it to R7b), an A2 `view.tsx` on `workspace` and `gate-box`; the identity line with degree level and committee (data gap D-4b); the own open threads with an amber edge; the "Page" field in the composer (FR-REV-04); the lock banner (BR-07); the Milestone 3 Gate 1b row "Pre-Final revisions accepted"; `RevisionPanel` kept (FR-REV-13, the §11.3 lesson); IPMO PASSED as a Gate 1a row at Milestone 2. P2 still renders through `PrWorkspace`. | The test passes; `/lab/screens/A2` shows no Ready commit, conditions not met, all met and locked; P2 renders as before |
| R7b.3 | A3 | First day: "No consultations yet. Entries appear here after each booked consultation.". Rule: an entry needs the Student's topic before "Confirm entry" (blocked with "The Student adds the topic first."). | Name chips and the overview on `queue-table` (more than one advisee only); the phase tabs; the log on `consultation-log`; the recommendations of a confirmed entry in the Topics cell (§10.7, for the owner); the TDW 03 card (stamp, "Download form", "Upload scan") with the date-confirmation note; no page subtitle (G4); "PHT", not "PST" (UX-021). | The test passes; `/lab/screens/A3` shows one advisee, all advisees and first day |
| R7b.4 | A4 | First day: "No requests. Advisees request a consultation from your open slots." and "No slots yet. Publish a slot so advisees can book.". Rule: "Publish a slot" is the one maroon action; Confirm and Decline have the same width. | Requests on `queue-table`; "My slots" on `slot-list` (UX-039 fixed in R6); "Publish a slot" in the 480 px side sheet; the meeting link only to the Adviser and the booked Student (FR-SCH-03). The shared `AvailabilityPage` also serves P3: move only the Adviser path (decision R7b-a A). | The test passes; `/lab/screens/A4` shows first day, requests and slots |
| R7b.5 | A5 | Before the start: "Opens at the scheduled start." (BR-10). Rule: no Verdict tab for the Adviser; no sheet at the Final Defense (FR-DEF-06); scores are ink numbers (F4). | `defense-form` for the sheet ("Saved. Sign the paper sheet.", BR-01); read only with a `done` stamp after the Coordinator verifies; TDW 10 on a comments pattern (§10.7, decision R7b-d); `DefenseDay` also serves P4: move only the Adviser path (decision R7b-a A). | The test passes; `/lab/screens/A5` shows before the start, open, verified and Final |
| R7b.6 | Validate and show | — | §4.5 checks (full `pnpm test`, never part). Text checks of every `/lab/screens/A*` page, then single shots that you look at (no batch). A keyboard walk of the A1 queue, the A2 gate box and Return, the A3 tabs, the A4 side sheet and the A5 stepper. Then §4.2: the gate message with R7b-a to R7b-e and the data gaps. Stop. | The owner has the gate message |
| R7b.7 | Integrate (after "R7b approved" only) | — | §4.4 list first (this table is its start). Rename each `page.r7b.tsx`; compose each `loading.tsx` from a preset (new Adviser presets as needed); approved data additions with their tests first. Validate (§4.5) with `pnpm test:e2e` on the production build. Live check of the Adviser screens (text checks, one shot each). | §3, §13, the UX-P-07b record are updated |

**Data gaps.** Each item is a read-only addition after the same access checks, with tests. Each needs the owner's approval. Do not add any of them before the approval. **Approved 30 Nov 2026** (the recommended option of each, `DESIGN_DECISIONS.md` UX-P-07b): D-4b a field on `workspaceFor().identity`; D-7 the next consultation from `listBookings` and 2 fields on `AdviseeRow`; D-8 fields on the log read.

| ID | Screen | Need | Existing source | Gap |
| :---- | :---- | :---- | :---- | :---- |
| D-4b | A2 (and P2 in R7c) | Degree level and committee in the identity line | `workspaceFor().identity` (title, Student name). D-4 was accepted on 28 Nov 2026 for S2 with no change (S2 reads `studentTracker`, which is Student-only). | A field on `workspaceFor().identity` (degree level, committee names), with the access check it has now. |
| D-7 | A1 | The two facts of each advisee row: open comments and the next consultation; the defense date after it is set | `adviserDashboard().advisees` (`AdviseeRow`: status, target date, pacing flag, `attemptId`); `listBookings` (the Adviser's own bookings, existing) | The next consultation can come from `listBookings` with no new data. The open-comment count and the defense date need fields on `AdviseeRow`, or one `listThreads` read for each advisee (many reads). |
| D-8 | A3 | The TDW 03 state for each advisee in the overview, and the phase of each entry | `listLogEntries` (by milestone), `readableMilestones` | Option with no data: `deliverables` for each advisee milestone (existing, many reads). Option: a field on the log read. |

**Decision points for UX-P-07b (each with 2 or 3 options and a recommendation).** Approved before the build on 30 Nov 2026 (owner: "yes" to the brief and its recommended options): R7b-a A, R7b-b A, R7b-c A, R7b-d B, R7b-e A. The gate shows each built choice again.

| ID | Question | Options | Recommended |
| :---- | :---- | :---- | :---- |
| R7b-a | `DefenseDay` (A5, P4) and `AvailabilityPage` (A4, P3) are shared like `PrWorkspace`. | A: as R7a-a, only the Adviser route moves now; P3 and P4 move at UX-P-07c. B: both roles move at R7b.7. | A. Each gate approves its own role's screens. |
| R7b-b | Where does the shared workspace loader live? | A: `src/app/_lib/workspace-loader.ts`, called by S2, A2 (now) and P2 (R7c); each role keeps its own `view.tsx`. B: no shared loader; each route has its own loader. | A. One place for the gate reads (`checkTransition`, `gate1bBlock`, `gate2Block`), so A2 and P2 cannot drift. |
| R7b-c | A4 "Publish a slot": the old `SlotPublishForm` is inline. | A: move it into the 480 px side sheet (the spec). B: keep it inline under "My slots". | A |
| R7b-d | TDW 10 (comments only, no scores) on A5 | A: a `defense-form` variant with one comments field and the same save line. B: a plain `form-field` text area with `form-feedback`. | B. It has no scores, and it needs no new pattern state. |
| R7b-e | The A3 picker: name chips or a select | A: name chips (the spec). B: a select when there are more than 8 advisees. | A, with B as the fallback above 8 advisees |

**Carried items:** the A3 recommendations in the Topics cell (§10.7), TDW 10 (R7b-d), the shared workspace loader (R7b-b), issue #84 stays a rule question (no Return on P2 for now), `score-sheet.tsx` removal (R8).

**Environment facts:** the R7.0 and R7.1 lists, plus: `git mv` stages the change, so unstage it (`git restore --staged`) until the owner says "commit". In Git Bash, a route argument such as `/student/dashboard` becomes a Windows path; set `MSYS_NO_PATHCONV=1` and pass Windows paths (`C:/...`) to node scripts. `scripts/agents.sh` has no `status` option: an unknown argument makes the worktrees.

### 11.10 R7c preview as built (1 Dec 2026)

**Branch:** `ui/r7c-panel`, from `ui/r7b-integrate` (`662a23d`). Committed and pushed 1 Dec 2026 as `da3b5be` (owner: "commit and push"). **Approved 1 Dec 2026** (UX-P-07c, owner: "Approve the adviser and panel screen"), with the 5 points below as built. The live Panel pages did not change: each new loader is `page.r7c.tsx` beside the live page.

| Task | As built | IDs |
| :---- | :---- | :---- |
| D-10 A | `panelDashboard`: the open attempt, else the last closed one; `defense.status` is new. Tests: `queues.test.ts` (2 new, 1 changed; failed first). | UX-028, NFR-01 |
| D-11 A | `defensePage` adds `identity` (title, Student, degree level) and `isSubstitute`, after the `loadAttempt` access check. Tests: `defense.test.ts` (2, failed first). | NFR-01, BR-21 |
| R7c-c A | `src/app/_components/defense-sheet/` holds `rubric-sheet.tsx`, `tdw10-form.tsx` and `MySheet` (the sheet switch from the A5 view). A5 imports it. | FR-DEF-05, FR-DEF-06 |
| R7c-b A | `src/app/_components/review-view.tsx` (was the A2 view; `role` prop, Gate 2, the Final Panel banner, the closed comment window) and `src/app/_components/availability/` (was the A4 view and parts; `role` prop, no requests and no kind field for the Panel Member). A2 and A4 pages, lab pages and tests import them. | FR-WFL-07, FR-REV-15, FR-SCH-07 |
| R7c.1 | P1 `panel/dashboard/view.tsx` and `queue.tsx`: the queue ordered by defense date, then name (D-9 B); the rows with the locked pill ("Locked until the appointment form and your NDA are recorded.") or the ended pill, the held date (D-10). Test `p1-dashboard.test.ts`. | FR-TRK-03, BR-08, BR-21 |
| R7c.2 | P2 on the shared review view, role `panel_member`: Gate 1b, Gate 2, no Return (issue #84), the banner before the Final Defense starts. Test `p2-review.test.ts`. | FR-WFL-04, FR-WFL-07, BR-05, BR-20 |
| R7c.3 | P3 on the shared availability view: defense slots only, "Publish a slot" with no kind field. Test `p3-availability.test.ts`. | FR-SCH-07, G1 |
| R7c.4 | P4 `panel/defense/[defenseId]/view.tsx`: tabs (My evaluation, Manuscript and comments at the Final, Verdict for the seat), the shared sheet, `verdict`, "Mark the defense held", the substitute banner. Test `p4-defense-day.test.ts`. | FR-DEF-05 to 07, BR-17, F4 |
| Lab | `/lab/screens/{P1,P2,P3,P4}`, `_mock/r7c-demos.tsx`, rows in `_mock/pages.ts` (gate UX-P-07c). | — |
| Fix | **Found in the smoke check:** the shared review view passed a plain function to the client gate box, so P2 (and the live A2 with no gate open) failed to render on the server. It now passes one of the page's server actions. Test first (3 cases failed first). | NFR-01 |

**Validation:** §13 row of 1 Dec 2026. Text checks of 17 `/lab/screens/P*` states; keyboard walk 17 of 17; P1 queue fits at 1019, 1280 and 1440 px; shots of P1, P2, P3 (with the side sheet) and P4 that I looked at. Smoke check of the 4 loaders with the saved Panel session through temporary routes (deleted): P1, P2, P3, P4 render with real data (P4: a closed Pre-Final defense, verified sheet).

**For the owner to check at the gate:** (1) P2 with no gate open shows the blocked "Endorse and lock manuscript" with "No gate is open for you now." (the brief said no button; the gate box always shows its button). (2) The P4 verdict reason is the data layer's "The verdict is for the defense date or later.", not the spec's "Allowed on or after the defense date.". (3) P1 has no Gate 2 queue item: `panelDashboard` gives none (the old page had none). (4) A closed comment window on P2 shows "The comment window is closed." and the data layer's reason. (5) P1 with ended access shows no manuscript button; the pill gives the reason once.

**Known limits:** R7c-d (a fake defense in the dev data) is not done; it is for R7c.6. The P2 PDF does not load in the dev data (the known demo commit with no file).

### 11.11 R7c.6 integrate: plan (1 Dec 2026)

**Status:** built 2 Dec 2026 (§11.12). UX-P-07c is approved (1 Dec 2026). Branch `ui/r7c-panel` (preview `da3b5be`). The 2 approval edits in this file and `DESIGN_DECISIONS.md` go into the R7c.6 commit. Commit and push only when the owner says so (AGENTS.md §2). PR #81 is closed; R7b reached `dev` through #99.

**§4.4 check.** Each old data call and server action of the 4 Panel routes is in the new loader, or the Panel Member cannot reach it:

| Screen | Old page | Kept in `page.r7c.tsx` | Dropped, and why |
| :---- | :---- | :---- | :---- |
| P1 | `getRoleState`, `panelDashboard`; links to P2 and P4; no server action | All, plus the D-10 field (the last closed defense) | — |
| P2 | `PrWorkspace` reads (now `loadWorkspace`), `endorseCommit` (Gate 1b), `approveFinalAction` (Gate 2), `postThreadAction`, `replyAction`, `resolveAction`, `RevisionPanel` (`acceptItemAction`), the BR-08 access-denied text | All | `CommitUploader`, `ReadyButton`, Gate 1a and `ReturnForm`: `PrWorkspace` shows them only to the Student or the Adviser |
| P3 | `AvailabilityPage` with `withConsultations={false}`: `listSlots`, `publishDefense` (`SlotPublishForm`), `withdrawSlotAction` | All | `listBookings`, `decideBookingAction`: not read when `withConsultations` is false |
| P4 | `DefenseDay`: `defensePage`, `saveSheetAction`, `recordVerdictAction` and `markHeldAction` (verdict seat only) | All, plus the D-11 fields (identity, `isSubstitute`) | — |

**Steps:**

| Step | Work | Done when |
| :---- | :---- | :---- |
| 1. Start | §1 session start. Baseline: `pnpm lint`, `pnpm typecheck`, full `pnpm test` (also the first full run after the review-view fix in `da3b5be`). A §13 row. | The baseline passes |
| 2. Tests first | `shell.spec.ts`: the skeleton test runs on the Panel Member menu too (saved Panel session). New `p-loading.test.ts` (like `a-loading.test.ts`): each Panel route uses the preset of its screen. `roles.ts`: the Panel home heading is "Assignments" (`portals.spec.ts`). `form-contract.test.ts`: the Record verdict check reads the P4 page and view, not `defense-day.tsx`. | The unit tests fail on the old files |
| 3. Rename | `git mv` each of the 4 `page.r7c.tsx` to `page.tsx` (over the old file), then `git restore --staged` until the owner says "commit". Remove the "Not a route yet" comments. | No `page.r7c.tsx` is left; `pnpm typecheck` passes |
| 4. `loading.tsx` | P1 `advisees` ("Loading the assignments"), P2 `workspace`, P3 `availability`, P4 `defense-day`. `submission/[id]` keeps `RecordLoading` (not an R7c screen). | Step 2 passes |
| 5. R7c-d | `scripts/seed-dev.mjs`: one fake Proposal defense today, for a new fake Student. The Adviser is the account of `adviser@example.test`; the Panel session's account is the Lead Panel Member (verdict seat). Fake data only, idempotent, and no row in an append-only table. The owner is told before it runs (it writes to the Neon dev branch). | The P4 and A5 pages of the new defense render live |
| 6. R7c-e | Delete `PrWorkspace`, `AvailabilityPage`, `DefenseDay`, `SlotPublishForm`, and each part that only they import, when no file imports them. Update the comments that name them. | `pnpm typecheck` and the full `pnpm test` pass |
| 7. Validate (§4.5) | `pnpm lint`, `pnpm typecheck`, full `pnpm test`, `pnpm test:e2e` with `E2E_PORT=3100` (it builds). | A §13 row |
| 8. Live check | Production build, saved Panel session: P1 to P4 HTTP 200, no console error, the expected text. One shot of each that I look at. A5 with the Adviser session on the new defense. | Results in §11.12 and §13 |
| 9. Records | §3 state, §13, §11.12 "as built", the UX-P-07c record. Then stop for the owner. | The owner has the result |

**Not in this task:** the old components that other routes still use (R8); issue #84; the reviewer notes from #99.

IDs: UX-P-07c, R7c-d A, R7c-e A, UX-D-15, FR-WFL-07, FR-DEF-07, NFR-01.

### 11.12 R7c.6 as built (2 Dec 2026)

**Branch:** `ui/r7c-panel`, on `da3b5be`. Owner's words before the build: the R7c.6 request of 1 Dec 2026; before the seed run: "proceed". Not committed: the renames and deletions are unstaged until the owner says "commit".

| Step | As built | IDs |
| :---- | :---- | :---- |
| Pages | Each `page.r7c.tsx` replaced the `page.tsx` of P1 to P4. The "Not a route yet" comments are gone. §4.4 as the §11.11 table: nothing the Panel Member could use is dropped. | UX-P-07c |
| `loading.tsx` | P1 `advisees` ("Loading the assignments"), P2 `workspace`, P3 `availability`, P4 `defense-day`. New test `p-loading.test.ts` (5, failed first). `submission/[id]` keeps `RecordLoading`. | UX-D-15, issue #85 |
| e2e | `shell.spec.ts`: the skeleton test runs on the Panel Member menu too (a guard: not run against the old loading files). `roles.ts`: the Panel home heading is "Assignments". | UX-D-15, FR-ACC-02 |
| R7c-d | `scripts/seed-dev.mjs` step 3: "Fake Defense Student" and one Proposal defense today (attempt `fb6bcb0a-…`), Adviser = the account of `adviser@example.test`, Lead Panel Member = the account of `panel@example.test`, verified TDW 06 and 2 TDW 05. No append-only row; skipped when the thesis exists. Run on 2 Dec 2026 on the Neon dev branch. **Also fixed:** the seed sign-ins are linked to app accounts with other addresses (an earlier test run), so the old upsert failed on the unique sign-in link; `upsertAppUser` now keeps such an account. | R7c-d A, FR-DEF-05 to 07 |
| R7c-e | Deleted `pr-workspace.tsx`, `availability-page.tsx`, `defense-day.tsx`, `slot-publish-form.tsx`, and `_components/slot-list.tsx` (`WithdrawButton`, used only by `AvailabilityPage`). Every other part they used has another importer. `form-contract.test.ts` checks the Record verdict wiring in the P4 page and view (failed first). 10 comments that named the old parts are updated. | R7c-e A, FR-DEF-07 |

**Live check** (production build, port 3200, saved sessions, 1280 px, light): P1, P2, P3, P4 (open defense and the closed Pre-Final) and A5 HTTP 200 with the expected text. One shot each that I looked at, and the P4 Verdict tab. No console error, except P2: the known demo commit with no stored file (on port 3200 the storage refuses the origin, so the browser reports CORS); the page shows its load error and "Try again". P4 open defense: the sheet with Save blocked by "Choose the Action Taken first."; the Verdict tab with the 3 members, the flag "3 sheets are not saved yet." (no block), Record verdict open, "Mark the defense held" blocked with "Record the verdict first.". Port 3100 held another workspace's server, so the live check used 3200 (the e2e run before it used its own server on 3100).

**Found, fixed 3 Dec 2026:** A5 on the seeded defense shows "Thesis title not set" and no Student name: A5 reads the identity through `workspaceFor` and the defense's Submission PR, and the seed has no Submission PR. A real defense always has one. P4 reads `defensePage().identity` (D-11 A) and shows the title. Fix (owner: "Proceed with the fix"): A5 reads `defensePage().identity` and no longer calls `workspaceFor`. One read less, and the sheet no longer depends on manuscript access (BR-21). Test first: `a5-defense-day.test.ts` "A5 page identity" (2 tests failed, then passed). Live (3 Dec 2026, production build, port 3200): A5 on the seeded defense shows "Fake Thesis for the Defense Day Check" and "Fake Defense Student · Master's", HTTP 200, no console error.

**Found (old code):** with the saved e2e sessions from 1 Dec 2026, A5 and P1 failed with "This page couldn't load" (React #441). New sessions (`playwright test --project=setup`) fixed the check. The owner put the fix into R7d as task R7d.2 (3 Dec 2026, §11, "Notes that the specs do not settle").

**Known limits:** no live save, verdict or "held" action was run (it would change the dev data). The P1 queue width was not measured again (R7c.5 measured it at 1019, 1280 and 1440 px).

### R7c.0 Brief for R7c (new session)

**Status:** written and approved 1 Dec 2026 (owner: "yes, approve with the recommended option"): R7c-a to R7c-e A; D-9 B, D-10 A, D-11 A (`DESIGN_DECISIONS.md` UX-P-07c). Read this before you start R7c. It holds what the R7a and R7b sessions learned.

**State on 1 Dec 2026:** R7b is integrated and pushed on `ui/r7b-integrate` (`662a23d`, §11.9). It has no pull request yet. UX-P-07b is approved and integrated. Issue #84 (Return on P2) is still a rule question: P2 has no Return (owner decision, 26 Nov 2026).

**Branch:** make `ui/r7c-panel` from `origin/dev` after the R7b.7 pull request merges. If it is not merged when R7c starts, make the branch from `ui/r7b-integrate`. Commit and push only when the owner says so (AGENTS.md §2).

**Reading order for the build session:**

1. `AGENTS.md`: §2, §5, §7 (BR-01, BR-05, BR-07, BR-08, BR-10, BR-15, BR-17, BR-18, BR-20, BR-21), §8, §9.
2. This file: §1, §2, §3, §4, §11 (R7.0, §11.7, §11.8, §11.9 and this brief), §13.
3. `docs/ui-ux-audit/DESIGN_DECISIONS.md`: UX-P-05, UX-P-06, UX-P-07b.
4. `DESIGN.md` v0.9: §5.3 (gate box), §5.4 (Defense Day density), §7.4, §8.4, §10.
5. `design/screens/README.md`, then `P1.md` to `P4.md`, and `A1.md`, `A2.md`, `A4.md`, `A5.md` (the P screens say "Same as" the A screens).
6. `docs/ui-ux-audit/UI_UX_AUDIT.md` §5 rows P1 to P4: UX-009 (P2 crash, fixed in Round H), UX-021, UX-022, UX-023, UX-025, UX-028, UX-008.

**What R7b built that R7c reuses (do not rebuild):**

| Part | Where | Use in R7c |
| :---- | :---- | :---- |
| `loadWorkspace` | `src/app/_lib/workspace-loader.ts` | P2. It already returns the Panel Member's Gate 1b, Gate 2 and post block. |
| A2 view | `src/app/adviser/pr/[prId]/view.tsx` | P2, if R7c-b is A |
| A4 view and `PublishSlot` | `src/app/adviser/availability/view.tsx`, `parts.tsx` | P3, if R7c-b is A |
| A5 sheet parts | `src/app/adviser/defense/[defenseId]/rubric-sheet.tsx`, `tdw10-form.tsx` | P4 (R7c-c) |
| `verdict`, `tabs`, `flag`, `queue-table`, `identity-line`, `status`, `defense-form`, `dialog` | `src/components/patterns/*` | P1, P4 |
| Loading presets | `patterns/loading` | P1 `advisees` shape or a new `assignments` preset, P2 `workspace`, P3 `availability`, P4 `defense-day` |

**Today's markup (the start of the §4.4 list):**

| Screen | File | Lines | Data calls | Server actions | Notes |
| :---- | :---- | :---- | :---- | :---- | :---- |
| P1 | `src/app/panel/dashboard/page.tsx` | 105 | `getRoleState`, `panelDashboard` (designation, substitute, access with reason, action required, defense date and room, attempt id) | None | Old `EmptyState`, `dash.tsx` table, `lucide-react` lock |
| P2 | `panel/pr/[prId]/page.tsx` → `PrWorkspace` | 8, 198 | The `PrWorkspace` reads (now in `loadWorkspace`) | `endorseCommit` (Gate 1b), `approveFinalAction` (Gate 2), `postThreadAction`, `replyAction`, `resolveAction`; `acceptItemAction` in `RevisionPanel` | The access-denied text names the appointment form and the NDA (BR-08): keep it |
| P3 | `panel/availability/page.tsx` → `AvailabilityPage` | 6, 87 | `listSlots` | `publishDefense` (`SlotPublishForm`), `withdrawSlotAction` (`WithdrawButton`) | No requests (`withConsultations={false}`) |
| P4 | `panel/defense/[defenseId]/page.tsx` → `DefenseDay` | 7, 163 | `defensePage` | `saveSheetAction`, `recordVerdictAction`, `markHeldAction` | **The verdict seat keeps "Record verdict" and "Mark the defense held".** `form-contract.test.ts` reads `defense-day.tsx` for the verdict rule: move that check to the P4 file. |
| Loading | `panel/*/loading.tsx` | 1 each | — | — | P1 `dashboard`, P3 `queue`, P2 and P4 `record` |

**Tasks.** Each screen task follows §11 steps 1 to 4. Write the test first and see it fail. `page.tsx` keeps the role check, the data calls and the server actions. `view.tsx` composes patterns only. The live page keeps its old markup until UX-P-07c passes (new loaders as `page.r7c.tsx`).

| Task | Screen | Test first (First-day text and one rule) | Also | Done when |
| :---- | :---- | :---- | :---- | :---- |
| R7c.1 | P1 | First day: "No assignments yet. The Coordinator appoints Panel Members after Gate 1a." Rule: access locked shows a `locked` pill with "Locked until the appointment form and your NDA are recorded." and the manuscript link blocked with that reason (BR-08). | The queue on `queue-table` (Gate 1b, Gate 2, sheet, verdict; one action each; ordering per D-9); one row for each assignment: milestone, designation (and "Substitute"), access status, the defense date once set (UX-028: also after the defense is held, D-10); "PHT" (UX-021). | The test passes; `/lab/screens/P1` shows first day, locked and working |
| R7c.2 | P2 | First day (no Gate 1b open yet): "No gate is open for you now." and no gate button. Rule: no Return (issue #84); a Panel Member resolves only own threads (BR-05). | Split per R7c-b; P2 on `loadWorkspace`; Gate 1b and, at Milestone 3, Gate 2 in the gate box (`approveFinalAction`); the Final Panel banner before the start: "The Final Panel reads only until the defense starts." (FR-REV-15); Defense Day threads from the start until Gate 2 (BR-20); "The comment window is closed." in place of the composer when the window is closed; `RevisionPanel` kept (FR-REV-13). | The test passes; `/lab/screens/P2` shows Gate 1b, Gate 2, the Final Panel before the start and the closed window |
| R7c.3 | P3 | First day: "No slots yet. Publish your defense availability so the Coordinator can set dates." Rule: no requests and no kind field (defense only). | "Publish a slot" in the 480 px side sheet (R7b-c A) with the kind fixed to defense; `slot-list` with Remove on an open slot; no page subtitle (G4). | The test passes; `/lab/screens/P3` shows first day and slots |
| R7c.4 | P4 | Before the start: "Opens at the scheduled start." (BR-10). Rule: the Verdict tab shows only to the verdict seat (Lead Panel Member at Proposal and Pre-Final, Panel Chair at the Final); the verdict control before the date is blocked with "Allowed on or after the defense date." | Tabs per R7c-a: My evaluation, Manuscript and comments (Final only, a link to P2), Verdict; the sheet on the shared parts (R7c-c), with the A5 rules: Save blocked until an Action Taken and every score (UX-P-07b), the save confirm; the verdict on `verdict` (30 s refresh, Refresh button, "Updated hh:mm"); the missing-sheet flag "1 sheet is not saved yet." and the Action Taken flag on a member's row (BR-17, never a block); "Mark the defense held" for the verdict seat; the substitute banner (D-11); 48 px targets (UX-025); a vague reason such as "This status change is not allowed." is replaced by the data layer's own reason where one exists (UX-008). | The test passes; `/lab/screens/P4` shows before the start, member open, verdict seat before the date and open, verified, and the Final |
| R7c.5 | Validate and show | — | §4.5 checks (full `pnpm test`, never part). Text checks of every `/lab/screens/P*` page, then single shots that I look at (no batch). A keyboard walk of the P1 queue, the P2 gate box, the P3 side sheet, the P4 tabs, steppers and verdict dialog. Then §4.2: the gate message with R7c-a to R7c-e and the data gaps. Stop. | The owner has the gate message |
| R7c.6 | Integrate (after "R7c approved" only) | — | §4.4 list first (this table is its start). Rename each `page.r7c.tsx`; each `loading.tsx` on a preset (extend the `shell.spec.ts` skeleton test to the Panel menu, test first); approved data additions with their tests first; per R7c-e, delete `PrWorkspace`, `AvailabilityPage`, `DefenseDay`, `SlotPublishForm` when no page uses them. Validate (§4.5) with `pnpm test:e2e` on the production build. Live check of the Panel screens (text checks, one shot each). | §3, §13 and the UX-P-07c record are updated |

**Data gaps.** Each item is a read-only addition after the same access checks, with tests. Each needs the owner's approval. Do not add any of them before the approval.

| ID | Screen | Need | Existing source | Gap and recommendation |
| :---- | :---- | :---- | :---- | :---- |
| D-9 | P1 | "Same structure as A1": an action queue, oldest first, with the days waiting | `panelDashboard()` gives `actionRequired` (one sentence) and the defense date, but no "since" date | A: a `since` field on each assignment with an action (the event that started it: Gate 1b open, the defense start, the close). B: no age column; order the queue by the defense date, then the Student name. **Recommended: B.** A Panel Member has few items, and B needs no new data. |
| D-10 | P1 | The defense date after the defense is held or closed (UX-028: today "Not scheduled" after the close) | `panelDashboard()` reads only scheduled or held attempts | A: also read the last closed attempt and show "Held on …". B: keep as is. **Recommended: A**, one more condition in the same read. |
| D-11 | P4 | The identity line (title, Student, degree level) and the substitute banner | A5 reads `workspaceFor` through the defense's Submission PR. `defensePage` has no `isSubstitute`. A Panel Member whose access ended (BR-21) gets `AccessDeniedError` from `workspaceFor`. | A: add `identity` (title, Student, degree level) and `isSubstitute` to `defensePage`, after its own access check. B: use `workspaceFor` as on A5, with a fallback line when it refuses, and no substitute banner. **Recommended: A.** One read, and the page does not depend on manuscript access. |

**Decision points for UX-P-07c (each with 2 or 3 options and a recommendation).**

| ID | Question | Options | Recommended |
| :---- | :---- | :---- | :---- |
| R7c-a | P4 layout: the spec has 3 tabs; today the sheet and the verdict are 2 sections on one page | A: `tabs` (My evaluation, Manuscript and comments at the Final, Verdict for the seat). B: one page with 2 sections, as today. | A. The spec, and the verdict seat sees the verdict only when they open it (the verdict loads the saved sheets on open). |
| R7c-b | P2 and P3 are "Same as A2" and "Same as A4" | A: one view for each pair. Move the A2 view and the A4 view to `src/app/_components/` with role props (gate kinds, Return only for the Adviser, requests only for the Adviser, publish kinds). B: own `view.tsx` for P2 and P3 (R7a-a A), copying the A2 and A4 markup. | A. Less code, and the pairs cannot drift. The A2 and A4 tests guard the Adviser screens. Cost: the approved A2 and A4 files change. |
| R7c-c | Where the shared sheet parts live (A5 and P4) | A: move `rubric-sheet.tsx` and `tdw10-form.tsx` to `src/app/_components/defense-sheet/`; A5 and P4 import them. B: P4 imports them from the Adviser route folder. | A. A route folder should not serve another route. |
| R7c-d | Test data for the P4 live check (the dev data has no defense) | A: add one defense today to `scripts/seed-dev.mjs` (fake data only; it writes to the Neon dev branch). B: no live check; `/lab` and the tests only, as on A5. | A. P4 records the verdict and marks the defense held, so it is the riskiest screen. It also lets A5 have its first live check. |
| R7c-e | After R7c no page uses `PrWorkspace`, `AvailabilityPage`, `DefenseDay` or `SlotPublishForm` | A: delete them at R7c.6. B: keep them until R8. | A. They are dead code after R7c.6, and the R8 list gets shorter. |

**Carried items:** issue #84 stays a rule question (no Return on P2); the old components that other routes still use stay until R8; the reviewer notes from #99 (`adviseeLimit`, `ADVISING_LABEL`, the unused import in `manuscript.ts`, the one-time email script) are not in R7c.

**Environment facts:** the R7.0, R7.1 and R7b.0 lists, plus: the project denies `git config core.hooksPath` (also as a read), so do not put it in a commit command. The dev data has one Adviser with 2 advisees, no defense and no pending request. The A3 overview table was too wide at 1280 px with real data: measure each new table at 1019, 1280 and 1440 px on the production build.

### 11.13 R7d.2 to R7d.5 as built (3 Dec 2026)

**Status:** built on `ui/r7d-coordinator`, not committed. Tests first: each new test failed before its fix (R7d.3 and R7d.4 also against the old code).

| Task | Change | Tests |
| :---- | :---- | :---- |
| R7d.2 with #93 (R7d-d A) | `src/proxy.ts` runs on `/auth/after-sign-in` and the 4 portals. A portal request with no session cookie gets 307 to `/login?next=<path and query>` before any render. A request with a session cookie goes through the Neon Auth middleware, which refreshes the session and sets its cookies on the response, so a page render never sets a cookie. New `src/lib/safe-next.ts` (OWASP rules: one leading `/`, no `//`, no backslash, no control character, no scheme, decoded and parsed value unchanged, inside the user's own portal). `afterSignInPath(user, next)`; the email form sends `next` (read with `useSyncExternalStore`, so the static LOGIN page does not change); the Google return link carries it. | `safe-next.test.ts` (24), `proxy.test.ts` (4), `auth-after-sign-in.test.ts` (6), `login-next.test.ts` (3); e2e `sign-in.spec.ts`: a signed-out deep link gets 307 from the proxy, then the sign-in opens the same link with its query |
| R7d.3 | `a5-page.test.ts` renders the A5 page with a mocked `defensePage` (no Submission PR) and a `workspaceFor` that throws. The 2 source-text tests are removed. | Failed against the A5 page of `c6d76b0`, passes now |
| R7d.4 | `defensePage` returns `lastChangeAt` (the latest sheet save or verdict; null before any, and null for a Student before the results, BR-11). The verdict pattern takes `updatedAt: Date \| null` and shows no time for null. P4 passes the data time. | `defense.test.ts` (1), `verdict.test.ts` (1), `p4-defense-day.test.ts` (1, failed with `new Date()`) |
| R7d.5 | The P1 queue action is a link, a blocked action with the access reason (BR-08, BR-18, BR-21), or a note: "Answer the Coordinator" (a proposed seat only), "No manuscript yet.", "No defense yet." | `p1-dashboard.test.ts` (4; 3 failed first, the proposed seat is a guard) |

**Test changes:** `tests/e2e/files.spec.ts` is removed. A signed-out request to `/coordinator/spike-files` now goes to `/login`, so the 404 check runs as the Coordinator in `portals.spec.ts`, and `tests/unit/app/spike-route.test.ts` keeps a check in CI (no Neon secrets). In `sign-in.spec.ts`, the deep-link test replaces "a Student signs in and reaches the Student portal" (`auth.setup.ts` covers each home page): Neon Auth limits sign-ins from the one server address (it answered 429 when 2 sign-ins were added), so the file keeps its 4 sign-ins. The "next of another portal" rule is a unit test only.

**Validation:** `pnpm lint` 0 errors (the same 1 warning); `pnpm typecheck` pass; full `pnpm test` 130 files, 1454 tests; `pnpm test:e2e` (`E2E_PORT=3100`, production build) 59 of 59. Live (port 3200): a signed-out portal request gets 307 to `/login?next=%2Fstudent%2Fdashboard`; `/login` and a signed-in portal page return 200; all 3 keep the security headers (`frame-ancestors 'none'`, `nosniff`, `Referrer-Policy`).

**Not proven live:** the session refresh itself. It needs a session that Neon Auth rolls (seen with sessions 2 days old), and a test cannot make one. The cause and the fix come from the `@neon/auth` 0.8.2 code: the render-side `getSession` calls `setCookie` when the upstream answer has `Set-Cookie`; the middleware makes that call first and sets the cookies on its response. Check it again with the next old session.

**Not done (issue #93 item 4):** the `RoleGate` fallback keeps the role's menu names. It is the approved R7a.8 shell (UX-D-15), and with the proxy a signed-out user never sees it. A signed-in user of another role still sees it for a moment before Access Denied. For the owner: keep it, or make it neutral in R8.

### 11.14 R7d.6 as built (3 Dec 2026)

**Status:** built, not committed. Preview only: the live `/login` and `/login/reset` keep their old markup until gate 1 is approved (R7d.11).

| Item | Result |
| :---- | :---- |
| View | `src/app/(auth)/login/view.tsx`: `LoginView` and `ResetView` on one frame (3 px maroon masthead rule, theme switch, full brand mark, one 400 px card, the note "Accounts are made by the CpE Thesis Coordinator."). The actions come in as props. |
| Issue #89 scope 1 to 4 | `FormField` with the shared control class (44 px at every width, UX-003, UX-013); one `FormFeedback` slot for each form, which also shows the `?error=` message (#88); `PendingButton` for "Sign in", "Send reset link", "Save password"; "Forgot password" is a text button with `aria-expanded` that grows the reset form with `Reveal`, and focuses its field after a click only. |
| Issue #88 | The messages were already in `errors.ts` (`login-errors.test.ts`). The view test checks that each shows once, in the feedback slot, and that the raw value never shows. |
| UX-X-04 (R7d-g A) | `/login/reset` uses the same frame. With no token, it shows the reason and "Back to sign in", and no form (BR-18). `spec/SITEMAP.md` v1.2 lists it as a sub-route of `/login`; `design/screens/LOGIN.md` has the 2 new states; audit UX-X-04 closed. |
| Kept | Email and password, Google (D-23) with the `next` link (#93), the rate-limit and reset messages (from `actions.ts`), the theme switch, the page title. |
| Lab | `/lab/screens/LOGIN?state=…` (default, not-linked, unknown-error, forgot, reset, reset-no-token), mock actions in `src/app/lab/_mock/r7d-demos.tsx`; `pnpm lab:shots r7d` (new list). |
| Tests | `tests/unit/screens/login.test.ts` (10): failed first (no view), then pass. |

**Checks so far:** `pnpm typecheck` pass; eslint on the changed files 0 problems; the new test 10 of 10; `lab:shots r7d` at desktop and phone, 18 shots, all 200, no console error. I looked at the not-linked (desktop) and forgot (phone) shots in both themes. The full test run and the keyboard walk are in R7d.10.

### 11.15 R7d.7 as built (3 Dec 2026)

**Status:** built, not committed. Preview only: the live `/coordinator/dashboard` keeps its old markup until gate 1 (R7d.11 renames `page.r7d.tsx`).

| Item | Result |
| :---- | :---- |
| View | `src/app/coordinator/dashboard/view.tsx` (client: the queue table takes render functions). KPI strip with the six C1 cells; a cell links to `?q=` and filters the queue. Late after 5 days (R3-a A). The action queue on `queue-table`, grouped and collapsible, sorted by the wait (oldest first), with fixed row actions "Check scan", "Confirm date", "Appoint", "Open defense", "Check item". The Students table with the chips All, Proposal, Pre-Final, Final, Flagged (`?s=`), the status label (never the raw value, UX-016), and compact flags with their reasons for the target date and the residency (BR-17). |
| Mapping | Data queue kinds to cells: `close_stage`, `certify` and `final_approval` count as "Close defenses". `final_approval` has no screen yet, so its row action is blocked with "No screen records the final approval yet." (BR-18, as the old page). Clearance rows now open C7 (`/coordinator/clearance?thesis=`), which exists. |
| First day | All counts 0 (muted); the queue empty state has "Add faculty" (`/coordinator/users`) as the one maroon action; the Students empty state has "Add a Student" (outline). |
| New pattern | `src/components/patterns/filter-chips/` (from the A3 chips): links with `aria-current="page"`, a neutral current chip (G1), 44 px below 1024 px. C2, C9 and C10 reuse it. |
| Loader | `page.r7d.tsx`: the same `coordinatorOverview` call after `pageContext` (a refused role makes no data call). The query values live in `filters.ts`, a plain module: a constant from a `"use client"` file is only a client reference on the server (the lab shot found this as a page error). |
| Lab | `/lab/screens/C1?state=first-day` or `working`, with the view's own `?q=` and `?s=`. `pnpm lab:shots r7d` has 4 C1 shots. |
| Tests | `tests/unit/screens/c1-dashboard.test.ts` (8). |

**Owner check (4 Dec 2026, "The table for C1 Action is broken, move the button to the last column"):** between 640 and 1023 px the queue table did not fill its frame. The Request column was 3 letters wide, the buttons sat one column to the left, and an empty band showed on the right. Cause, in the shared `queue-table` (R3): a `hideBelowLaptop` column used `display:none`, and Chrome ignores it on a `<col>`, so 5 widths fell on 4 cells. Fix: the column stays at 0 width (`max-lg:w-0` on the `<col>`), and its cells are invisible (also to screen readers). No part of the table uses `display:none` below 1024 px. The phone cards (R3-b A) do not change. Test first: `queue-table.test.ts` (one `<col>` for each cell); it failed, then passed. Checked in the browser at 760, 900, 1000, 1100, 1366, 1536 and 1920 px, and at 390 px (cards). **Live too:** A3 (`adviser/consultations/overview.tsx`) uses the same option, so the live A3 table gets the fix now; its column count now equals its cell count.

**Not built (data gap, for the gate message):** C1.md asks for a Form column in the queue and the full thesis title in a tooltip on the Students table. `coordinatorOverview` has neither: no form code on a queue item, no title on a Student row. The queue shows the request text in place of the Form column, and the Students table shows no title. Proposed D-16: add `form` (the TDW code the queue item waits on, or null) to `QueueItem` and `title` to `OverviewStudent`, after the same access check, tests first. It needs the owner's approval (§R7d.0 data gaps). The "Active" and "Status" chips of C1.md are not built: every row of the overview is an active thesis, and a chip for each of the 13 statuses is too many. Milestone and Flagged chips cover the same need.

**Checks so far:** `pnpm typecheck` pass; eslint on the changed files 0 problems; the test 8 of 8; `lab:shots r7d -g C1` desktop and phone, 12 shots, all 200, no console error after the `filters.ts` fix. I looked at the working (desktop), first-day (desktop) and flagged (phone) shots.

### 11.16 R7d.8 as built (4 Dec 2026)

**Status:** built, not committed. Preview only: the live `/coordinator/students` keeps its old markup until gate 1 (R7d.11 renames `page.r7d.tsx`). D-15 is in the shared data layer, so `listStudents` returns `residency` now; the old page does not show it.

| Item | Result |
| :---- | :---- |
| D-15 A | `listStudents(ctx, now)` returns `residency` (end date, days left, warning) from `residency()`, the same rule as `coordinatorOverview`. Test first in `tests/unit/data/students.test.ts` (an old, a new and a bad start term); it failed, then passed. The role check is unchanged (the existing test: every other role is refused). |
| View | `src/app/coordinator/students/view.tsx`: the page title "Students" with "Add a Student" (the one maroon action, G1); the filter chips (All, Proposal, Pre-Final, Final, Flagged, shared with C1 in `_lib/student-filters.ts`); the table on `queue-table` (Student with the "Deactivated" pill and the residency flag, Degree level, Adviser, Milestone, Status pill, "Open"). "Open" goes to the submission view of the current milestone (`/coordinator/submission/<milestone id>`), which shows its own reason before Gate 1b. |
| Create account | The 480 px side sheet (R7b-c A) on `FormField` and the shared control classes, with the old fields and hints, and an "Eligibility data" group. The action is the old `createStudentAction`; its error shows in the `FormFeedback` slot; on success the sheet closes, a toast says "Account made. The Student gets the sign-in email.", and the page refreshes. |
| BR-18 | With no active Adviser, "Add a Student" is a blocked action with "Add an Adviser account first. Each Student needs one Adviser." |
| Lab | `/lab/screens/C2?state=first-day`, `no-adviser`, `working`, `sheet`; mock action in `r7d-demos.tsx` (an email with "taken" gets the duplicate error). `pnpm lab:shots r7d` has 4 C2 shots. |
| Tests | `tests/unit/screens/c2-students.test.ts` (6) and the D-15 data test (1). |

**Owner check (4 Dec 2026, "what is wrong with the layout of the status column?"):** the Status column was 200 px (168 px for the pill after the cell padding), but some status pills are wider: "Endorsed, manuscript locked" is 240 px and "Defense scheduled" 174 px (measured in the page font). The pill never shrank, so the cell cut it, and the cell drew its own "…" after it. Fix: (1) the Status column is 272 px on C2 and C1 (the widest pill plus 2 × 16 px); (2) the shared `StatusPill` gets `max-w-full min-w-0` and a truncating label, so a pill shrinks inside a cell that is still too narrow and never spills. The label stays whole in the DOM. No `title`: it would make a screen reader say the label twice, and it doubled the state words that the slot-list and P1 tests count (UX-039). (3) The "Deactivated" pill on C2 keeps its width (`shrink-0`): the Student name shortens instead. Tests first (`status.test.ts`, `c1-dashboard.test.ts`, `c2-students.test.ts`); each failed, then passed. Checked on the dev server at 1440 and 1280 px: no pill is cut on C1 or C2. **Live too:** the pill guard is in the shared pattern; a pill that fits looks the same as before.

**Not built:** the comprehensive exam date stays a native date field (UX-022 names native date fields; the R6 `date-picker` is for defense dates and slots). C2.md says to "keep" the eligibility data, but no data function edits it after the account exists. An edit needs a new write (FR-ACC-04): for the owner, not in this retrofit.

**Checks so far:** `pnpm typecheck` pass; eslint on the changed files 0 problems; the screen tests and the student and overview data tests, 24 files, 172 tests; `lab:shots r7d -g C2` at desktop, tablet and phone, 16 shots, all 200, no console error. The first run showed "Element type is invalid" for the new lab wrapper: the dev server kept the old export list of `r7d-demos.tsx`. A restart fixed it; no code change. I looked at the working (tablet), sheet (desktop) and no-adviser (desktop) shots. At tablet width the table scrolls inside its frame (the R3 rule).

### 11.23 Gate 2, session 1 as built (5 Dec 2026)

**Status:** built and committed on `ui/r7d-gate2` (5 Dec 2026). Preview only: the live `/coordinator/documents` keeps its old markup until gate 2 (R7d.21 renames `page.r7d.tsx`).

| Item | Result |
| :---- | :---- |
| Carry-overs | The 2 backslashes are doubled. Those 2 cases still pass without the backslash rule, because the URL parser turns a backslash into a slash and the portal check refuses them. A new case (a backslash in the query) fails without the rule. `src/proxy.ts` imports the cookie name from `@neon/auth/server`. The A2 manuscript viewer (`/lab`, mock PDF) shows its pages and no scan bar. The live S2 and A2 pages were not opened. |
| D-18 | `scanUrl` (Coordinator only, checked before any query, one key for each link), `scanUrlAction`, `_components/scan-pane.tsx`. `ScanBar` and `nextZoom` moved to `pdf-viewer/scan-bar.tsx`, so the image path loads no pdf.js. A scan that does not load says "The scan did not load." |
| D-12 | `scanInbox`: every waiting scan, oldest first, with its newest file. No file key leaves the server. |
| C4 | `documents/view.tsx`, `inbox.ts`, `page.r7d.tsx`, `/lab/screens/C4` (9 states), `pnpm lab:shots r7d -g C4`. |
| All documents | D-12 covers waiting scans only. The tab keeps the old calls for one chosen Student (`?thesis=`), with the state history (FR-DOC-11). |
| Outside offices | A queue table (C4.md) on the old read and action, not the `OutsideSetters` component. A selector shows for Ethics at Proposal, IPMO at Pre-Final, and IPMO, RPO and copyright at Final. A past approval shows as a chip. One "Save changes" button records the changes: an auto-save would record each arrow key (BR-19). |
| Shared fixes | A long stamp wraps in the inbox list and record. After Verify and "Send return" the focus goes to the result (`ConfirmDialog` `returnFocus`). Before the fixes, the stamp spilled over the record and the focus went to the page body. |

**For the owner (gate 2 message):**

- C4 no longer sets an outside status for a past office. The old page could set any office on any milestone.
- The result time of Verify and Return is the browser time. `reviewDocument` returns no time.
- The scan bar names the file "<form> <Student> v<n>". The system keeps no original file name.
- Outside offices reads up to 4 queries for each Student on each load of C4. One read for all Students would be a new data gap.

**Deferred minors:** a "Save changes" that fails midway records the saved changes again on a retry; the scan pane (as `PdfPane`) stays on "Opening the file…" if the action call itself fails.

**Not checked:** C4 with real data (the page is not routed yet), and the full keyboard walk of the list (R7d.20). The review was by the author, not a second reader.

### 11.24 Gate 2, session 2 as built (5 Dec 2026)

**Status:** built and committed on `ui/r7d-gate2` (5 Dec 2026). Preview only: the live C5, C6 and C7 keep their old markup until gate 2 (R7d.21 renames each `page.r7d.tsx`).

| Item | Result |
| :---- | :---- |
| Shared patterns | The inbox takes records that are not documents (no stamp, no age, new `facts`). `ReturnComposer` takes a field above the reason. `Verdict` has a read-only mode. `InboxActions` shows a blocked Return with its reason. 4 new confirm texts. |
| Data | D-13 `dateRequest` (Coordinator only, checked before any query, no meeting link). `verifySheet` keeps a mismatch reason in the audit record. The clearance evidence row and `documentHistory` give one id each, so `scanUrl` can sign the file. No migration. |
| C5 (R7d.14) | `schedule/rows.ts`, `view.tsx`, `page.r7d.tsx`, `/lab/screens/C5` (6 states). A member with no open slot shows "none". |
| C6 (R7d.15) | `defense/[defenseId]/view.tsx`, `sheet-upload.tsx`, `page.r7d.tsx`, `/lab/screens/C6` (4 states). "Close stage" is blocked with "A sheet is not verified.". |
| C7 (R7d.16) | `clearance/rows.ts`, `view.tsx`, `page.r7d.tsx`, `/lab/screens/C7` (6 states). "Record cleared" is blocked with "A clearance item is incomplete.". |
| Refused role | `tests/unit/screens/r7d-loaders.test.ts`: each of the 3 new loaders returns nothing and makes no data call. |
| Shared fix | The queue table frame holds its hidden text. Before the fix, C5 scrolled sideways by 228 px at 768 px. |
| Review fixes | C6: a new scan ends the old check result. C7: the "final copy matches" tick counts for one file only. |

**For the owner (gate 2 message):**

- C6: the reason of a sheet mismatch is in the audit record only. The member does not see it. The screen says "Tell the member."
- C7: "Waiting" is the age of the oldest evidence scan that waits. No clearance start time exists.
- C7: Gate 2 shows as one status line, with no list of members who wait.
- C5: "Confirm date" has no confirm dialog, as on the old page.
- C5 and C7 run queries for each Student on each load. One read for each list would be a new data gap.

**Deferred minors:** the C4 lab page does not select a row on a list click. The C7 evidence list cuts the long label of item 1.

**Not checked:** C5, C6 and C7 with real data (the pages are not routed yet), a real sheet upload from the new C6 control, and the full keyboard walk (R7d.20). The review was by the author, not a second reader.

### 11.25 Gate 2, session 3 as built (5 Dec 2026)

**Status:** built and committed on `ui/r7d-gate2` (5 Dec 2026). Preview only: the live C3, C8 and the 4 submission routes keep their old markup until gate 2 (R7d.21).

| Item | Result |
| :---- | :---- |
| Data (D-14) | `submissionView` also gives `identity` (title, Student, degree level, committee) and the actor name of each gate, after the same access checks. `thesisIdentity` is one query for this view and the PR workspace. No migration. |
| C3 (R7d.17) | `committees/rows.ts`, `view.tsx`, `page.r7d.tsx`, `/lab/screens/C3` (5 states). The board, a list "Appointed committees", and the appoint side sheet. |
| C8 (R7d.18) | `templates/rows.ts`, `view.tsx`, `page.r7d.tsx`, `/lab/screens/C8` (4 states). Tabs Templates and Parameters. A rubric that does not total 100% blocks "Save new version" with the data layer's words. |
| SV (R7d.19) | `_components/submission/view.tsx`, `submission-view.r7d.tsx`, `/lab/screens/SV` (4 roles and closed). It shows the locked manuscript. No gate or edit action. "Export dossier" for the Coordinator only. |
| Refused role | `r7d-loaders.test.ts`: C3, C8 and SV make no data call. Proven by removing each guard. |
| Review fixes | C3: board text was cut at 390 to 1024 px. A pending button lost the focus. "Propose a seat" cleared the picks after a refusal. C8: the number field was full width, and a hint was cut. |
| At R7d.21 | Rename the 2 `page.r7d.tsx` files. Replace `submission-view.tsx` with `submission-view.r7d.tsx`; the 4 route files stay. |

**Owner changes (5 Dec 2026, after the first look at the lab):**

- SV: the document labels share one column, each subheader has a 2 px rule, and the rows have 1 px rules. The task list has an opt-in `ruled` look, so the other screens keep their layout.
- C8: a deliverable without a TDW number shows its name once. The signer phrase now reads "Signers: …".
- Lab mock data of C8 and SV now uses the real default templates.
- Checks after these changes: lint, type check and 1626 of 1626 tests pass. End-to-end tests not run again. One earlier full run had 3 test files fail with the dev server on; the cause was not captured, and 2 later runs passed.

**C8 finding:** the "Reviewer wait threshold" value is saved, but no code reads it.

**For the owner (gate 2 message):**

- C3 has no "Substitute" action. No data function records a substitute, so **FR-CMT-06 (Must) is not met**. A new write gives manuscript access to a new person, so it needs your approval.
- SV shows the manuscript on the page (`design/screens/SV.md`, FR-SUB-03). This replaces AD-B-025, which chose a link only. It shows the locked commit only, with no commit selector.
- C3: "Needs a replacement" is red text on the board. The sheet keeps the "Declined" pill.
- C8: the sheet shows the required forms and signers read only. The save action cannot change them.
- C8: the advisee limit is saved as a new Proposal version, with a change note.
- C8: "In use by" counts the open milestones of that type, on any version.
- C3 and C8 do not show Forms or Emails tabs, or a way to add a template.

**Deferred minors:** the C3 load runs several queries for each Student. SV repeats the label of a deliverable that has 2 or more records.

**Not checked:** C3, C8 and SV with real data (the new loaders are not routed yet), the SV viewer with a real signed link, the focus position after a seat answer with real data, and the full keyboard walk (R7d.20). The review was by the author, not a second reader.

### 11.26 Gate 2, session 4: validation (R7d.20, 5 Dec 2026)

**Status:** validated on `ui/r7d-gate2` (on `f1df675`). The fixes are not committed. R7d.21 and R7d.22 wait for the owner's approval.

**Fixed in validation (test first):**

| Fault | Fix |
| :---- | :---- |
| Student names (C4 Outside offices, C5, C7) and template names (C8) were cut at 768 px. | New `queue-table` column option `wrap`. |
| C4 All documents cut a long stamp on a phone. | The stamp wraps below 640 px. |
| 3 clearance item labels were cut in the C7 list at 768 px (session 2 deferred minor). | The inbox row title wraps. |

**Checks:**

| Check | Result |
| :---- | :---- |
| `typecheck`, `lint` | Pass. Lint: 0 errors, the same 1 warning. |
| `pnpm test` (full, with the contrast test) | Pass: 151 files, 1628 tests. |
| `test:e2e` (production build, port 3100) | Pass: 60. |
| Lab shots (`ui-shots/r7d-gate2/`) | Pass: 429 images, all HTTP 200, no image wider than its viewport. Desktop, laptop, small laptop, tablet and phone; light and dark. Console errors only in the 11 `C4-broken` images (that state loads a broken link on purpose). |
| Text check of 39 gate 2 states | No requirement ID, broken value, raw code or old term. |
| Keyboard | Verify dialog: focus on Cancel, Escape returns to Verify. Return composer: focus in the field, Escape returns to Return, "Send return" moves the focus to the result. Side sheets (C3, C5, C8): focus stays inside and returns. Tab through 15 states: each stop has a focus mark. The calendar button of the C5 date and time field shows the browser mark, not the app outline. The walk ran before the last change (a text wrap class in the inbox list). |
| Reduced motion | Pass: 39 images with reduced motion. |
| axe | Not run (package not approved). |

**Left as it is:**

- The scan bar cuts a long file name. The record beside it shows the form and the Student.
- Compact queue tables scroll inside their frame below their minimum width (G1-3 A): at 768 px in the lab, C3 112 px, C4 Outside offices 236 px, C5 368 px, C7 68 px; at 1024 px, C5 112 px. On C7 at 768 px, a part of the "Check items" button shows only after a scroll.

**Not checked:** C3 to C8 and SV with real data, a real sheet upload from C6, the SV viewer with a real signed link, focus after a seat answer with real data, and the keyboard selection of another inbox record (the lab pages do not change the record). The review was by the author, not a second reader.

### 11.27 Gate 2 owner changes (built 5 Dec 2026)

**Status:** built on `ui/r7d-gate2`, not committed. Approval: `DESIGN_DECISIONS.md` §3, UX-P-07d2. R7d.21 waits until the owner sees C6 and C8.

| Item | Result |
| :---- | :---- |
| Minutes draft (C6) | `defense/[defenseId]/draft.ts`. `defenseDetail` gives the comments of each saved sheet, after the same Coordinator check. No score or total goes into the draft (BR-15). The box follows the draft until the Coordinator types. No new table. |
| Rubrics tab (C8) | TDW 08 and TDW 13: code, name, weight, add and remove. The data layer now refuses an empty code or name and a weight that is not a whole number from 1 to 100. The template sheet sends the saved lines back. `rubricFromForm` still reads the field names of the live page until R7d.21. |
| Help lines (C8) | One line under each part. "No flag uses this value yet." on the wait threshold. |
| C7 list (G2-4 A) | Columns 104, 88 and 164 px. At 768 px the table needs no scroll and cuts no text. |
| Checks | `typecheck` pass; `lint` 0 errors, 1 old warning; full `pnpm test` 152 files, 1640 tests; `test:e2e` 60 pass; 165 lab shots of C6 to C8 (`ui-shots/r7d-gate2c/`), all HTTP 200. Browser: add and remove a line, focus, total, blocked save, the sent fields, the draft, no page overflow at 4 widths. |
| Console errors in 4 shots | Rubrics states. Cause: the screenshot tool adds `caret-color` to inputs before React is ready (12 loads without a screenshot: 0 errors; with an early one: 3). Not an app fault. |
| Not checked | C6 and C8 with real data. A real save of a changed rubric to a database through the screen. The shots of C3, C4, C5 and SV were not taken again. |

**Follow-ups, no issue opened yet:** record a substitute (FR-CMT-06, G2-1 A); a flag that uses the reviewer wait threshold (G2-2 B); a Forms tab to replace the blank TDW forms (item 4). The Forms tab needs file storage, a table and a new requirement line: no FR asks for it now.

### 11.28 R7d.21 integrate gate 2 (5 Dec 2026)

**Status:** integrated on `ui/r7d-gate2`. UX-P-07d2 approved ("approve"). R7d.22 is paused by the owner.

| Item | Result |
| :---- | :---- |
| Live routes | C3 to C8 use the R7d loaders (renamed `page.r7d.tsx`). The 4 submission routes use the new `submission-view.tsx`. |
| Removed | The 6 old form files, `_lib/form-parts`, `_lib/page-header`, `_components/clearance-list` and `_components/outside-setters` (no file imported them, R7d-e A). `components/banners` has no importer now; it stays for R8. The old-field fallback of `rubricFromForm`. |
| Page changes to note (§4.4) | The owner-approved changes of §11.23 to §11.27. SV shows the locked manuscript on the page (replaces AD-B-025). |
| Call site fix | The C1 "Check scan" link (`?thesis=`) starts the C4 inbox on the oldest scan of that Student (new prop `first`; tests failed first). |
| Tab fix | A sidebar click from `?tab=all` kept the old tab. The C4 tabs now follow the tab in the address (the browser test failed first). |
| Tests moved | `form-contract.test.ts` checks the new views. 2 browser tests of `shell.spec.ts` use the C4 inbox. The loader test covers the live routes and C4. |
| Not done | The live check on the production build and the full live audit (R7d.22): the owner skipped them. The partial files in `ui-shots/r7d-audit/` are not evidence. `ui-shots/r2-live/` is not in this worktree. |

### 11.22 Gate 2 build plan (written 5 Dec 2026, after PR #101)

**Status:** written, not built. D-18 A approved 5 Dec 2026 (owner: "yes, approve D-18, then commit the plan"). The R7d.13 to R7d.22 task table stays the spec of each task. This plan adds the order, the reuse and what we leave out.
**Start:** a new branch `ui/r7d-gate2` from `origin/dev` (`65e1f80`, PR #101 merged).

**Finding: no screen can open a scan.** Only a manuscript commit has a signed read link (`commitUrl`). C4, C6 and C7 show a scan in the inbox viewer. D-12 and D-13 do not cover this read.

| ID | Screen | Need | Options |
| :---- | :---- | :---- | :---- |
| D-18 | C4, C6, C7 | A short-lived read link for one scan: a `document_file` row or an `evaluation_entry` sheet | A: one read, `scanUrl(ctx, target, files)`, Coordinator only, access check before any query, one key for each link. B: no viewer; the Coordinator checks the paper only (this breaks `design/screens/C4.md`). **Recommended: A.** |

**Sessions.** One row is one session. Commit only when the owner says so.

| # | Tasks | Do | Reuse | Check that must fail first |
| :---- | :---- | :---- | :---- | :---- |
| 1 | Carry-overs from the PR #101 review | Double the backslash in `tests/unit/lib/safe-next.test.ts` L16 and L17. In `src/proxy.ts`, import the cookie name if `@neon/auth/server` exports it. Look at the manuscript viewer (S2 or A2) in a browser. | — | The 2 cases fail when the backslash rule is removed |
| 1 | Scan viewer (D-18) | `scanUrl` in `data/documents.ts`. A `ScanPane` beside `_components/pdf-pane.tsx`: a PDF goes to `pdf-viewer` with `fileName`; a JPEG or PNG goes in an `<img>` under the same scan bar. | `createReadLink`, `ScanBar` and `nextZoom` (export `ScanBar`), the retry and error box of `PdfPane` | Each other role is refused with no query; an image scan renders an `<img>`, not the PDF viewer |
| 1 | R7d.13 C4 | `scanInbox(ctx)` (D-12), `view.tsx`, the 3 tabs | `Inbox`, `InboxList`, `InboxRecord`, `InboxActions`, `ReturnComposer`, `ConfirmDialog`, `QueueTable`, the tabs pattern, `OutsideSetters`, the action in `documents/actions.ts` | The task row of R7d.13 |
| 2 | R7d.14 C5 | `view.tsx`, `availability` on the date request (D-13) | The C4 inbox, `schedule/actions.ts` | A member with no open slot shows "none" |
| 2 | R7d.15 C6 | `view.tsx`; sheet check on the inbox | `ScanPane`, `defense/[defenseId]/actions.ts`, the data layer's own block reasons | The task row of R7d.15 |
| 2 | R7d.16 C7 | `view.tsx`; task list plus the inbox record | `ScanPane`, the task-list pattern, `clearance/actions.ts` | The task row of R7d.16 |
| 3 | R7d.17 C3, R7d.18 C8 | Side sheets | The C9 pattern (`SideSheet` and `useSubmit`), the current actions | The task rows |
| 3 | R7d.19 SV | One `view.tsx` for the 4 routes, identity and gate actors (D-14) | The 4 thin `page.tsx` files stay | A role other than the Coordinator gets no "Export dossier" |
| 4 | R7d.20 to R7d.22 | Validate, show gate 2, integrate after "approved", live audit, delete the old shared parts with no importer (R7d-e) | `pnpm lab:shots`, the keyboard walk script of R7d.10 | — |

**Left out (add only when the need is real):**
- No image zoom library and no pan gestures. The `<img>` uses the 6 zoom steps and the browser scroll.
- No rotate button for a sideways phone photo. Add it if the Coordinator reports one.
- No new seed script (R7d-f A). The lab shows each state.
- No Forms or Emails tabs on C8 (R7d-c A). Open one issue for them when the owner says so.
- No new dependency, table or migration.

**Not in gate 2:** the #91 port into the C2 and C9 views. It belongs to `feat/issue-91-account-settings`.

### 11.21 R7d.12 inbox pattern (4 Dec 2026)

**Status:** done and merged (PR #101, `65e1f80`). UX-P-07d2 (gate 2) not shown yet.

| Item | Result |
| :---- | :---- |
| Already there (R3.3) | `patterns/inbox`: the 3 regions, the list (oldest first, age amber when late), the 2-step state bar, "File details". `return-composer` blocks "Send return" with "Write a reason first" (BR-18). |
| New: `InboxActions` | Always 2 full-width actions: the maroon one (Verify, Confirm date), then Return. A blocked first action keeps its place and shows its reason (BR-18). |
| New: scan bar | `pdf-viewer` takes `fileName`: the bar shows the file name and zoom (50 to 200% of the fit width), as `design/screens/C4.md` asks. Without `fileName`, the manuscript viewer (S2, A2, P2) shows no bar. A zoomed page scrolls sideways inside the viewer. |
| Lab | `/lab/patterns/inbox` uses the real viewer with the fake 12-page PDF. The mock scan with buttons that did nothing is removed. |
| Tests | 4 new tests failed first. Component and screen tests: 68 files, 816 tests pass. The full `pnpm test` was not run. |
| Browser check | Dev server, 1440, 768 and 390 px: both actions are full width, zoom 100 to 150% grows the page, the left edge is not cut, no page overflow, 0 console errors. |
| For C4 to C7 | The screens must pass `fileName` to the viewer and use `InboxActions`. The viewer needs a signed link for each scan (`ssr: false`, as in `_components/pdf-pane.tsx`). |

### 11.20 R7d.11 integrate gate 1 (4 Dec 2026)

**Status:** integrated and merged (PR #101, `65e1f80`). UX-P-07d1 approved ("approved"), with G1-1 to G1-4 A.

| Item | Result |
| :---- | :---- |
| Live routes | `/login` and `/login/reset` use `view.tsx`; `/coordinator/dashboard`, `students`, `users` use the R7d loaders (renamed `page.r7d.tsx`); `/coordinator/audit` is a new route with `loading.tsx`. `/login` stays static: the client reads `?error=` and `?next=`. |
| Removed | `reset-form.tsx`, `create-student-form.tsx`, `user-forms.tsx`, `_components/dash.tsx` (no file imported them, R7d-e A). `_lib/page-header`, `components/banners`, `empty-state` and `status` stay: other pages import them. |
| Page changes to note (§4.4) | C1: the title "Dashboard" is now "Overview"; the pacing banner is now a flag in each row; clearance rows now open `/coordinator/clearance`. C2: the title "Accounts" is now "Students"; the form is in a side sheet. The posted field names of C2 and C9 are the same as before. |
| Nav | The Coordinator sidebar has "Audit". `shell.spec.ts` has the Coordinator skeleton test. |
| D-16 (G1-2 A) | `QueueItem.form` and `OverviewStudent.title` (read only, same access check, 3 tests failed first). C1 shows a Form column and the title in a tooltip on the Student name (`TipText` in `queue-table`). `APPOINTMENT_FORM` moved to `domain/committee.ts`. |
| Fixes from the live check (real dev data) | C1: an empty queue names "Add faculty" only when no Adviser or Panel Member is active. C10: old action codes and stored values show as words (UX-016); Time is 212 px and Action 210 px, so a 2-digit day is not cut. |
| Live shots | `ui-shots/r7d-gate1-live/`: LOGIN, LOGIN-reset, C1, C2, C9, C10 on the production build, 66 shots, all HTTP 200, 0 console errors. Taken before the C10 width change. |
| Open | The C10 width change has no new live check. The full `pnpm test` is not clean after it (3 failures, see §13). Run it before the commit, or let CI run it. |

### 11.19 R7d.10 gate 1 validation (4 Dec 2026)

| Check | Result |
| :---- | :---- |
| Full checks | Lint 0 errors (the old `manuscript.ts` warning), typecheck pass, `pnpm test` 137 files and 1509 tests pass, `pnpm test:e2e` 59 pass on the production build (`E2E_PORT=3100`), build pass. |
| Shots | `ui-shots/r7d-gate1/`: 264 shots of LOGIN, C1, C2, C9, C10 (all states), light and dark, desktop, laptop, laptop-sm, tablet, phone, plus reduced motion. All HTTP 200, no console error. |
| Keyboard walk | 21 of 21 after one fix. The C9 Edit sheet mounted already open, and Base UI then let Tab leave the sheet after "Cancel". Fix: the Edit sheet stays mounted and opens from closed, as "Add faculty" does. The §11.17 note (focus back to "Edit") passes. |

### 11.18 R7d.1 as built (4 Dec 2026)

**Status:** built, not committed. Preview only: `/coordinator/audit` has no route until gate 1 (R7d.11 renames `page.r7d.tsx`).

| Item | Result |
| :---- | :---- |
| Data | `listAudit(ctx, filters)` in `src/server/data/audit.ts` (the approved §2 exception). Coordinator only: `requireCoordinator` runs before any query (NFR-01). Read only (BR-19). It merges `audit_record` and `email_log` (FR-NTF-07), newest first. Each row names its Student when its target leads to a thesis (13 target tables; `app_user`, `slot` and `template_version` rows have no Student). Filters: Student (thesis), actor, action group, PHT days (NFR-11). An actor filter leaves out the emails, because the system sends them. Default 200 rows, at most 10,000. |
| View | `src/app/coordinator/audit/view.tsx`: "Audit log", the read-only note (BR-19), "Export CSV" (secondary, `export` glyph); the action chips (`?g=`, 9 groups); a GET form for Student, actor, From and To; the table: Time (PHT, mono), Actor with role, Action (words, `actionLabel()`; an unknown code shows as it is), Student (hidden below 1024 px), Detail (one line, full text on hover and focus). No row action and no maroon button. When the list reaches the limit, a note says so. |
| Export | `exportAuditAction` (server action) calls `listAudit` with the same filters and up to 10,000 rows. `csv.ts` quotes each cell and puts an apostrophe before a cell that starts with `=`, `+`, `-` or `@` (CSV injection). The browser saves `audit-log-<date>.csv`. |
| Date filters (owner, 4 Dec 2026) | From and To are `DateField` (new, `src/components/patterns/date-picker/date-field.tsx`): a `yyyy-mm-dd` text field with a calendar button inside it. The button opens the `date-picker` month grid in a Base UI Popover (no new package). A pick fills the field and closes the calendar; typing still works, so the calendar is optional. `DatePicker` now allows no `earliest` (no day blocked, no BR-09 line) and a `bare` form for the popover; S4 is unchanged. Lab state `calendar`. Tests in `date-picker.test.ts` (3). |
| Pattern change | `queue-table`: on a phone, a stacked short cell wraps and never cuts (the C10 phone shot cut the time and the actor). It changes the phone layout of every stacked table. Test in `queue-table.test.ts`. |
| Lab | `/lab/screens/C10?state=working`, `filtered`, `none`, `capped`; the chips filter the mock rows; the mock export makes the CSV of the rows. `pnpm lab:shots r7d` has 4 C10 shots. |
| Tests | `tests/unit/data/audit-log.test.ts` (5: refused roles make no query, the rows and email events, each filter, the limit, no write); `tests/unit/screens/c10-audit.test.ts` (7). |

**Known limits:** on tablet (640 to 1023 px) the table is wider than the frame and scrolls inside it (the queue-table fallback). The detail shows `key: value` pairs from the record; ids are left out.

**Checks so far:** `pnpm typecheck` pass; eslint on the changed files 0 problems; screens, components and the audit data tests 69 files, 809 tests pass; `lab:shots r7d -g C10` at desktop, tablet and phone, no console error.

### 11.17 R7d.9 as built (4 Dec 2026)

**Status:** built, not committed. Preview only: the live `/coordinator/users` keeps its old markup until gate 1 (R7d.11 renames `page.r7d.tsx`).

| Item | Result |
| :---- | :---- |
| View | `src/app/coordinator/users/view.tsx`: the title "Users" with "Add faculty" (the one maroon action, G1); the role chips All, Advisers, Panel Members, Coordinators, Students (`?r=`, `filters.ts`); the table on `queue-table` (Name, Role, Email address, Status pill Active or Deactivated, "Edit"). First day (no Adviser and no Panel Member): the approved empty state with "Add faculty"; the header button hides, so one maroon action shows. |
| Add faculty | The 480 px side sheet: Full name, Email address, Role. The role offers Adviser and Panel Member only (C9.md: "Adviser or Panel Member for faculty"); the old form also offered Coordinator. The action (`addUserAction`) still accepts the Coordinator role. |
| Edit | One side sheet for the row: name, email, role, Save; "Deactivate account" or "Reactivate account" asks once more in a `ConfirmDialog` (R3-h A). |
| BR-03 | The role field's hint says "One role for each account (BR-03). A role cannot change after the account acts in it." It shows in the side sheets only (C9.md rule). The data layer still refuses a role change of an account that acts in its role, and the error shows in the form slot. |
| BR-18 | `editLimits()`: on your own account, the role field is locked with "You cannot change your own role." and "Deactivate account" is blocked with "You cannot deactivate your own account." A Student account keeps the Student role, with the reason. These are the data layer's own refusals (`users.ts`), shown before the click. |
| Loader | `page.r7d.tsx`: the old `listUsers` call after `pageContext`; the 3 old actions; `selfId` from the session actor. |
| Lab | `/lab/screens/C9?state=first-day`, `working`, `add`, `edit`, `edit-self`; mock actions in `r7d-demos.tsx`. `pnpm lab:shots r7d` has 5 C9 shots. |
| Tests | `tests/unit/screens/c9-users.test.ts` (5). |

**For the keyboard walk (R7d.10):** the Edit sheet opens from a row button with no Base UI trigger, so focus may not return to "Edit" when the sheet closes. Check it, and fix it in R7d.10 if it fails.

**Checks so far:** `pnpm typecheck` pass; eslint on the changed files 0 problems; the test 5 of 5; `lab:shots r7d -g C9` at desktop and phone, 15 shots, all 200, no console error. I looked at the working, edit and edit-self shots (desktop).

### R7d.0 Brief for R7d (new session)

**Status:** written and approved 3 Dec 2026 (owner: "proceed with recommended and approve."): R7d-a to R7d-g A; D-12 to D-15 A (`DESIGN_DECISIONS.md` UX-P-07d). Read this before you start R7d. It holds what the R7a to R7c sessions learned.

**State on 3 Dec 2026:** PR #100 (R7b.7 and R7c) is merged into `dev` (`a08b492`). R7c is approved (UX-P-07c) and integrated. Branch `ui/r7d-coordinator` is made from `origin/dev` and holds `02625de` (R7d.3 to R7d.5 written). The old branch `ui/r7d-login` (`d43139a`) is already inside `dev`: do not use it.

**Branch:** `ui/r7d-coordinator`. Commit and push only when the owner says so (AGENTS.md §2).

**Reading order for the build session:**

1. `AGENTS.md`: §2, §5, §7 (BR-02, BR-03, BR-07, BR-08, BR-09, BR-13, BR-17, BR-18, BR-19), §8, §9.
2. This file: §1, §2, §3, §4, §4.5.1, §11 (the notes, §11.11, §11.12, and this brief), §13.
3. `docs/ui-ux-audit/DESIGN_DECISIONS.md`: UX-P-05 to UX-P-07c.
4. `DESIGN.md` v0.9: §5 (KPI strip, queue table, inbox), §7.4, §8.4, §8.9, §10, G4 (LOGIN is the public brand surface).
5. `design/screens/README.md`, then `C1.md` to `C10.md`, `SV.md`, `LOGIN.md`.
6. `docs/ui-ux-audit/UI_UX_AUDIT.md` §5 rows LOGIN, C1 to C10, SV: UX-003, UX-008, UX-010, UX-012, UX-014, UX-016, UX-017, UX-018, UX-024, UX-028, UX-033, UX-034, UX-X-04.
7. Issues #88, #89 (LOGIN), #93 (signed-out link), #97 (C4 speed).

**What R7a to R7c built that R7d reuses (do not rebuild):** `queue-table`, `tabs`, `verdict`, `flag`, `identity-line`, `status`, `dialog` (`ConfirmDialog`, `confirmCopy`), `form-field`, `defense-form`, the Return composer (R5), the side sheet (R7b-c A), the loading presets, the PDF viewer (`PdfPane`), the shared views in `src/app/_components/`.

**Today's markup (the start of the §4.4 list):**

| Screen | File(s) | Lines | Data calls | Server actions | Notes |
| :---- | :---- | :---- | :---- | :---- | :---- |
| LOGIN | `(auth)/login/page.tsx`, `login-form.tsx`, `reset/page.tsx`, `reset-form.tsx` | 34, 58, 19, 25 | Neon Auth (client) | — | Native inputs, 2 error styles, `<details>` (issue #89). `account_not_linked` is silent (#88). |
| C1 | `coordinator/dashboard/page.tsx` | 155 | `coordinatorOverview` (kpis, queue with `since` and `daysWaiting`, students with pacing and residency flags) | None | Old `dash.tsx` table; no "Add faculty" (UX-033) |
| C2 | `students/page.tsx`, `create-student-form.tsx` | 73, 51 | `listStudents`, `listActiveUsers` | `createStudentAction` | Inline form; "DRAFT" shown raw (UX-016) |
| C3 | `committees/page.tsx`, `committee-forms.tsx` | 189, 148 | `appointmentBoard` (workload and availability, FR-CMT-02), `deliverables`, `listStudents` | `proposeSeatAction`, `seatAnswerAction`, `linkAppointmentAction`, `linkNdaAction`, `markAppointedAction`, `advanceMilestoneAction` | |
| C4 | `documents/page.tsx`, `review-form.tsx` | 130, 46 | `listStudents`, then `deliverables` and `documentHistory` per milestone | `reviewDocumentAction`; outside setters (`_lib/outside-actions`) | A Student chooser, not the scan inbox (UX-034); slow (#97) |
| C5 | `schedule/page.tsx`, `schedule-forms.tsx` | 135, 86 | `listStudents`, `listAttempts`, `printedCopyStatus`, `readinessChecklist`, `checkTransition` | `confirmDateAction`, `returnDateAction`, `recordCopiesAction`, `checkCopiesAction` | No held or closed defenses (UX-028) |
| C6 | `defense/[defenseId]/page.tsx`, `defense-forms.tsx` | 126, 152 | `defenseDetail`, `evaluationFormFor` | `requestSheetScan`, `confirmSheetScan`, `verifySheetAction`, `issueMinutesAction`, `closeDefenseAction`, `certifyAction`; `RevisionItemsForm` | Score "None" as text; vague reasons (UX-008) |
| C7 | `clearance/page.tsx`, `forms.tsx` | 77, 41 | `listStudents`, `clearanceView`, `checkTransition` | `verifyItemAction`, `closeClearanceAction`; outside setters | `ClearanceList` (shared with S6 before R7a) |
| C8 | `templates/page.tsx`, `template-forms.tsx` | 77, 87 | `listTemplates`, `listStudents` | `saveTemplateAction`, `setTargetDateAction` | No Forms or Emails data (R7d-c) |
| C9 | `users/page.tsx`, `user-forms.tsx` | 35, 65 | `listUsers` | `addUserAction`, `updateUserAction`, `setActiveAction` | |
| C10 | none (404) | — | none (R7d.1 adds `listAudit`) | — | |
| SV | `<role>/submission/[id]/page.tsx` → `_components/submission-view.tsx` | 7 each, 76 | `submissionView` (gates, checklist, defense, thread counts, Minutes); dossier route `coordinator/dossier/[thesisId]` | None | No identity line; 3 "gate_1b" rows with no actor (audit) |
| Shared | `coordinator/_lib/form-parts.tsx`, `page-header.tsx`; `_components/dash.tsx`, `clearance-list.tsx`, `outside-setters.tsx` | 117, 22, 20, 25, 46 | — | — | Delete per R7d-e when no page imports them |

**Tasks.** The fixes R7d.2 to R7d.5 change live code at once (they are bug fixes, not new markup): test first, then the fix. Each screen task follows §11 steps 1 to 4: test first and see it fail, `page.tsx` keeps the role check, the data calls and the actions, `view.tsx` composes patterns only, the live page keeps its old markup until its gate (new loaders as `page.r7d.tsx`). Per R7d-a, the screens pass 2 gates.

| Task | Screen or item | Test first (First-day text and one rule) | Also | Done when |
| :---- | :---- | :---- | :---- | :---- |
| R7d.2 to R7d.5 | Fixes (§11 notes) | As each note says | R7d.2 also takes issue #93 if R7d-d is A | Each test passes; full `pnpm test` |
| **Gate 1: UX-P-07d1** | | | | |
| R7d.6 | LOGIN and `/login/reset` | Error: `account_not_linked` and an unknown `error` value each show one message that names the fix (#88). Rule: no self sign-up text or link. | Issue #89 scope 1 to 7: `FormField`, `FormFeedback`, `PendingButton`, `reveal` for "Forgot password", the masthead rule and brand surface (G4), the note "Accounts are made by the CpE Thesis Coordinator."; UX-X-04 per R7d-g | The test passes; `/lab/screens/LOGIN` light and dark, phone and desktop |
| R7d.7 | C1 | First day: all counts 0 (muted), the queue empty state names "Add faculty" as the one maroon action. Rule: a flag never blocks (BR-17). | KPI strip with the oldest age ("4 · 6d", amber when late), a click filters the queue; grouped queue on `queue-table` with fixed 132 × 32 px row actions; Students table with filter chips; flag reasons and full titles in tooltips (G5) | The test passes; `/lab/screens/C1` first day and working |
| R7d.8 | C2 | First day: "No Students yet. Create a Student account after the Student is eligible." Rule: the status shows its label, never "DRAFT" (UX-016). | Create account in the side sheet; residency flag glyph with its reason (D-15) | The test passes; `/lab/screens/C2` |
| R7d.9 | C9 | First day: "No faculty yet. Add Advisers and Panel Members before you create Student accounts." Rule: the role field says one role per account, in the side sheet only (BR-03). | Filter chips by role; Add and Edit in the side sheet | The test passes; `/lab/screens/C9` |
| R7d.1 | C10 | No results: "No records match these filters." Rule: a refused role gets `AccessDeniedError` and makes no query (NFR-01). | As the §11 note says: `listAudit` with tests first, filter chips, "Export CSV", email events (FR-NTF-07) | The tests pass; `/lab/screens/C10` |
| R7d.10 | Validate and show (gate 1) | — | §4.5 checks (full `pnpm test`). Text checks of each new `/lab/screens/*` page, then single shots that I look at. A keyboard walk of LOGIN, the C1 KPI filter, the side sheets. Then §4.2: the gate message. Stop. | The owner has the gate message |
| R7d.11 | Integrate gate 1 (after "approved" only) | — | §4.4 list; rename each `page.r7d.tsx`; `loading.tsx` on presets (extend the `shell.spec.ts` skeleton test to the Coordinator menu, test first); live check on the production build | §3, §13 and the UX-P-07d1 record are updated |
| **Gate 2: UX-P-07d2** | | | | |
| R7d.12 | Inbox pattern (R7d-b) | The record shows the 2-step state bar and exactly 2 full-width actions; "Send return" is blocked with "Write a reason first" until the field has text (BR-18). | `src/components/patterns/inbox/`: list (300 px, oldest first, age amber when late), the PDF viewer in the center, record (300 px) with "File details" (uploaded, by, SHA-256) always shown | The test passes; `/lab/patterns/inbox` |
| R7d.13 | C4 | First day: "No scans are waiting. New scans appear here when a Student uploads one." Rule: Verify opens the dialog "Verify TDW 12 for <Student>? This locks the document." (BR-19). | Tabs: Scans to check (count), Outside offices, All documents; the inbox on D-12 | The test passes; `/lab/screens/C4` checking, writing a Return, returned, verified |
| R7d.14 | C5 | First day: "No date requests. Requests appear here after a Student proposes a date." Rule: "Confirm date" is blocked with the missing checklist item (SITEMAP §9). | Members' availability for the date (D-13); printed copies due 7 days before (BR-09) with the late flag (BR-17); held and closed defenses listed (UX-028) | The test passes; `/lab/screens/C5` |
| R7d.15 | C6 | Not ready: "Close stage" blocked with "A sheet is not verified." Rule: only the Coordinator closes (BR-02). | Identity line, entry tracker, sheet check on the inbox (Verify = matched, Return = mismatch with a reason), read-only verdict, Minutes and revision items, Close then Certification; the data layer's own reasons (UX-008) | The test passes; `/lab/screens/C6` not ready, ready, closed |
| R7d.16 | C7 | First day: "No Students in clearance. Students appear here at Milestone 3." Rule: "Record cleared" blocked with "A clearance item is incomplete." | Items as a task list with the outside chips; evidence rows on the inbox record | The test passes; `/lab/screens/C7` |
| R7d.17 | C3 | First day: "No committees to appoint. Students appear here after Gate 1a." Rule: a declined seat shows `returned` and "Needs a replacement". | Appoint and Substitute side sheets; workload and availability per faculty member (FR-CMT-02); the advisee-limit flag only when the C8 parameter is on | The test passes; `/lab/screens/C3` |
| R7d.18 | C8 | Rule: a rubric whose weights do not total 100% is refused with the reason (FR-TPL-03). | Tabs per R7d-c; the template side sheet; Parameters with "Advisee limit: Off / number" | The test passes; `/lab/screens/C8` |
| R7d.19 | SV | Closed: the reason from `submissionView` (before Gate 1b). Rule: no gate or edit action; "Export dossier" for the Coordinator only (FR-DOC-10). | One `view.tsx` for the 4 routes with the role as a prop; identity line and gate actors (D-14) | The test passes; `/lab/screens/SV` for each role |
| R7d.20 | Validate and show (gate 2) | — | As R7d.10, with a keyboard walk of the inbox (list, Verify dialog, Return composer) | The owner has the gate message |
| R7d.21 | Integrate gate 2 (after "approved" only) | — | As R7d.11; per R7d-e, delete the old shared parts that no page imports | §3, §13 and the UX-P-07d2 record are updated |
| R7d.22 | Full live audit (§4.5.1) | — | `LAB_LIVE=1 … pnpm lab:shots audit`, light and dark, all viewports, on the production build. A 404 or an error in a shot is a real finding. Compare with `ui-shots/r2-live/`. Fill the R7 columns of the audit §5 table. | The owner has the audit report |

**Data gaps.** Each item is a read-only addition after the same access checks, with tests first. Each needs the owner's approval. Do not add any of them before the approval. `listAudit` (R7d.1) is already approved (§2 exception).

| ID | Screen | Need | Existing source | Gap and recommendation |
| :---- | :---- | :---- | :---- | :---- |
| D-12 | C4 | One list of all waiting scans, oldest first, with the Student, the document and the age | `listStudents`, then `deliverables` and `documentHistory` for each milestone (one call each; §4.4 row "C4 scan inbox"; slow, #97) | A: add `scanInbox(ctx)`, one Coordinator-only read. B: keep the calls for each milestone. **Recommended: A.** One read, and it helps #97. |
| D-13 | C5 | The members' availability for the proposed date | `appointmentBoard` reads open defense slots, but for one thesis and not for a date | A: add `availability` to the date request (each member: a slot that covers the date, or none). B: no availability; the Coordinator checks P3 and A4 by hand. **Recommended: A.** The spec names it, and it is the point of the slots (FR-SCH-07). |
| D-14 | SV | The identity line (title, Student, degree level, committee) and the actor of each gate | `submissionView` has the gates with no actor and no identity | A: add `identity` and `gates[].actor` after the same access check. B: show the gates with no actor, and no identity line. **Recommended: A.** The audit found the rows with no name. |
| D-15 | C2 | The residency flag on each Student row | `coordinatorOverview().students` has `residency`; `listStudents` does not | A: add `residency` to `StudentRow`. B: C2 also calls `coordinatorOverview`. **Recommended: A.** One read, and B reads all the queues for one column. |

**Decision points for R7d (each with options and a recommendation).**

| ID | Question | Options | Recommended |
| :---- | :---- | :---- | :---- |
| R7d-a | R7d has 12 screens, the fixes and the audit. One gate or two? | A: 2 gates. Gate 1: LOGIN, C1, C2, C9, C10 (tables and side sheets). Gate 2: the inbox screens C4 to C7, then C3, C8, SV. B: one gate for all. | A. Smaller reviews, and gate 2 builds on a reviewed pattern set. |
| R7d-b | C4, C5, C6 and C7 share the inbox (list, scan, record) | A: one `inbox` pattern in `src/components/patterns/`. B: each screen builds its own. | A. Four screens use it, and the spec says "Uses the C4 inbox". |
| R7d-c | C8 Forms and Emails tabs: no data exists. No table holds the email wording, and the TDW form files are not stored. | A: build Templates and Parameters only. Open one issue for Forms and Emails (new features, FR-TPL-05, FR-NTF-10). B: build them now (new schema and file writes). | A. B is a new feature with a schema change, not a retrofit. |
| R7d-d | Issue #93 (signed-out portal link: skeleton, then the sign-in forgets the link) touches the same `src/proxy.ts` as R7d.2 | A: fix #93 in R7d.2. B: keep #93 for after R7. | A. One change to the proxy, one test run. #94 (Access Denied page) stays after R7. |
| R7d-e | After R7d, no page uses `dash.tsx`, `form-parts.tsx`, `page-header.tsx`, `clearance-list.tsx`, `outside-setters.tsx` (check each) | A: delete each one at R7d.11 or R7d.21 when no file imports it. B: keep them until R8. | A, as R7c-e. |
| R7d-f | Live data for C4 to C7 (scans and sheets). The seed writes no row into the append-only tables. | A: no new seed. `/lab` shows each state; the live check covers what the dev data has. B: a seed script that uploads fake scans through the app's own actions (writes to the Neon dev branch and file storage). | A. B writes files that can never be deleted (INV-09, BR-19). |
| R7d-g | UX-X-04: `/login/reset` is not in the sitemap | A: keep it as part of LOGIN (FR-ACC-08), on the same design, and add it to `spec/SITEMAP.md` as a LOGIN sub-route. B: remove it; the Coordinator resets passwords. | A. FR-ACC-08 needs a reset, and it works today. |

**Carried items:** issue #84 stays a rule question; #94, #95, #96 and #97 stay after R7 (D-12 helps #97 on C4); the R8 layer rule and clean-up follow R7d.

**Environment facts:** the R7.0, R7.1, R7b.0 and R7c.0 lists, plus:
- Memory is low on this machine: start only one server at a time, and stop it after use.
- Port 3100 can be held by another workspace's server. Check it before `test:e2e`; use `E2E_PORT` with a free port.
- A saved e2e session can need a refresh (seen at 2 days old, R7d.2). Before a live check, run `E2E_PORT=<port> pnpm exec playwright test --project=setup` against the running server.
- The dev data has one closed Pre-Final defense and one fake Proposal defense (`fb6bcb0a-…`, scheduled, no sheets saved). The PDF of the demo commit does not load.
- The reviewer `agent-r` can run once by hand (§11.12, PR #100) without the runner. The runner merges every green pull request into `dev`.

---

## 12. Round R8: layer rule, clean-up, full validation (old Task 11)

**Status:** plan written and approved 5 Dec 2026 (owner: "Proceed with your recommended plan", to the R8 proposal with R8-a to R8-d recommended). R8.1 to R8.7 built 5 Dec 2026; UX-P-08 approved and integrated the same day (`DESIGN_DECISIONS.md` UX-P-08). As built: the layer rule refused 16 files, not 17 (the count below is a miscount; also 16 on `3969f20`). R8.3: the owner chose a re-export (`patterns/glyphs/lucide.ts`), so the landing page keeps its look. R8.4 also removed the 4 re-exports in `src/components/status/`. R8.5 held the `ActionButton` move for the gate (it changes the blocked look); it moved after UX-P-08. Branch `ui/r8-cleanup` from `ui/r7d-gate2` (owner, 5 Dec 2026), not from `dev`. Open the R8 pull request into `dev` only after the gate 2 pull request merges. Until then, merge each later `ui/r7d-gate2` fix into `ui/r8-cleanup`.

**Scope (counted on `3969f20`, 5 Dec 2026).** The layer rule refuses 17 page or view files: 15 import `ui/button` (32 uses), and `src/app/page.tsx` imports `lucide-react` (14 icons, after PR #104). Six old components have no importer in the app: `_components/score-sheet.tsx`, `components/banners.tsx`, `docket.tsx`, `milestone-stepper.tsx`, `app-shell.tsx`, `nav-links.tsx`. `docket.test.ts` and `stepper.test.ts` test the old copies. Four old paths still have callers: `empty-state.tsx` and `pdf-viewer.tsx` (re-exports of patterns), `action-button.tsx` (2 callers), `_components/action-form.tsx` `Field`, `inputClass`, `areaClass` (7 callers). `src/app/coordinator/spike-files/` is gone.

| Task | Item | Test first | Also | Done when |
| :---- | :---- | :---- | :---- | :---- |
| R8.1 | Layer rule | The lint run fails on each of the 17 files before the fix | `eslint.config.mjs`: `no-restricted-imports` for `src/app/**/page.tsx` and `src/app/**/view.tsx` refuses `@/components/ui/*`, `lucide-react`, `motion/react` and `@base-ui*`, message "Pages use patterns only (DESIGN.md §7.1)." `/lab/` is out of scope. | The rule is on |
| R8.2 | Button pattern (R8-a A) | — | `src/components/patterns/button/index.tsx` with a `// Source:` comment exports `Button` and `buttonVariants` from `ui/button`. The 15 views change only their import line. No visual change. | `pnpm lint` 0 errors on the 15 views |
| R8.3 | Landing page (R8-b A) | — | `feat/landing-page` merged first (PR #104, 5 Dec 2026), so R8 makes the fix. `src/app/page.tsx` imports 14 `lucide-react` icons: take them from the `glyphs` pattern (add the missing ones there). No visual change. No ignore entry. | `pnpm lint` 0 errors on `page.tsx` |
| R8.4 | Delete dead components | `pnpm typecheck` and `pnpm test` pass after each deletion | Delete the 6 files with no importer, and `docket.test.ts` and `stepper.test.ts` if they test only the old copies (check: the pattern tests cover the pattern). Check `components/banners` again for R7d.21. | No file imports a deleted path |
| R8.5 | Old paths with callers | The existing tests of each caller pass | Point each caller at its pattern (`empty-state`, `pdf-viewer`, `blocked-action` for `ActionButton`, `form-field` and `control` for `Field`). Then delete the 4 old files. | The 4 old paths are gone |
| R8.6 | Record refusal page (R8-c A) | The page shows the reason it gets (BR-18), names no role, and has "Go to my dashboard". Each of the 7 call sites still refuses before any data call (NFR-01). | Replace `src/app/_components/access-denied.tsx` (7 callers: 5 PR and defense pages, `submission-view.tsx`) with a `reason` prop on `AccessDeniedPage`. The title and the layout follow #94. Preview in `/lab/screens/DENIED` first, light and dark. | Gate UX-P-08 approved, then integrated |
| R8.7 | Locked sidebar reason (#96, R8-d A) | A click and a tap on a locked item show the reason (e2e at 768 px in the drawer). Hover and focus still show it. The drawer stays open. | Base UI Popover in `patterns/sidebar` (`LockedItem`): opens on hover, focus, click and tap; Escape closes it; `aria-describedby` stays. Second sentence for each `LOCKED` text, from SITEMAP §9 words. Each new text needs the owner. Preview in `/lab/patterns/sidebar`, light and dark. | Gate UX-P-08 approved, then integrated |
| R8.8 | Full validation (replaces R7d.22) | — | §4.5 on every route of `UI_UX_AUDIT.md` §5: both themes, all viewports, on the production build. Check pages first with a text check. Take shots only when the right interface is sure (owner rule, §13 R4 row). A 404 or an error is a real finding. Fill the §5 table. | The owner has the audit report |
| R8.9 | Definition of done | — | §14, each box with its evidence. Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e` and `pnpm build` on the last commit. | §13 row filled |

**Gate UX-P-08 (R8.6 and R8.7 only).** These two change what a user sees. Show both in one gate after R8.5, with the text checks and single shots that I look at. R8.1 to R8.5 change no pixel, so they need no gate. Their evidence is the lint, type check and test runs.

**Decision points for R8 (approved with the recommended options, 5 Dec 2026).**

| ID | Question | Options | Recommended |
| :---- | :---- | :---- | :---- |
| R8-a | 15 views import `Button` from `ui/button` (shadcn). DESIGN.md §7.1 says no direct shadcn import in a page. | A: a `button` pattern folder that exports the same `Button` and `buttonVariants`. B: allow `ui/button` in the rule and change DESIGN.md §7.1. | A. The documented rule stays, and each view changes one import line. |
| R8-b | `src/app/page.tsx` (landing page) is rewritten on `feat/landing-page` | A: ignore it in the rule until one branch merges, then fix it in the second branch. B: fix it on both branches now. | A. One fix, no merge conflict. |
| R8-c | The old Access Denied banner on 7 record pages (the right role, the wrong record) | A: one page: `AccessDeniedPage` with a `reason` prop, previewed at UX-P-08. B: keep the old banner. | A. The banner has the look that #94 replaced. The reason stays (BR-18). |
| R8-d | Issue #96 (a locked sidebar item shows no reason on a click or a tap) | A: build it in R8 (R8.7). B: keep it as its own branch. | A. R8.8 checks the sidebar on every route anyway. |

**Not in R8:** #97 and #85 (page speed, not the layer rule), #84 and #87 (they wait for the owner's rule decisions), the old lint warning `loadMilestoneContext` in `src/server/data/manuscript.ts`.

**Commit (when told):** `chore: enforce the page layer rule, remove old component paths (DESIGN.md §7.1)`

---

## 13. Results log

Fill one row for each validation run. Never write "pass" for a check you did not run.

| Date | Round | Commit | lint | typecheck | test | test:e2e | build | shots | contrast | keyboard | reduced motion | axe | Notes |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| 25 Nov 2026 | Baseline (§1 step 5) | `b1c38e4` + uncommitted docs | Pass (0 errors, 1 warning: unused `loadMilestoneContext` in `src/server/data/manuscript.ts`) | Pass | Pass (62 files, 612 tests) | Not run | Not run | — | — | — | — | — | Before any change |
| 25 Nov 2026 | 0, 1, 2.2 | Uncommitted | Not run again | Pass (inside `pnpm build`) | Not run again (no app code changed) | Not run | Pass (after a type fix in `playwright.lab.config.ts`) | Audit shots: 200 taken (light, 5 viewports, reduced-motion pass) | Not run (R1.1) | Probe: no visible focus (UX-001), no skip link | Pass (no animation exists) | Not run (package not approved) | Stage 1. P2 crashes (UX-009). Dev server fails on 7 routes (UX-037). |
| 25 Nov 2026 | H (H.1) | Uncommitted | Pass (0 errors, the same 1 warning) | Pass | Pass (63 files, 617 tests; the 2 viewer tests fail without the fix) | Pass (19, `E2E_PORT=3100` on the new build) | Pass | P2 desktop and tablet, storage 404 and CORS refusal (`ui-shots/round-h/`) | Not run (R1.1) | "Try again" is a real button | Not run | Not run | UX-009 fixed. A stale `.next/server/route-cache` from an older `next start` gave a CSS 404 until it was cleared. |
| 25 Nov 2026 | H (H.2) | Uncommitted | Pass (0 errors, the same 1 warning) | Pass | Pass (64 files, 625 tests) | Pass (19, `E2E_PORT=3100`) | Pass | Focus close-ups (`ui-shots/round-h/focus-*.png`) | Not run (R1.1) | Probe: `outline-style: solid` on links, buttons and Coordinator fields | Not run | Not run | UX-001 fixed. UX-002 stays for R1. |
| 25 Nov 2026 | 2 (Task 2.1) | Uncommitted | Pass (0 errors, the same 1 warning) | Pass | Pass (65 files, 631 tests) | Pass (20, `E2E_PORT=3100`; `/lab` is 404) | Pass | `pnpm lab:shots lab`: 11 shots, light and dark | Not run (R1.1) | Not run | Pass (no animation) | Not run | Dark shows the old shadcn values until R1.1 |
| 25 Nov 2026 | R1 (build preview) | Uncommitted | Pass (0 errors, the same 1 warning) | Pass | Pass (70 files, 835 tests) | Not run (no live page changed; runs at R1.5) | Pass (compiled CSS has the dark set) | `pnpm lab:shots r1`: 110 shots, 0 errors | Pass (light and dark, `contrast.test.ts`) | Not run (at the gate) | Pass (reduced-motion pass) | Not run (package not approved) | Light look pixel-identical. Button `link` variant now uses `--link` (same color in light). |
| 26 Nov 2026 | R1.5 (integrate) | `c7ddc09` + uncommitted (`ui/r1-integrate`) | Pass (0 errors, the same 1 warning) | Pass | Pass (71 files, 874 tests; `brand-tokens.test.ts` merged into `tokens.test.ts`) | Pass (23, `E2E_PORT=3100` on the new build, with 3 new theme tests) | Pass | Before and after of LOGIN, S1, A1, P1, C1 (`ui-shots/r1.5-before/`, `ui-shots/r1.5-compare/`). `LAB_LIVE=1` audit: 356 shots, light and dark, 5 viewports (`ui-shots/r1.5-live/`). Only known errors: C10 and PROCESS 404 (no route yet), P2 storage 404 (UX-009 demo commit). | Pass (light and dark, `contrast.test.ts`) | Probe on LOGIN and S1, both themes: every stop has a 2 px solid outline and the soft ring. The maroon "Sign in" button shows a maroon outline, not gold (§10): note for R7. No skip link yet (R2). | Pass (reduced-motion pass) | Not run (package not approved) | Every screen renders in dark with readable text. For R7: blocked buttons faded with `opacity-60` read weaker in dark (UX-008); the outline `Button` keeps shadcn `dark:` classes; "PST" labels (UX-021). |
| 26 Nov 2026 | R2 (preview and R2.8 integrate) | `9d663dd` + uncommitted (`ui/r2-shell`) | Pass (0 errors, the same 1 warning) | Pass | Pass (77 files, 963 tests) | Pass (27, `E2E_PORT=3100`, with 4 new shell tests) | Pass | `pnpm lab:shots r2`: 121 shots, 0 errors. `LAB_LIVE=1` audit: 352 shots, light and dark (`ui-shots/r2-live/`). Only known errors: C10 and PROCESS 404, P2 storage 404. | Pass (`contrast.test.ts`) | e2e `shell.spec.ts`: skip link first, Escape closes the sheet and the drawer, focus returns | Pass (reduced-motion pass) | Not run (package not approved) | A first full unit run under load (screenshots in parallel) had 4 data-layer timeouts; alone it passes. UX-D-16 addition (fixed-height slot): 77 files, 969 tests; e2e 27; `lab:shots r2` 121 shots, 0 errors; before and after in `ui-shots/r2-feedback-compare.png`. |
| 26 Nov 2026 | R3 (build preview) | `b72ff4a` + uncommitted (`ui/r3-patterns`) | Pass (0 errors, the same 1 warning) | Pass | Pass (84 files, 1030 tests; run alone) | Pass (27, `E2E_PORT=3100` on the new build; the top bar now imports `SheetPopup` from `side-sheet`) | Pass | `pnpm lab:shots r3`: 242 shots, 0 console errors, all HTTP 200 (`ui-shots/r3/`) | Not run again (no color token changed; `--scrim` is a backdrop) | Playwright walk of the 7 `/lab` pages: 33 of 33 checks (sort headers and `aria-sort`, row actions, blocked reason on focus, long title on focus, 48 px compact rows, KPI links, inbox list, dialog focus start A and B, focus trap, Escape, focus return, composer Escape and focus return, no layout move, sheet trap and focus return, field error link) | Pass (reduced-motion pass in `lab:shots`) | Not run (package not approved) | New R3-i (blocked action in a compact row). No live page changed except the top-bar import. After feedback passes 1 and 2 (collapsible groups, column widths, option-B pages removed): test 84 files, 1034 tests; walk 36 of 36; `lab:shots r3` 176 shots, 0 console errors, all HTTP 200. |
| 26 Nov 2026 | R3.10 (integrate) | `020802c` + this commit (`ui/r3-patterns`) | Pass (0 errors, the same 1 warning) | Pass | Pass (85 files, 1053 tests, run alone, before the Gate 1b label fix; after it only `dialog`, `form-contract` and `milestones` data tests ran: all pass) | Pass (28, `E2E_PORT=3100` on the production build, with the new confirm-dialog test; blocked path only, see §10.2 gaps) | Pass | `LAB_LIVE=1` audit into `ui-shots/r3-live/`: **stopped by the owner after 80 shots** (desktop light and dark, part of laptop light). "Saved" is not "passed": many pages show errors (missing routes; dev server error screens, because files changed during the run). The full audit is deferred to R7d (§4.5.1); these 80 shots are not evidence. | Not run again (no color token changed) | Production walk of C2 and C4: labels, 44 px and 36 px fields, linked hints, 40 px slots, solid outlines (except the Chrome calendar button in the date field, as before), a blocked Verify takes focus and opens no dialog. No live dialog walk (no open permanent action in the dev data). | Not run (shots stopped) | Not run (package not approved) | Gate 1b: owner kept "Endorse and lock manuscript" and asked to fix the mismatch: new read-only `gate1bLocksOnEndorse`. |
| 26 Nov 2026 | R4 preview (R4.1 to R4.5) | `8a24508` (`ui/r4-student`, on `a140e36`) | Pass (0 errors, the same 1 warning) | Pass | Pass (88 files, 1083 tests, run alone). The new R4 tests failed first with the patterns removed. | Not run (no live page changed) | Not run (no live page changed) | `pnpm lab:shots r4` **stopped by the owner** after 69 of 110 shots: not checked, not evidence. Owner, 26 Nov 2026: take shots only when the right interface is sure. Instead: a text check of the 10 R4 page links on the dev server (HTTP 200, the expected content, no error overlay) and 4 single shots that I looked at (PROCESS at 1280 px and 390 px, task list, step-by-step). | Not run (no color token changed; tone tokens only) | Pass (`/lab`, DOM checks): group and step buttons reachable in order, 2 px solid outline, Enter and Space toggle `aria-expanded` and the region, "Show all steps" opens 4 of 4, `<details>` opens from the keyboard | Pass (chevron transition 0 s with `reducedMotion: "reduce"`) | Not run (package not approved) | The dev server kept an old `loading/index.tsx` after an in-place Python write (HTTP 200 with an error overlay). An edit with the Edit tool reloaded it. The 390 px shot showed the stepper past the right edge: PROCESS hides it below 640 px. |
| 26 Nov 2026 | R4.6 (integrate) | `f4f9ded` (`ui/r4-student`) | Pass (0 errors, the same 1 warning) | Pass | Pass (89 files, 1086 tests, run alone, before and after the S3 `cn()` fix) | Pass (32, `E2E_PORT=3100` on the production build, with the 4 new PROCESS role tests; run again after the fix: 32 pass) | Pass | No batch (owner rule, §13 R4 preview row). Live check on the production build, student session: PROCESS and S3 in light and dark, HTTP 200, no console error, DOM content as expected; 1 shot of each in light that I looked at. It found the S3 border defect, now fixed and checked again. | Not run (no color token changed) | Not run again on the live pages (the `/lab` walk covers the same patterns) | Not run on the live pages | Not run (package not approved) | `GET /forms/TDW-07.doc`: 200, `application/msword`. |
| 26 Nov 2026 | R5 preview (R5.1 to R5.8) | Uncommitted (`ui/r5-workspace`, on `86738b9`) | Pass (0 errors, the same 1 warning) | Pass | Pass (95 files, 1144 tests, run alone). The new R5 tests failed first (no pattern yet). | Not run (no live page changed) | Pass (production build, before the last pattern fixes; `/lab` is 404 there by design) | No batch (owner rule). Text check of 24 `/lab` links on the dev server: HTTP 200, the expected content, no error text. 1 shot of each page that I looked at (6 pages; the workspace as S2, A2 and P2; 800 px with R5-a A and B). | Not run (no color token changed) | Pass, 21 of 21 (Playwright on `/lab`): feed tabs (arrows, Home, End), Reply open, focus, Escape, focus return, pending, "p. 14" link (B) and in place (A, clamped, focus on the page), gate dialog focus on Cancel, Escape, focus return, blocked gate opens nothing, Return composer focus and Escape, Page Up, Page Down, Home, End, white page in dark, load error with no page controls, 800 px tabs and side sheet | Not run (no batch) | Not run (package not approved) | The old dev server on port 3000 (not started by me) logs `EPIPE` errors and compiles the viewer chunk slowly; it works after a wait. |
| 26 Nov 2026 | R5 feedback pass 1 | Uncommitted (`ui/r5-workspace`) | Pass (0 errors, the same 1 warning) | Pass | Pass (95 files, 1144 tests, run alone) | Not run (no live page changed) | Not run again | Text check of 21 `/lab` links: HTTP 200, the expected content, no `sticky` or `fixed` class in the workspace. 2 shots that I looked at (S2 working at 1280 px, S2 first day at 800 px). | Not run (no color token changed) | Not run again (the removed options had their own checks; the kept paths did not change) | Not run | Not run (package not approved) | Upload not sticky; options not chosen removed. |
| 26 Nov 2026 | R5.9 (integrate) | `eff07da` + uncommitted (`ui/r5-workspace`) | Pass (0 errors, the same 1 warning) | Pass | Pass (95 files, 1159 tests, run alone). The new contract, title and identity tests failed first. | Pass (32, `E2E_PORT=3100` on the production build) | Pass | No batch (owner rule). Live check on the production build with the saved sessions: S2, A2 and P2 HTTP 200, no console error, one shot of each that I looked at. Forms on the contract, blocked reasons shown. P2 demo commit has no stored file (known since R1.5): the error shows, "Try again" fails, then "If it still does not load, ask the Student to upload it again." shows and the page controls stay hidden. | Not run (no color token changed) | Not run on the live forms (no open action in the dev data); the `/lab` walk covers the patterns | Not run | Not run (package not approved) | Gate 1a dialog title fixed ("the manuscript", not "the proposal"). |
| 27 Nov 2026 | R6 preview (R6.1 to R6.7) | Uncommitted (`ui/r6-forms`, on `8b020e8`) | Pass (0 errors, the same 1 warning) | Pass | **Part only:** the 5 new R6 test files, `states`, `contrast`, `patterns`, `form-contract`, `commit-selector` (10 files, 218 tests, all pass). The new R6 tests failed first (no pattern yet). The full run is not done. | Not run (no live page changed) | Not run | No batch (owner rule). The 5 pages on the dev server: HTTP 200, no console error. One viewport shot of 4 pages that I looked at; it found the hidden strike on the mono digits 3 to 6 (fixed: text font, 2 px strike). | Not run (no color token changed) | Pass, 15 of 15 (Playwright on `/lab`): date grid focus start, arrows, Home, PageDown, Enter on a blocked day does nothing, Enter chooses, hidden input value, solid focus outline; stepper + and the total, 48 px stepper, Save then the paper line; verdict dialog title, focus on Cancel, Escape and focus return, a blocked Record verdict opens nothing | Not run | Not run (package not approved) | The walk found the `noValidate` bug in `defense-form`. |
| 28 Nov 2026 | R6.9 (integrate) | This commit (`ui/r6-forms`, on `8b020e8`) | Pass (0 errors, the same 1 warning) | Pass | **Pass (full run: 100 files, 1212 tests).** The new `defensePage` members and `listSlots` names tests failed first. `form-contract`: the Record verdict check now follows the `verdict` pattern (same rule: the action runs only from the `ConfirmDialog`). | Pass (32, `E2E_PORT=3100` on the production build) | Pass (inside `test:e2e`) | No batch (owner rule). Live on the dev server with the saved sessions: A4, P3, S4, A3 HTTP 200, no console error; one A4 shot that I looked at (UX-039 fixed). A5 and P4 not reachable (no defense in the dev data). | Not run (no color token changed) | The `/lab` walk (R6 preview row) covers the patterns; not run on the live pages | Not run | Not run (package not approved) | One-time S4 cookie error with the old student session (§10.7). |
| 28 Nov 2026 | Baseline R7a (§1 step 5) | `d50f1f2` (`ui/r7-student`) + the R7.0 brief (docs only) | Pass (0 errors, the same 1 warning) | Pass | Pass (full run: 100 files, 1212 tests) | Not run | Not run | — | — | — | — | — | Before any R7a change. PR #81 still open. |
| 28 Nov 2026 | R7a preview (R7a.1 to R7a.9) | Uncommitted (`ui/r7-student`, on `d50f1f2`) | Pass (0 errors, the same 1 warning) | Pass | **Pass (full run alone: 108 files, 1255 tests).** The D-1, D-2, PROCESS, `tabs`, `slot-list` declined, S2 to S6 and shell tests failed first; the S1 view tests were written after the view. | Pass (32, `E2E_PORT=3100` on the production build). The first run failed `shell.spec.ts` (the sidebar fallback showed locked items that then changed); fixed (§11.1 R7a.8), then 32 pass. | Pass (inside `test:e2e`). The first build failed: the `RoleGate` fallback read the URL under Cache Components; fixed. | No batch (owner rule). Text check of 26 `/lab` states on the dev server: HTTP 200, the expected text, no error. It found 4 stale dev modules (the known fact; a content change reloaded each one). One light shot of S1, S2, S3, S4, S5, S6 that I looked at: it found a repeated S6 reason (fixed). Live on the production build: the 6 Student routes HTTP 200, no console error, the old markup (as §11 step 6 asks). | Not run (no color token changed) | Pass, 10 of 10 (Playwright on `/lab`): tabs arrows, wrap, Home, End, solid focus outline; "Request this slot" opens with focus in Agenda, Escape closes; "Edit title" opens with focus in the field, Escape closes and focus returns; the locked "Edit title" is focusable, `aria-disabled`, with a described reason. Focus return after the request form closes was added after the walk, not walked again. | Not run | Not run (package not approved) | Shell timing: §11.1 R7a.8. |
| 28 Nov 2026 | R7a feedback pass 1 | Uncommitted (`ui/r7-student`) | Pass (0 errors, the same 1 warning) | Pass | Pass (full run: 110 files, 1268 tests). The PROCESS checklist, `pdf-viewer` scroll, `loading` color and caption, and `reveal` tests failed first; the `tabs` scroll-bar test is a guard written after the fix. | Pass (32, `E2E_PORT=3100`) | Pass (inside `test:e2e`) | No batch. Text checks on the dev server; a browser check of the S2 viewer (12-page mock: scroll to half gives page 7, End gives page 12 after a fix, Home 1, 2× Page Down 3, no page buttons), the S4 tab list (no overflow), the S4 request form (it grows in about 200 ms; Escape returns focus); shots of PROCESS, S4, S2 viewer and the dark loading blocks that I looked at. | Not run (the new `--skeleton` token is a block color, checked by `loading-visible.test.ts`) | See the browser check | Not run | Not run (package not approved) | The End bug (the last pages never reach the top of the region) was found in the browser check and fixed. |
| 28 Nov 2026 | R7a feedback pass 2 and the PROCESS records | Uncommitted (`ui/r7-student`) | Pass (0 errors, the same 1 warning) | Pass | Pass (full run: 110 files, 1270 tests). The records tests failed first. | Not run again (last run passed in feedback pass 1) | Not run again | Browser check: the wheel at the last PDF page scrolls the page down, at the first page up. Text check of `/lab/screens/PROCESS?at=3` and `at=4`: HTTP 200, ticks shown, no error. | Not run | Not run | Not run | Not run | GitHub issue #86 opened (paper custody). |
| 30 Nov 2026 | Baseline R7a.10 (§1 step 5) | `4b17a7d` (`ui/r7-student`, the R7a preview, committed by the owner's instruction) | Pass (0 errors, the same 1 warning) | Pass | Pass (full run: 110 files, 1280 tests) | Not run | Not run | — | — | — | — | — | Before any R7a.10 change. PR #81 still open. The runner was not started (`scripts/agents.sh` with an unknown argument only made the worktrees, which existed). |
| 30 Nov 2026 | R7a.10 (DESIGN.md v0.9, title lock option A, integrate) | `428f7a6` (`ui/r7-student`) | Pass (0 errors, the same 1 warning) | Pass | **Pass (full run: 111 files, 1289 tests).** Failed first: the 4 title-lock tests (`students`, `tracker`), the S1 lock text, the S2 revision slot, the 2 `ScanUploader` contract tests. Written as guards and passed at once (the preview had built the code): the S1 Docket form link in the view (D-5), the S3 History tab (D-3). | Pass (32, `E2E_PORT=3100` on the production build) | Pass | No batch. Live on the production build with the saved student session: S1, PROCESS, S2, S3, S4, S6 HTTP 200, no console error, no error text, the expected texts; S5 has no defense in the dev data (`/lab` only). One light shot each of S1 and S3 that I looked at: one maroon action on S1, "Edit title" open (manuscript unlocked), S3 History tab and closed groups. | Not run (no color token changed) | Not run again on the live pages (the R7a `/lab` walk covers the same controls) | Not run | Not run (package not approved) | §4.4 check found the S2 revision items (`RevisionPanel`, FR-REV-13) missing from the new loader: restored. `ScanUploader` is also on A1: it now shows the same pending button and slot there. |
| 30 Nov 2026 | Baseline R7a.11 (§1 step 5) | `428f7a6` (`ui/r7-student`) + the R7a.11 plan (docs only) | Pass (0 errors, the same 1 warning) | Pass | Pass (full run: 111 files, 1289 tests) | Not run | Not run | — | — | — | — | — | Before any R7a.11 change. PR #81 still open. The runner was not started. |
| 30 Nov 2026 | R7a.11 (navigation quick fix) | Uncommitted (`ui/r7-student`, on `428f7a6`) | Pass (0 errors, the same 1 warning) | Pass | **Pass (full run: 111 files, 1296 tests).** The 7 `staysOnCurrentPage` tests failed first. | **Pass (36, `E2E_PORT=3100` on the production build)**, 4 new in `shell.spec.ts`. A first run had 35: an edit had cut the C4 confirm-dialog test; it is restored and the full run is repeated. The current-page and drawer tests failed first on the old build; the C4 query test is a guard. The skeleton test fails with the prefetches blocked (checked by a script). | Pass | No shots (no look changed). Measurements on the production build: §11.6. | Not run (no color token changed) | Not run (no control changed; Ctrl and middle click are in the e2e tests) | Not run | Not run (package not approved) | Step 3 not needed for the sidebar. The drawer change in `nav-drawer.tsx` is the owner's choice (UX-D-17). |
| 30 Nov 2026 | Baseline R7b (§1 step 5) | `4b06ee1` (`ui/r7-adviser`) | Pass (0 errors, the same 1 warning) | Pass | Pass (full run: 111 files, 1296 tests) | Not run | Not run | — | — | — | — | — | Before any R7b change. PR #81 still open. The runner was not started. |
| 30 Nov 2026 | R7b preview (R7b.1 to R7b.6) | Uncommitted (`ui/r7-adviser`, on `4b06ee1`) | Pass (0 errors, the same 1 warning) | Pass | **Pass (full run: 117 files, 1340 tests).** Failed first: D-4b (2), D-7 (2), D-8 (2), the loader (module missing), and each view test file (A1 to A5, module missing). 3 test checks were too loose or wrong and were corrected (button class variants, the empty-log caption, the overview links); no view change came from them. | Pass (54, `E2E_PORT=3100` on the production build) | Pass | No batch. Text check of 20 `/lab/screens/A*` states on the dev server: HTTP 200, the expected text, no error text (1 miss was the React `<!-- -->` marker, checked by hand). The 5 `page.r7b.tsx` loaders rendered through a temporary route with the saved Adviser session (A1, A2, A3, A4: HTTP 200, the expected title; A5: no defense in the dev data); the temporary route is deleted. One shot of A1, A2, A3 (one and all), A4 (and the open sheet), A5 (open and Final) that I looked at: it found the A3 overview action column cut off at the table edge and a maroon selected chip (fixed: the name is the link; the chip is neutral). | Not run (no color token changed) | Pass (Playwright on `/lab`): A1 queue order and rings; A2 Return opens the composer, Escape closes it and focus returns, the gate dialog opens on Cancel and Escape returns focus; A3 tabs arrows, End; A4 sheet focus trap, Escape returns focus to "Publish a slot"; A5 score stepper arrows, the ring on the whole stepper (R6). | Not run | Not run (package not approved) | §11.7. The live Adviser pages keep their old markup. |
| 1 Dec 2026 | R7b.7 (integrate) | This commit (`ui/r7b-integrate`, on `5674992`) | Pass (0 errors, the same 1 warning) | Pass | Pass (full run on the final code: 121 files, 1375 tests). Baseline before the change: 120 files, 1369 tests. | Pass (58, `E2E_PORT=3100` on the production build). The first run had 1 failure: the old "Dashboard" heading for the Adviser. | Pass (inside `test:e2e`) | No batch. Live check: §11.9. | Not run (no color token changed) | Not run again on the live pages (the R7b `/lab` walk covers the same controls) | Not run | Not run (package not approved) | The A3 table overflow at 1280 px was found and fixed. |
| 1 Dec 2026 | R7c preview (R7c.1 to R7c.5) | This commit (`ui/r7c-panel`, on `662a23d`) | Pass (0 errors, the same 1 warning) | Pass | **Pass before the last fix** (full run: 125 files, 1401 tests). After the review-view fix only `p2-review` and `a2-review` ran (18 tests, pass) and the type check passed; the full run after the fix was stopped by the owner, so it is **not run**. | Pass (58, `E2E_PORT=3100`), before the last fix; not run after it | Pass (inside `test:e2e`), before the last fix | No batch. §11.10. | Not run (no color token changed) | Pass, 17 of 17 (Playwright on `/lab`) | Not run | Not run (package not approved) | The smoke check found the plain-function bug (fixed, test first). |
| 2 Dec 2026 | R7c.6 (integrate) | Uncommitted (`ui/r7c-panel`, on `da3b5be`) | Pass (0 errors, the same 1 warning) | Pass | **Pass (full run: 126 files, 1410 tests).** Baseline (1 Dec 2026, first full run after the review-view fix): 125 files, 1405 tests. `p-loading` (5) and the moved verdict check failed first. | Pass (59, `E2E_PORT=3100` on the production build), with the new Panel skeleton test (a guard) | Pass (inside `test:e2e`) | No batch. Live check: §11.12 (P1 to P4, A5, port 3200). | Not run (no color token changed) | Not run again (the R7c `/lab` walk covers the same controls) | Not run | Not run (package not approved) | Seed run on the Neon dev branch (owner: "proceed"). |
| 3 Dec 2026 | R7c.6 A5 identity fix | Uncommitted (`ui/r7c-panel`, on `c6d76b0`) | Pass (0 errors, the same 1 warning) | Pass | **Pass (full run: 126 files, 1412 tests).** The 2 new A5 tests failed first. | Not run (no route or loading file changed; CI runs it) | Pass (production build) | Live: A5 on the seeded defense, port 3200 (§11.12). | Not run | Not run | Not run | Not run | Sessions saved again (`--project=setup`), see the §11.12 finding. |
| 3 Dec 2026 | R7d.2 to R7d.5 (fixes, with #93) | Uncommitted (`ui/r7d-coordinator`, on `b911f74`) | Pass (0 errors, the same 1 warning) | Pass | **Pass (full run: 130 files, 1454 tests).** Each new test failed first. | Pass (59, `E2E_PORT=3100`, production build) | Pass (inside `test:e2e`) | Live: the proxy redirect and the security headers, port 3200 (§11.13) | Not run | Not run | Not run | Not run | The session refresh is not proven live (§11.13). |
| 4 Dec 2026 | R7d.10 (gate 1 validate: LOGIN, C1, C2, C9, C10) | Uncommitted (`ui/r7d-coordinator`, on `3c90ad4`) | Pass (0 errors, the same 1 warning) | Pass | **Pass (full run: 137 files, 1509 tests).** The new tests failed first (`listAudit`, C9, C10, date field, stacked wrap). | Pass (59, `E2E_PORT=3100`, production build) | Pass (inside `test:e2e`) | `pnpm lab:shots r7d` to `ui-shots/r7d-gate1/`: 264 shots, light and dark, 5 viewports, all HTTP 200, 0 console errors | Pass (`contrast.test.ts` in the full run) | **Pass after 1 fix (21 of 21):** LOGIN order and rings; C1 KPI by Enter (`?q=`); C2, C9 Add and C9 Edit sheets (focus in, Tab loop, Escape, focus back); C9 Deactivate confirm; C10 calendar (open, arrows, pick, Escape, focus back). Fixed: the C9 Edit sheet let Tab leave it after Cancel. | Pass (the `-reduced` shots) | Not run (package not approved) | Live audit not run: C3 to C8 and SV come in gate 2, so their routes still show the old screens. |
| 4 Dec 2026 | R7d.11 (integrate gate 1, D-16) | Uncommitted (`ui/r7d-coordinator`, on `3c90ad4`) | Pass (0 errors, the same 1 warning), before the C10 width change; after it, eslint on the 2 changed files | Pass (inside `pnpm build`) | **Not clean on the last code.** Full run 137 files, 1514 tests pass before the C10 width change. One full run after it: 3 tests failed after about 10 s each (templates, accounts, reminders), cause not confirmed (the machine was busy). The rerun has no result (session ended). C10 view test 8 of 8. | Pass (60, `E2E_PORT=3100`), before the C10 width change | Pass (after the change) | `ui-shots/r7d-gate1-live/`: 66 live shots, 0 errors, before the change | Pass (in the last full green run) | Not run again | Pass (the `-reduced` shots) | Not run | |
| 4 Dec 2026 | R7d.12 (inbox pattern) | Uncommitted (`ui/r7d-coordinator`, on `3c90ad4`) | Pass (eslint on the changed folders and test files) | Pass | **Partial:** `tests/unit/components` and `tests/unit/screens`, 68 files, 816 tests pass. The full run was not run. | Not run | Not run | Browser check of `/lab/patterns/inbox` at 3 widths, 0 console errors (no lab shots) | Not run (no color token changed) | Zoom by keyboard only (Enter on "Zoom in"); no full walk | Not run | Not run | |

| 5 Dec 2026 | Baseline gate 2 session 1 (§1 step 5) | `4aa6828` (`ui/r7d-gate2`) | Pass (0 errors, the same 1 warning) | Pass | Pass (full run: 137 files, 1520 tests) | Not run | Not run | — | — | — | — | — | Before any change. |
| 5 Dec 2026 | Gate 2 session 1 (§11.23) | Uncommitted (`ui/r7d-gate2`, on `4aa6828`) | Pass (0 errors, the same 1 warning) | Pass | **Pass (full run: 141 files, 1549 tests).** | Pass (60, `E2E_PORT=3100`, production build). A first run had 5 failures: a leftover dev server held port 3100. | Pass (inside `test:e2e`) | `/lab/screens/C4`: 81 shots at 4 widths, then 10 retakes after the fixes. All 200. Console errors only on the broken-scan state (the expected 404). | Not run (no color token changed) | Browser walk of the Verify dialog, the Return composer and the focus after each. No full walk. | In the shot run | Not run | |
| 5 Dec 2026 | Gate 2 session 2 (§11.24) | Uncommitted (`ui/r7d-gate2`, on `4aa6828`) | Pass (0 errors, the same 1 warning) | Pass | **Pass (full run: 147 files, 1595 tests).** | Pass (60, `E2E_PORT=3100`, production build) | Pass (inside `test:e2e`) | `/lab/screens/C5`, `C6`, `C7`: 80 shots at 2 widths, all pass. Browser walk: focus after each action, page overflow 0 at 5 widths on C5 (after the fix), C6, C7, 0 console errors. | Not run (no color token changed) | Focus walk of the main actions only; the full walk is R7d.20 | Not run | Not run | |
| 5 Dec 2026 | Gate 2 session 3 (§11.25) | Uncommitted (`ui/r7d-gate2`, on `ee20bbd`) | Pass (0 errors, the same 1 warning) | Pass | **Pass (full run: 151 files, 1621 tests).** | Pass (60, `E2E_PORT=3100`, production build) | Pass (inside `test:e2e`) | `/lab/screens/C3`, `C8`, `SV`: 70 shots at 2 widths, all pass. Browser walk: side-sheet focus stays inside and returns, no page overflow and no cut text at 5 widths, no console error. | Not run | Part (side sheets and main buttons; full walk is R7d.20) | Not run | Not run | Preview only; nothing routed. |
| 5 Dec 2026 | Gate 2 validation, R7d.20 (§11.26) | Fixes uncommitted (`ui/r7d-gate2`, on `f1df675`) | Pass (0 errors, the same 1 warning) | Pass | **Pass (full run: 151 files, 1628 tests).** | Pass (60, `E2E_PORT=3100`, production build) | Pass (inside `test:e2e`) | Pass: 429 (5 viewports, light and dark) | Pass (inside `test`) | Pass for the walk of §11.26. Inbox record selection not checked. | Pass: 39 images with reduced motion | Not run | Gate 2 shown. Nothing routed. |
| 5 Dec 2026 | Gate 2 owner changes (§11.27) | Uncommitted (`ui/r7d-gate2`, on `f1df675`) | Pass (0 errors, the same 1 warning) | Pass | **Pass (full run: 152 files, 1640 tests).** | Pass (60, `E2E_PORT=3100`, production build) | Pass (inside `test:e2e`) | C6 to C8: 165, all 200. 4 console errors from the screenshot tool | Pass (inside `test`) | Part: add and remove a rubric line | Part: inside the 165 shots | Not run | Preview only; nothing routed. |
| 5 Dec 2026 | Gate 2 integration, R7d.21 (§11.28) | `ui/r7d-gate2` | Not run on the final code (owner: skip). Last run before the C4 tab fix: pass, 1 old warning | Pass | Related tests only on the final code (owner: skip the full run). Last full run, before the C4 tab fix: 153 files, 1643 tests pass | Pass (60, `E2E_PORT=3100`, production build) | Pass (inside `test:e2e`) | No live shots: the owner skipped them; R7d.22 paused | Not run on the final code | Not run | Not run | Not run | C3 to C8 and SV are live |
| 5 Dec 2026 | Gate 2 before the pull request (merge of `dev` with PR #102, the #83 text fixes) | `3969f20` (test), `0e4315d` (test:e2e, docs only since) | Pass (0 errors, the same 1 warning) | Pass | **Pass (full run: 164 files, 1808 tests).** | Pass (69, `E2E_PORT=3100`, production build, signed-in tests on the Neon `dev` branch) | Pass (inside `test:e2e`) | No shots (R7d.22 folds into R8.8) | Not run | Not run | Not run | Not run | Migration `0016` applied to the Neon `dev` branch. The merge had no text conflict. |
| 5 Dec 2026 | Baseline R8 (§1 step 5) | `88dc518` (`ui/r8-cleanup`, made from `ui/r7d-gate2`) | Pass (0 errors, the same 1 warning) | Pass | Pass (full run: 166 files, 1820 tests) | Not run | Not run | — | — | — | — | — | Before any R8 change. PR #103 (gate 2) still open. The database in `.env.local` has all 17 migrations, so no `db:migrate`. |
| 5 Dec 2026 | R8.1 to R8.5, R8.6 and R8.7 previews (gate UX-P-08 shown) | Uncommitted (`ui/r8-cleanup`, on `88dc518`) | Pass (0 errors, the same 1 warning). Before the fix the new rule refused all 16 files (the §12 count of 17 was a miscount; it is also 16 on `3969f20`) | Pass | **Pass (full run: 166 files, 1822 tests).** `pnpm typecheck` and the full `pnpm test` ran after each of the 5 deletion units. Failed first: `layer-rule` (6 of 7 with the rule off), the 3 R8.6 `reason` tests, the R8.7 popover-trigger test. The other new checks are guards. | Pass (78, `E2E_PORT=3100`, production build) | Pass (inside `test:e2e`) | No batch (owner rule). Text check on the dev server (port 3300): `/lab`, `/lab/patterns/button`, `/lab/patterns/sidebar`, `/lab/screens/DENIED` HTTP 200, the expected text. It found a 500 on DENIED (draft data in a client module; fixed: `r8-drafts.ts`). 3 shots that I looked at: R8.6 light and dark, R8.7 dark at 1280 px, R8.7 in the drawer at 768 px. | Not run (no color token changed) | Pass, 20 of 20 (Playwright on `/lab/patterns/sidebar`): click, keyboard focus, hover and tap open the reason; Escape and blur close it; focus stays on the item; solid outline; a second click closes; at 768 px in the drawer a tap opens it, the drawer stays open after the tap, the first Escape and a tap elsewhere. The walk found the focus-then-click bug (fixed: open on `:focus-visible` only). 0 console errors. | Not run | Not run (package not approved) | Not integrated: R8.6, R8.7 and the `ActionButton` move wait for UX-P-08. Extra clean-up: the 4 re-exports in `src/components/status/` (marked "R8 removes this file"). |
| 5 Dec 2026 | UX-P-08 integrate (R8.6, R8.7, `ActionButton` move) | Uncommitted (`ui/r8-cleanup`, on `88dc518`) | Pass (0 errors, the same 1 warning) | Pass | **Pass (full run: 166 files, 1847 tests).** Failed first: `record-refusal` (the 7 call sites, 21 tests), `RECORD_REASON`, the `small` size. 3 checks moved from the deleted `action-button.test.ts` to `patterns.test.ts`. | **Pass (80, `E2E_PORT=3100`, production build).** The 2 new R8.7 tests (click and keyboard focus on desktop; a tap in the drawer at 768 px, the drawer stays open) failed first on the build before the change. | Pass (inside `test:e2e`) | Live on the production build, Student session: the 2 own manuscripts open, 2 manuscripts of another thesis show the new page with "Your account is not linked to this manuscript." (HTTP 200); 1 shot that I looked at. Console: 4 CORS refusals of the Student's own PDFs from port 3100 (known since Round H, not R8). | Not run (no color token changed) | In the 2 new e2e tests | Not run | Not run (package not approved) | Approved 5 Dec 2026 ("Approve them"). |
| 5 Dec 2026 | R8.8 full validation | Uncommitted (`ui/r8-cleanup`, on `88dc518`, UX-P-08 integrated) | Not run (no code change since the row above) | Not run | Not run | Not run | Pass (`pnpm build` for the audit) | **363 shots** (`ui-shots/r8-live/`, all HTTP 200), after a text check of 34 entries. I looked at each contact sheet. | Not run (no color token changed) | Sidebar only (e2e, R8.7) | Pass (complete pages) | Not run (package not approved) | `UI_UX_AUDIT.md` §5.1: 8 findings, UX-041 to UX-048, none blocking R8. 2 Medium: sideways page scroll at 390 px from the stepper (S1, A1) and from the top bar with a long name (Panel Member pages). Console errors only from the PDF 404 of the dev data. R8 makes no visual change, so the fixes wait for the owner. |
| 5 Dec 2026 | R8.8 fixes UX-041 and UX-042 (owner: "Fix them now") | Uncommitted (`ui/r8-cleanup`, on `88dc518`) | Pass (0 errors, the same 1 warning) | Pass | **Pass (full run: 166 files, 1849 tests).** Failed first: the 2 new tests (`stepper` phone labels, `top-bar` name width). | **Pass (84, `E2E_PORT=3100`, production build).** 4 new checks: each portal home fits 390 px. The DOM probe on the build before the fix measured S1 486, A1 490 and P1 417 px; I did not run the new checks on that build. | Pass (inside `test:e2e`) | 4 shots that I looked at: S1, A1 and P1 at 390 px (390 px wide, no sideways scroll), S1 at 1280 px (no change). | Not run (no color token changed) | Not run | Not run | Not run (package not approved) | Pattern fixes in `stepper` and `top-bar`. DESIGN.md §5.1 and §8.2 updated. UX-043 to UX-048 stay open. |
| 5 Dec 2026 | R8.8 fixes UX-043 to UX-048 (owner: "Proceed those UX items") | Uncommitted (`ui/r8-cleanup`, on `88dc518`) | Pass (0 errors, the same 1 warning) | Pass | **Pass (full run: 167 files, 1854 tests).** All 6 new tests failed first. | **Pass (84, `E2E_PORT=3100`, production build).** | Pass (inside `test:e2e`) | 10 shots with DOM measures, 6 that I looked at: A1 at 1024 px (stepper on its own line), A3 at 768 px ("Last meeting" 0 px, hint shown), P1 at 1024 px (hint shown), C10 at 1024 px (full filter text), C7 at 390 px (sans labels), SV at 1440 px (no empty area). Hint hidden where nothing scrolls (A3 1280, C10 1440, C7 390). | Not run (no color token changed) | Not run | Not run | Not run (package not approved) | `queue-table` (fixed layout with a minor column, scroll hint, label font), `pdf-viewer` (error height), A1 row and C10 filters (`xl:`). Trade-off: A3 at 768 px scrolls in its frame instead of a blank band. Dark mode of the hint not checked. |
| 5 Dec 2026 | R8.9 (§14 boxes) and UX-049 | Uncommitted, on `b8c4298` (`ui/r8-cleanup`, pushed) | Pass (0 errors, the same 1 warning) | Pass | **Pass (full run: 167 files, 1854 tests).** The first full run had 7 failures in 4 data-layer files (`students.test.ts` and 3 others, PGlite); the rerun on the same tree passed, so I count it as flaky, not fixed. | **Pass (85, `E2E_PORT=3100`, production build).** The new UX-049 test failed on the build before the fix. | Pass (inside `test:e2e`) | 1 dark shot that I looked at (P1 at 1024 px: the shade shows). `/lab/motion` reveal demo on the dev server: HTTP 200, opens and closes, 0 console errors. | `contrast.test.ts` in the full run | **Tab walk, 27 routes, 540 stops, 0 issues** after the UX-049 fix (before: focus on `<body>` after each open locked-item popover) | R8.8 | Not run (package not approved) | §14: 10 of 11 boxes ticked; the WCAG box is partial (no axe). The "5 commands on the last commit" box: done on `993ac6d` (lint 0 errors, typecheck, 1854 tests, build, 85 e2e). Registry script: 40 of 40 patterns. UX-040 resolved (R5). |

---

## 14. Definition of done

- [x] Every route in `spec/SITEMAP.md` has a filled row in `UI_UX_AUDIT.md` §5. (R8.8, §5.1)
- [x] Every flow in `spec/USERFLOW.md` has a checked row in `UI_UX_AUDIT.md` §6. (R8.9, §6.1: by tests; no live walk with writes, UX-X-06)
- [x] Every pattern in the `DESIGN.md` §7.4 registry is in `src/components/patterns/`, with a `// Source:` comment, a props contract, tests and a `/lab` page. (R8.9 script: 40 of 40; `reveal` got its demo on `/lab/motion`; 5 show on shared pages: `brand`, `states`, `glyphs`, the screens)
- [x] Light and dark work on every screen. The contrast test passes. (R8.8 shots; `contrast.test.ts` in the full run)
- [x] Desktop, laptop and tablet are checked. Phones are checked as read only. (R8.8; phone overflow UX-041, UX-042 fixed)
- [ ] Keyboard, focus, screen-reader names, reduced motion and WCAG 2.2 AA are checked and recorded. **Partial (R8.9):** keyboard, focus and names by a Tab walk on 27 routes (540 stops, 0 issues after UX-049), reduced motion in R8.8. No axe run: the package is not approved. Not a full WCAG 2.2 AA audit.
- [x] Every round has an approved `UX-P-nn` record in `DESIGN_DECISIONS.md`. (UX-P-01 to UX-P-08)
- [x] No unapproved preview is integrated. (UX-P-08 approved; R8.8 and R8.9 fixes on the owner's word: "Fix them now", "Proceed those UX items", "do the R8.9 items and other fix")
- [x] Routes, flows, roles, access checks and data contracts are the same as before, except the approved `listAudit` read. (R8 against `88dc518`: no change in `src/server`, `db` or the proxy; one new route, `/lab/patterns/button`; the views add only the `PORTAL` constant)
- [x] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e` and `pnpm build` pass on the last commit. (`993ac6d`, 5 Dec 2026: 0 errors and the old warning, pass, 167 files and 1854 tests, 85, pass)
- [x] `DESIGN.md`, `UI_UX_AUDIT.md` and this file describe the code as it is. (R8.9)
