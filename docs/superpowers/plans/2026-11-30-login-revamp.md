# LOGIN revamp (R7d) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move `/login` and `/login/reset` onto the design system with the approved split brand panel (option B), and add the #88 error messages, with no change to sign-in behavior.

**Architecture:** A shared server component `AuthShell` draws the brand side (the vivid campus photo), the maroon rule, the theme switch and the footnote band. `view.tsx` composes the form side from patterns only, and `page.tsx` maps the `error` query value to a message. Pure helpers (`loginErrorMessage`, `signInFeedback`, `resetFeedback`) carry the logic, so unit tests need no browser.

**Tech Stack:** Next.js 16.4 (App Router, `next/image`), React 19 (`useActionState`), Tailwind tokens in `src/styles/tokens.css`, `motion/react` (through `Reveal`), Vitest (`renderToStaticMarkup`), Playwright, pnpm.

**Spec:** `docs/superpowers/specs/2026-11-30-login-revamp-design.md` (Approved v2). Visual reference: the canvas "LOGIN draft", artboard `Main` (https://claude.ai/artifact/2d1ZnmE4hk23L33w3NiuCS).

**Worktree and branch:** `C:/Users/Yushin/orca/workspaces/SPPQ/r7d-login`, branch `ui/r7d-login` (from `ui/r7-student` `d43139a`).

## Global Constraints

- Do not change `src/app/(auth)/login/actions.ts`, the rate limit (#57), the redirect after sign-in, or the linking rules (D-23).
- No new sign-in method. No self sign-up (FR-ACC-04).
- No PUP logo, seal or other logo shape (F1). Brand name "ThesIsko" only through `BrandMark`; do not retype the two-tone logo.
- No raw hex outside `src/styles/tokens.css` (DESIGN.md §7.1). Components use tokens, never `dark:` colour classes.
- The brand side is `aria-hidden`. All controls and all text a person must read are on the form side or in the footnote band.
- Fields are 44 px high (`h-11`) at every width on LOGIN and reset.
- Every error and every result shows in `FormFeedback` (3 lines). Field errors stay off.
- The root title "PUP CpE Thesis Progress" and `tests/e2e/home.spec.ts` do not change.
- UI text and comments follow ASD-STE100 (AGENTS.md §5).
- pnpm only. e2e runs with `E2E_PORT=3100`.
- **Commit steps run only when the owner says to commit** (AGENTS.md §2). No AI attribution lines. Until then, show the diff and the suggested message.
- **Gate (R7d):** Tasks 1 to 5 build the preview. Stop after Task 5. The owner approves `/lab/screens/LOGIN` before Task 6 changes the live pages.

## Copy (exact, from the spec)

| Key | Text |
| :---- | :---- |
| Headline (photo) | One clear path, from proposal to clearance. |
| Paragraph (photo) | Students, Advisers, Panel Members and the Coordinator see the same status, the same version and the next step. |
| h1 / subtitle | Sign in / Use the account the Coordinator made for you. |
| Note (footnote band) | Accounts are made by the CpE Thesis Coordinator. |
| Credit (footnote band) | Photo: PUP Mabini Campus by Patrick Roque, CC BY-SA 4.0, via Wikimedia Commons. Cropped and colour-edited. ("PUP Mabini Campus" links to https://commons.wikimedia.org/wiki/File:PUP_Mabini_Campus,_NLEX_Connector,_Teresa_drone_(Santa_Mesa,_Manila;_01-05-2026).jpg, "CC BY-SA 4.0" links to https://creativecommons.org/licenses/by-sa/4.0/) |
| `no_account` | This sign-in has no account. Only the Coordinator makes accounts. Ask the Coordinator. |
| `deactivated` | Your account is deactivated. Ask the Coordinator. |
| `account_not_linked` | This Google account is not linked to your account. Sign in with your email address and password, or ask the Coordinator. |
| Any other value | Sign-in did not complete. Try again, or ask the Coordinator. |
| Buttons | "Sign in" / pending "Signing in…"; "Sign in with Google"; "Forgot password"; "Send reset link" / pending "Sending…"; reset page "Set password" / pending "Saving…" |
| Titles | `/login`: "Sign in · ThesIsko". `/login/reset`: "Set a password · ThesIsko". |

## Review Focus

1. **A redirect error, then a new attempt.** `/login?error=no_account`, then a wrong password: only the wrong-password message shows. Test: `signInFeedback` in Task 3.
2. **An `error` value that is an array or empty** (`?error=a&error=b`, `?error=`). Expect the general message for a non-empty unknown value, and no message for an empty one. Test: `loginErrorMessage` in Task 3.
3. **Keyboard use of "Forgot password".** Focus moves to the reset email field on open, and back to the button on close. Test: e2e in Task 6.
4. **Dark mode contrast in the footnote band.** Note and credit pass 4.5:1 on the band ground in both themes. Test: contrast pairs in Task 1.
5. **Phone width.** At 390 px the page has no horizontal scroll and the photo band is 160 px high. Test: e2e in Task 6.

---

### Task 1: Footnote tokens

**Files:**
- Modify: `src/styles/tokens.css` (the `:root, .light` block at line 56 and the `.dark` block at line 129)
- Test: `tests/unit/components/contrast.test.ts`

**Interfaces:**
- Produces: CSS custom properties `--footnote-ground`, `--footnote-mid`, `--footnote-fg`, `--footnote-line`, `--footnote-node`, and Tailwind colours `footnote-ground`, `footnote-mid`, `footnote-fg`, `footnote-line`, `footnote-node` (in the `@theme inline` block).

- [ ] **Step 1: Write the failing test.** Add to the `TEXT` list: `["--footnote-fg", "--footnote-ground"]`, `["--footnote-fg", "--footnote-mid"]`. Add one `it("defines every footnote token in light and dark")` that checks each of the five names resolves in both blocks.
- [ ] **Step 2: Run.** `pnpm test tests/unit/components/contrast.test.ts`. Expected: FAIL (tokens not defined).
- [ ] **Step 3: Add the tokens.** Light: ground `var(--color-maroon-100)`, mid `var(--color-maroon-50)`, fg `var(--color-maroon-700)`, line `rgb(128 0 0 / 0.12)`, node `rgb(202 146 16 / 0.55)`. Dark: ground `var(--color-maroon-900)`, mid `rgb(60 7 10 / 0.55)`, fg `var(--color-maroon-200)`, line `rgb(217 179 179 / 0.16)`, node `rgb(244 180 26 / 0.45)`. Add the five `--color-footnote-*` aliases to `@theme inline`. If the contrast helper cannot resolve an `rgb(… / a)` mid value, test the fg against the ground only and note it in the test comment.
- [ ] **Step 4: Run.** Same command. Expected: PASS.
- [ ] **Step 5: Commit (when told).** `git add src/styles/tokens.css tests/unit/components/contrast.test.ts` — message `feat: footnote band tokens for LOGIN, light and dark (UX-013, UX-D-01)`.

### Task 2: Vivid campus photo

**Files:**
- Create: `public/login/pup-main-building-vivid.jpg`
- Create (scratchpad, not committed): `vivid.mjs`

**Interfaces:**
- Produces: the static path `/login/pup-main-building-vivid.jpg`.

- [ ] **Step 1: Get the source.** `git show feat/landing-page:public/landing/pup-main-building.jpg > <scratchpad>/src.jpg`.
- [ ] **Step 2: Make the edit with `sharp`** (already in `node_modules` through Next; do not add it to `package.json`). `modulate({ saturation: 1.4, brightness: 1.04 })`, then `linear(1.12, -(128 * 0.12))`, then `jpeg({ quality: 82, mozjpeg: true })`. Keep the source width. Run with `node <scratchpad>/vivid.mjs <scratchpad>/src.jpg public/login/pup-main-building-vivid.jpg`.
- [ ] **Step 3: Check.** Open the output with the Read tool and compare by eye with the canvas `Main` artboard: rich roof reds, rich greens, crisp contrast, no colour cast. File size under 600 KB. If `sharp` is not resolvable, stop and tell the owner; do not add a dependency.
- [ ] **Step 4: Commit (when told).** `git add public/login/pup-main-building-vivid.jpg` — message `feat: vibrance-edited campus photo for LOGIN, CC BY-SA 4.0 (UX-013)`.

### Task 3: Messages and feedback helpers

**Files:**
- Create: `src/app/(auth)/login/messages.ts`
- Test: `tests/unit/screens/login.test.ts`

**Interfaces:**
- Consumes: `SignInState` from `src/app/(auth)/login/actions.ts` (`{ error?: string; message?: string }`, type import only), `FormFeedbackState` from `@/components/patterns/form-feedback`.
- Produces:
  - `export const LOGIN_TEXT` (all strings in the Copy table, keyed: `headline`, `paragraph`, `title`, `subtitle`, `note`, `errors: { no_account, deactivated, account_not_linked, other }`).
  - `export function loginErrorMessage(value: string | string[] | undefined): string | null`
  - `export function signInFeedback(action: SignInState, redirectError: string | null, pending: boolean): FormFeedbackState`
  - `export function resetFeedback(state: SignInState, pending: boolean): FormFeedbackState`

- [ ] **Step 1: Write the failing tests** in `tests/unit/screens/login.test.ts`:
  - `loginErrorMessage("no_account")` and `("deactivated")` equal today's texts; `("account_not_linked")` equals the #88 text; `("x")` equals `LOGIN_TEXT.errors.other`; `(undefined)` and `("")` are `null`; `(["account_not_linked", "x"])` uses the first value.
  - `signInFeedback({}, "msg", false)` → `{ status: "error", message: "msg" }`; `signInFeedback({ error: "bad" }, "msg", false)` → error "bad"; `signInFeedback({}, null, true)` → `{ status: "pending" }`; `signInFeedback({}, null, false)` → `{ status: "idle" }`.
  - `resetFeedback({ message: "sent" }, false)` → `{ status: "done", message: "sent" }`; `({ error: "e" }, false)` → error; `({}, true)` → pending.
- [ ] **Step 2: Run.** `pnpm test tests/unit/screens/login.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** the four exports in `messages.ts`. Rule for `signInFeedback`: pending first, then the action error, then the redirect error. The redirect error must not show once the action state has a result. Note: `useActionState` keeps the last result, so "a new result replaces it" holds because the action error wins.
- [ ] **Step 4: Run.** Same command. Expected: PASS.
- [ ] **Step 5: Commit (when told).** `feat: LOGIN messages, account_not_linked and general sign-in error (FR-ACC-01, #88)`.

### Task 4: AuthShell, LoginView and the form on patterns

**Files:**
- Create: `src/app/(auth)/_components/auth-shell.tsx`
- Create: `src/app/(auth)/login/view.tsx`
- Modify: `src/app/(auth)/login/login-form.tsx` (full rewrite on patterns)
- Modify: `src/app/(auth)/login/reset/reset-form.tsx` (patterns)
- Test: `tests/unit/screens/login.test.ts` (extend)

**Interfaces:**
- Consumes: Task 3 exports; Task 1 Tailwind colours; Task 2 image path; `BrandMark`, `ThemeToggle`, `FormField`, `control`, `FormFeedback`, `PendingButton`, `Reveal`, `Button`.
- Produces:
  - `export function AuthShell({ children }: { children: ReactNode }): JSX.Element` — server component. Grid `md:grid-cols-[2fr_3fr] lg:grid-cols-2`. Brand side `aria-hidden`: `next/image` `fill`, `priority`, `sizes="(min-width: 768px) 50vw, 100vw"`, `className="object-cover object-[58%_50%]"`, `alt=""`; `BrandMark variant="full" descriptor` at the top left; at `lg` the 48 px gold rule (`bg-gold-500`), headline (Poppins 600, 38 px, `font-serif`), paragraph; each text block has its shade (radial black 50% → 0, `blur(8px)`, a `before:` layer) and the text shadow from spec §5.1a. Below `md`, the brand side is a 160 px band with `BrandMark` only. Form side: 3 px `bg-primary` rule at the top, `ThemeToggle compact` at the top right, `children` in a `max-w-[400px]` column, then `<FootnoteBand />`.
  - `function FootnoteBand()` (same file): gradient `from-transparent via-footnote-mid to-footnote-ground`, inline SVG triangle lattice (pattern tile 40 × 69.28, strokes `var(--footnote-line)`, node circles `var(--footnote-node)`, mask fades in from the bottom), note and credit in `text-footnote-fg`, text column aligned with the form column. The shade and lattice values are inline SVG/CSS on tokens only — no hex.
  - `export function LoginView({ redirectError }: { redirectError: string | null }): JSX.Element` — `AuthShell` > h1, subtitle, `<LoginForm redirectError={redirectError} />`.
  - `export function LoginForm({ redirectError }: { redirectError: string | null })` — order per spec §5.2: `FormField` "Email address" (`id="email"`), `FormField` "Password" (`id="password"`), `FormFeedback id="sign-in" state={signInFeedback(...)}`, `PendingButton` "Sign in", divider "or", outline "Sign in with Google" (same `authClient.signIn.social` call as today), text button "Forgot password" (`aria-expanded`, `aria-controls="reset-panel"`) that toggles `<Reveal open={open}>` holding the reset form: `FormField` "Email address for the reset link" (`id="reset-email"`), `PendingButton variant="outline"` "Send reset link", `FormFeedback id="reset" state={resetFeedback(...)}`. Focus: on open, focus `#reset-email` after the reveal (a `useEffect` on `open`); on close, focus the toggle button. All inputs use `cn(control.input, "lg:h-11")`.
  - `export function ResetForm({ token }: { token: string })` — hidden token, `FormField` "New password" (`id="new-password"`, `minLength={8}`, `autoComplete="new-password"`), `FormFeedback id="set-password" state={resetFeedback(...)}`, `PendingButton` "Set password" / "Saving…".

- [ ] **Step 1: Write the failing tests** (extend `login.test.ts`). At the top: `vi.mock("@neon/auth/next", () => ({ createAuthClient: () => ({ signIn: { social: vi.fn() } }) }))` and `vi.mock("@/app/(auth)/login/actions", () => ({ signInWithEmail: vi.fn(), requestReset: vi.fn(), setNewPassword: vi.fn() }))`. Render with `renderToStaticMarkup(createElement(LoginView, { redirectError }))`:
  - `redirectError: LOGIN_TEXT.errors.account_not_linked` → output has `role="alert"` with that text inside `data-slot="form-feedback"`.
  - `redirectError: null` → no `role="alert"`; `data-slot="form-feedback"` still present (fixed slot).
  - The output contains the h1 "Sign in", the subtitle, "Sign in with Google", "Forgot password", the note and "CC BY-SA 4.0"; it does not contain "PUP CpE Thesis Progress"; the brand side has `aria-hidden="true"`; the inputs carry `h-11` and `lg:h-11`.
  - `ResetForm` renders "New password", "Set password" and a `data-slot="form-feedback"`.
  - Source checks: `view.tsx` and `auth-shell.tsx` contain no `#` hex colour (`/#[0-9a-f]{3,8}\b/i`); `login-form.tsx` contains `<Reveal open=`.
- [ ] **Step 2: Run.** `pnpm test tests/unit/screens/login.test.ts`. Expected: FAIL.
- [ ] **Step 3: Build** `auth-shell.tsx`, `view.tsx`, `login-form.tsx`, `reset-form.tsx` per the Interfaces block. Use the canvas `Main.dc.html` as the visual source for spacing.
- [ ] **Step 4: Run.** `pnpm test tests/unit/screens/login.test.ts && pnpm test tests/unit/components/reveal.test.ts tests/unit/components/form-contract.test.ts`. Expected: PASS. If `form-contract.test.ts` lists form files, add `login-form.tsx` and `reset-form.tsx` to it only if it already covers similar forms.
- [ ] **Step 5: Commit (when told).** `feat: LOGIN view and AuthShell on the design system, split brand panel (FR-ACC-01, UX-003, UX-013, D-23)`.

### Task 5: Lab preview `/lab/screens/LOGIN` — then STOP for the gate

**Files:**
- Create: `src/app/lab/screens/LOGIN/page.tsx`
- Modify: the lab index that lists screens (find where `S6` is linked under `src/app/lab/`; add LOGIN next to it)
- Test: `tests/e2e/lab.spec.ts` (add one case if the file has one case per screen)

**Interfaces:**
- Consumes: `LoginView`, `ResetForm`, `AuthShell`, `LOGIN_TEXT`, and `LabHeader`, `OptionGroups`, `flat` from `src/app/lab/_mock/panels.tsx`.
- Produces: `/lab/screens/LOGIN?state=none|no_account|deactivated|account_not_linked|other|reset` — follow the S6 page pattern (Suspense, `Variant`, `flat(await searchParams)`). `state=reset` renders `AuthShell` with the reset h1 and `ResetForm token="lab"`. Show the page full-width (the live layout), not inside `ThemeStack`, so the owner can switch theme with the toggle and resize.

- [ ] **Step 1:** Write the page and the index link.
- [ ] **Step 2: Run.** `pnpm lint && pnpm typecheck && pnpm test`. Expected: all PASS.
- [ ] **Step 3: Look at it.** `pnpm dev`, open `/lab/screens/LOGIN` at 1280 × 800 and 390 × 844, light and dark, each state. Compare with the canvas `Main`, `Desktop-dark`, `Phone-light` and `Phone-dark` artboards.
- [ ] **Step 4: Contrast probe.** In the browser, sample the brightest photo pixels under the headline and wordmark shades and compute white-text contrast. Each must reach 4.5:1. If not, raise the shade alpha (spec §7 leaves this to the builder) — never darken the photo.
- [ ] **Step 5: Commit (when told).** `feat: /lab/screens/LOGIN preview for gate R7d (UX-013)`.
- [ ] **Step 6: STOP.** Report to the owner with the lab URL and the probe results. Do not start Task 6 until the owner approves the preview.

### Task 6: Live `/login` and `/login/reset`, titles, e2e

**Files:**
- Modify: `src/app/(auth)/login/page.tsx`
- Modify: `src/app/(auth)/login/reset/page.tsx`
- Create: `tests/e2e/login.spec.ts`

**Interfaces:**
- Consumes: `LoginView`, `loginErrorMessage`, `AuthShell`, `ResetForm`.
- Produces: `export const metadata = { title: "Sign in · ThesIsko" }` on `/login` and `{ title: "Set a password · ThesIsko" }` on `/login/reset`. Use an absolute title (`title: { absolute: … }`) if the root layout has a title template.

- [ ] **Step 1: Write the failing e2e** in `tests/e2e/login.spec.ts` (no Neon needed; it does not sign in):
  - `/login?error=account_not_linked` shows the #88 text in a `role="alert"`.
  - `/login?error=zzz` shows "Sign-in did not complete. Try again, or ask the Coordinator."
  - `/login` has title "Sign in · ThesIsko"; `/login/reset?token=x` has title "Set a password · ThesIsko".
  - Keyboard: focus "Forgot password", press Enter → the field "Email address for the reset link" is focused; press Enter on the button again (or Shift+Tab back and Enter) → "Forgot password" is focused.
  - At 1280 × 800, the "Email address" input's bounding box height is 44.
  - At 390 × 844, `document.documentElement.scrollWidth <= 390`, and the image band's height is 160.
- [ ] **Step 2: Run.** `E2E_PORT=3100 pnpm test:e2e tests/e2e/login.spec.ts`. Expected: FAIL (old page).
- [ ] **Step 3: Wire the pages.** `/login`: `const { error } = await searchParams; return <LoginView redirectError={loginErrorMessage(error)} />` inside the existing `Suspense` split (keep the page shell static, await inside a child). `/login/reset`: `AuthShell` > h1 "Set a password" > `ResetForm`. Remove the old `ERRORS` map and `ErrorBanner`.
- [ ] **Step 4: Run.** `E2E_PORT=3100 pnpm test:e2e`. Expected: `login.spec.ts`, `home.spec.ts` and `theme.spec.ts` PASS; `sign-in.spec.ts` PASSES locally with `.env.local` (it skips without Neon env). Report skipped specs by name.
- [ ] **Step 5: Commit (when told).** `feat: live /login and /login/reset on the split brand panel, page titles (FR-ACC-01, FR-ACC-08, #88, #89)`.

### Task 7: Docs and the full check

**Files:**
- Create: `design/screens/LOGIN_v1.1.md` (do not edit `LOGIN.md`; add a "Superseded by LOGIN_v1.1.md" line at its top only if the owner agrees)
- Modify: `docs/ui-ux-audit/IMPLEMENTATION_PLAN.md` (the R7d LOGIN rows)

- [ ] **Step 1: Write `LOGIN_v1.1.md`** from the spec: ThesIsko, the split layout and breakpoints, the photo rule, the footnote band, the form order, the error table, the reset route, the titles, the 44 px rule.
- [ ] **Step 2: Update `IMPLEMENTATION_PLAN.md`** R7d LOGIN rows (built, preview gate date). Warning: `ui/r7-student` has uncommitted edits to this file. Keep the edit to the R7d rows only, to make a merge conflict small.
- [ ] **Step 3: Full check.** `pnpm lint && pnpm typecheck && pnpm test && pnpm build`, then `E2E_PORT=3100 pnpm test:e2e`. Expected: all PASS. Report each result.
- [ ] **Step 4: Commit (when told).** `docs: LOGIN_v1.1 screen spec and R7d plan rows (FR-ACC-01, UX-013)`.
