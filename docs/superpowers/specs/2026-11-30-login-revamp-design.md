# LOGIN revamp: design (issue #89, R7d)

**Status:** Approved v2, 30 Nov 2026. The owner approved the whole doc on 30 Nov 2026. Build plan: `docs/superpowers/plans/2026-11-30-login-revamp.md`.
**Branch:** `ui/r7d-login`, made from `ui/r7-student` (`d43139a`).
**IDs:** FR-ACC-01, FR-ACC-08, D-23, UX-001, UX-002, UX-003, UX-013, UX-X-04, UX-D-01, UX-D-11, NFR-01. Includes issue #88.

## 1. Intent

LOGIN is the only public brand surface (`DESIGN.md` G4). People reach it from the landing page "Sign in" links. Today it is a bare form with its own markup. This change moves it onto the design system and carries the landing page look into the app. Sign-in behavior does not change.

## 2. Goals, non-goals, anti-goals

| Kind | Item |
| :---- | :---- |
| Goal | `/login` and `/login/reset` use `FormField`, `control.input`, `FormFeedback`, `PendingButton`, `Reveal`, `BrandMark` and `ThemeToggle` |
| Goal | Each sign-in error and each reset result shows in one place, in one way (`FormFeedback`). `account_not_linked` and unknown `error` values get a message (#88). |
| Goal | A split layout with the campus photo on the brand side (option B) |
| Non-goal | No new sign-in method. No self sign-up (FR-ACC-04). No change to the linking rules (D-23). |
| Non-goal | No change to `actions.ts` messages, the rate limit (#57) or the redirect after sign-in |
| Anti-goal | A form on top of the photo. A failed contrast check in dark mode. A PUP logo, seal or other logo shape (F1). |

## 3. Approaches

| Option | Summary | Result |
| :---- | :---- | :---- |
| A. Quiet form | Masthead rule, `BrandMark`, one 400 px form on the page surface | Not picked: it feels like a different product after the landing page |
| **B. Split brand panel** | Brand panel with the campus photo on one side, the form on the plain surface on the other | **Picked by the owner (30 Nov 2026)** |
| C. Form over the campus | Full-bleed photo, a floating form card | Not picked: contrast risk in dark mode, a heavy first load, weak on phones |

## 4. Decided by the owner

- Branch from `ui/r7-student` (30 Nov 2026).
- Option B (30 Nov 2026).
- The brand name is "ThesIsko", through `BrandMark` (30 Nov 2026).
- The look in the canvas draft "LOGIN draft", artboard `Main` (https://claude.ai/artifact/2d1ZnmE4hk23L33w3NiuCS), approved 30 Nov 2026 ("lock that in"):
  - The photo shows clear, with no overlay on the whole photo and no colour grade.
  - The photo gets more vibrance, to match the owner's reference shot: rich roof reds and greens, crisp contrast.
  - A light, soft shade sits only behind each text block on the photo.
  - The footnotes sit in a band at the bottom of the form side: a gradient with the landing page's triangle lattice.
- Three other art directions (red glass, lattice and journey, editorial print) were drawn and not picked.

## 5. Design

### 5.1 Layout

| Width | Brand side | Form side |
| :---- | :---- | :---- |
| Desktop (≥ 1024 px) | Left half. The clear campus photo. `BrandMark variant="full" descriptor` at the top left. At the bottom left: a 48 px gold rule, the line "One clear path, from proposal to clearance." (Poppins 600, 38 px) and one paragraph: "Students, Advisers, Panel Members and the Coordinator see the same status, the same version and the next step." | Right half, on `--background`. The 3 px maroon rule at the top, `ThemeToggle compact` at the top right, then the form column (400 px max), then the footnote band at the bottom. |
| Tablet (768 to 1023 px) | The same split at 40/60 | The same |
| Phone (< 768 px) | A band 160 px high at the top: the clear photo, `BrandMark` at the bottom left over its own shade | The form below the band, then the footnote band |

```
Desktop                                   Phone
┌────────────────────┬──────────────────┐ ┌──────────────┐
│ ▓ campus + scrim ▓ │ ━━━━━━━━━━━━━  ◐ │ │▓ ThesIsko   ◐│
│                    │ Sign in          │ ├──────────────┤
│  ThesIsko          │ Email address    │ │ Sign in      │
│  Graduate Thesis   │ [             ]  │ │ [Email     ] │
│  Progress          │ Password         │ │ [Password  ] │
│  One clear path,   │ [             ]  │ │ [ Sign in  ] │
│  from proposal to  │ (feedback slot)  │ │ [ Google   ] │
│  clearance.        │ [ Sign in      ] │ │ Forgot pass ▸│
│                    │ ── or ──         │ │ Accounts ... │
│                    │ [ Google       ] │ └──────────────┘
│  Photo: ... CC BY  │ Forgot password ▸│
│                    │ Accounts are made│
│                    │ by the Coordinator│
└────────────────────┴──────────────────┘
```

- The brand side is decoration only (`aria-hidden`). The form side holds all controls and all text that a person must read. It uses tokens only, so contrast is the same as on every other screen, in light and dark.
- No PUP logo or seal (F1). A photo of the campus is not a logo shape.

### 5.1a Photo and text on the photo

| Item | Rule |
| :---- | :---- |
| Source | `public/landing/pup-main-building.jpg` from `feat/landing-page`. CC BY-SA 4.0, so the credit and the license link show in the footnote band. |
| Vibrance | The draft used `saturate(1.4) contrast(1.12) brightness(1.04)` in CSS. My call: bake the edit into a new file `public/login/pup-main-building-vivid.jpg` (a real vibrance edit, about +40% on dull colours, contrast +12%, light +4%), so the browser does no filter work. Match the draft by eye. The CC BY-SA license needs the edited file under the same license; the credit says "cropped and colour-edited". |
| Overlay | None on the whole photo. No colour grade, no tint layer. |
| Text shades | One soft radial shade behind the wordmark block and one behind the headline block: black, about 50% at the centre to 0% at the edge, blurred 8 px. Plus a light text shadow (`0 1px 2px` at 50%, `0 2px 12px` at 35%). |
| Contrast | The white text reaches 4.5:1 over its shade on the brightest part of the photo under it. Check it at the R7d gate with a contrast probe on the built page. If it fails, make the shade darker, not the photo. |
| Loading | `next/image`, `priority` at desktop width, `sizes="(min-width: 768px) 50vw, 100vw"`, object position 58% 50%. |

### 5.1b Footnote band

| Item | Rule |
| :---- | :---- |
| Place | The bottom of the form side, full width of that side. Its text column lines up with the form column (400 px max). |
| Content | "Accounts are made by the CpE Thesis Coordinator." (13 px, 500) and the photo credit line (12 px) |
| Ground | A gradient from transparent at the top to `maroon-50`, then `maroon-100` at the bottom. Dark: to `maroon-900`. |
| Lattice | The landing page's triangle lattice (40 × 69.28 tile): maroon hairlines (12% light, `maroon-200` at 16% dark) and gold nodes (`gold-600` at 55% light, `gold-500` at 45% dark). It fades in from the bottom with a mask. |
| Text colour | `maroon-700` in light, `maroon-200` in dark. Both pass 4.5:1 on the band. |
| Tokens | Add `--footnote-*` tokens to `src/styles/tokens.css` for light and dark. No raw hex in the page (`DESIGN.md` §7.1). |

### 5.2 Form side

| Order | Part | Pattern |
| :---- | :---- | :---- |
| 1 | `h1` "Sign in" and one line: "Use the account the Coordinator made for you." | — |
| 2 | Email address, Password | `FormField` + `control.input`. 44 px high at every width on LOGIN (my call: issue #89 asks for 44 px; `control.input` drops to 36 px at laptop width, so LOGIN overrides it) |
| 3 | Feedback slot | `FormFeedback` (3 lines). It shows the action error (wrong password, rate limit, not available) and the redirect error (`?error=no_account`, `deactivated`, `account_not_linked`, other). |
| 4 | "Sign in" | `PendingButton`, primary (maroon). The one maroon button in the region (G1). |
| 5 | "Sign in with Google" | Outline button, below a divider "or" |
| 6 | "Forgot password" | A text button that opens `Reveal` with the reset form: email field, `PendingButton` outline "Send reset link", its own `FormFeedback`. Focus moves to the email field on open, and back to the button on close. |
| 7 | Note | Moves to the footnote band (§5.1b) |

- The order stays email first, then Google, as today. My call: the owner did not ask to change it.
- The field errors stay off. The error names the fix, not the field (`LOGIN.md` "Error").
- The redirect error goes into the same `FormFeedback` slot as the action error. A new action result replaces it.

### 5.3 Error messages

The messages in `actions.ts` stay as they are. The page adds two messages (#88):

| `error` value | Message |
| :---- | :---- |
| `no_account` | Today's text, no change |
| `deactivated` | Today's text, no change |
| `account_not_linked` | "This Google account is not linked to your account. Sign in with your email address and password, or ask the Coordinator." |
| Any other value | "Sign-in did not complete. Try again, or ask the Coordinator." |

### 5.4 `/login/reset`

- The same shell as `/login`: the brand side, the rule, the theme switch.
- `h1` "Set a password". The password field on `FormField`, `PendingButton` "Set password", one `FormFeedback`.
- UX-X-04, my call: `/login/reset` stays a route, because the reset email link opens it. `SITEMAP.md` lists it under LOGIN. No new screen ID.

### 5.5 Page title

My call: `/login` gets the title "Sign in · ThesIsko", and `/login/reset` gets "Set a password · ThesIsko". The root title "PUP CpE Thesis Progress" and its e2e test (`tests/e2e/home.spec.ts`) do not change.

### 5.6 Files

| File | Change |
| :---- | :---- |
| `src/app/(auth)/login/page.tsx` | Loads `searchParams`, maps the `error` value to a message, passes it to `view.tsx` |
| `src/app/(auth)/login/view.tsx` (new) | The split shell and the form side, patterns only |
| `src/app/(auth)/login/login-form.tsx` | Moves onto the patterns |
| `src/app/(auth)/login/reset/page.tsx`, `reset-form.tsx` | The same shell and the patterns |
| `src/app/(auth)/_components/auth-shell.tsx` (new) | The brand side, the rule, the theme switch. Used by both pages. |
| `public/login/pup-main-building-vivid.jpg` (new) | The vibrance-edited copy of the landing photo (§5.1a) |
| `src/styles/tokens.css` | `--footnote-*` tokens, light and dark (§5.1b) |
| `src/app/lab/screens/LOGIN/page.tsx` (new) | The preview: light and dark, phone and desktop, each error state, the reset form open |
| `design/screens/LOGIN.md` | Superseded by `LOGIN_v1.1.md`: ThesIsko, the split layout, the reset route, the new messages |
| `docs/ui-ux-audit/IMPLEMENTATION_PLAN.md` | The R7d LOGIN rows. Warning: `ui/r7-student` has uncommitted changes to this file, so this edit can conflict at merge. |

### 5.7 Tests

- Unit: the view renders each `error` value as an alert in the feedback slot, an unknown value gets the general message, and no value shows no message.
- Unit: the reset form shows the result and the error in `FormFeedback`.
- e2e (`E2E_PORT=3100`): the existing sign-in, theme and title tests pass with no change. A new test: `/login?error=account_not_linked` shows the message.
- No change to `actions.ts`, so the access and auth tests do not change.

## 6. Gate

Build `/lab/screens/LOGIN` first. The owner approves it (R7d gate) before the live `/login` changes.

## 7. Left to the builder

- The exact shade size and strength, within the 4.5:1 rule
- The divider style between the two buttons
- The `Reveal` focus code, within the rule in §5.2
