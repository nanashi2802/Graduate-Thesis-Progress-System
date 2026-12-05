# LOGIN · Sign in (v1.1)

**Route:** `/login`, `/login/reset` · **Role:** Public · **Density:** comfortable · **FRs:** FR-ACC-01, FR-ACC-08 · **Supersedes:** `LOGIN.md` (R7d, issue #89, approved 30 Nov 2026)
**Design:** `docs/superpowers/specs/2026-11-30-login-revamp-design.md` · **Preview:** `/lab/screens/LOGIN`

## Job
Let a person sign in with the account the Coordinator made for them.

## Layout (option B, split brand panel)
| Width | Brand side (`aria-hidden`) | Form side |
| :---- | :---- | :---- |
| ≥ 1024 px | Left half: the clear campus photo, `BrandMark variant="full" descriptor` at the top left, the gold rule, the headline and the paragraph at the bottom left | Right half: the 3 px maroon rule, the theme switch, the form (400 px), the footnote band |
| 768 to 1023 px | 40%: the photo and `BrandMark` | 60% |
| < 768 px | A 160 px photo band with `BrandMark` | The form under the band, then the footnote band |

- The photo: `public/login/pup-main-building-vivid.jpg` (vibrance-edited, CC BY-SA 4.0). No overlay, no colour grade.
- Each text block on the photo has a soft blurred shade (`--photo-shade`, 60% black) and a text shadow. White text reaches 4.5:1 under every letter (probe at the R7d gate: 5.2:1 or more).
- No PUP logo or seal (F1). The name is "ThesIsko", through `BrandMark` only.

## Regions (form side)
| # | Region | Pattern | Content |
| :---- | :---- | :---- | :---- |
| 1 | Heading | — | `h1` "Sign in", "Use the account the Coordinator made for you." |
| 2 | Sign-in form | `FormField`, `FormFeedback`, `PendingButton` | Email address, Password (44 px at every width), one feedback slot, "Sign in" (maroon) |
| 3 | Google | Outline button | "or" divider, "Sign in with Google" |
| 4 | Forgot password | Text button + `Reveal` | Email field, "Send reset link" (outline), its own feedback slot. Focus moves in on open and back on close. |
| 5 | Footnote band | Tokens `--footnote-*` | "Accounts are made by the CpE Thesis Coordinator." and the photo credit, on a maroon wash with the triangle lattice |

## States
| State | What shows |
| :---- | :---- |
| Default | The form. The feedback slot is empty but keeps its height. |
| Error | One message in the feedback slot. It names the fix, not the field. |
| `?error=no_account` | "This sign-in has no account. Only the Coordinator makes accounts. Ask the Coordinator." |
| `?error=deactivated` | "Your account is deactivated. Ask the Coordinator." |
| `?error=account_not_linked` | "This Google account is not linked to your account. Sign in with your email address and password, or ask the Coordinator." |
| Any other `?error=` value | "Sign-in did not complete. Try again, or ask the Coordinator." |
| Access denied (redirect) | A banner on the target page, not here (SITEMAP §2 rule 1) |

A new sign-in result replaces a redirect error in the same slot.

## `/login/reset`
The same shell. `h1` "Set a password", "New password" field, one feedback slot, "Set password". It stays a route because the reset email opens it.

## Titles
`/login`: "Sign in · ThesIsko". `/login/reset`: "Set a password · ThesIsko". The root title does not change.

## Rules
- No self sign-up. The Coordinator makes accounts (FR-ACC-04, FR-ACC-05).
- After sign-in, go to the role's landing route.
- Sign-in behavior, the rate limit and the linking rules (D-23) do not change.
