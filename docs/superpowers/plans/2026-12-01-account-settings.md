# Account Settings and Email Reachability Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The system catches a dead email domain, shows a failed email to the user and the Coordinator, and lets each user change their password in an Account settings panel.

**Architecture:** One DNS lookup guards **Forgot password**, C2 and C9. The failed-email message reads the existing `email_log` table. One side sheet in the shared `UserMenu` serves all four roles.

**Tech Stack:** Next.js 16, React 19, `@neon/auth` 0.8.2 (Better Auth 1.7), Drizzle, `node:dns`, Base UI, Vitest with PGlite, Playwright.

**Spec:** GitHub issue [#91](https://github.com/nanashi2802/Graduate-Thesis-Progress-System/issues/91), with the owner's additions of 1 Dec 2026 (email domain check, failed-email message). Issue #83 §2 lists the same account settings gaps.

**Status:** Approved by the owner on 1 Dec 2026, with D1 to D6 and both removals.

## Owner decisions

| No. | Decision | Reason |
| :---- | :---- | :---- |
| D1 | A panel, with no new route | The issue default |
| D2 | An email change on C9 also updates Neon Auth | Today the user still signs in with the old address. |
| D3 | That change deletes the old Google link with one SQL statement on `neon_auth.account` | Better Auth has no admin unlink call. |
| D4 | That change also sets a random password, except on the Coordinator's own account | The old password stays valid otherwise. |
| D5 | The proxy blocks `change-password`. The app rate limit covers it. | It stops password guessing from an open session. |
| D6 | The domain check refuses only a domain that does not exist or refuses all email | It never blocks a valid address. |

## Removed from issue #91

| Item | Reason |
| :---- | :---- |
| **Send password reset link** on C9 | **Forgot password** makes the same call. |
| **Link Google** and the sign-in method list | Google sign-in links automatically for the same verified address. |

Change the two "Done when" items in the issue. Task 8 tests the automatic Google link. If it fails, return **Link Google** to the plan.

Deferred: the student number, Resend bounce reports, and the Resend sender domain (separate issue).

## Global Constraints

- IDs: FR-ACC-01, FR-ACC-05, FR-ACC-08, FR-NTF-07, FR-NTF-08, FR-NTF-09, BR-03, BR-18, BR-19, NFR-01, NFR-05, D-23.
- Add no dependency, no migration, no route and no role.
- The server checks access on every read and write. The browser never touches the database.
- **Forgot password** shows the same message for a known and an unknown address (FR-ACC-08).
- A user cannot change their own name, email address or role.
- Every blocked action shows its reason (BR-18).
- UI text follows ASD-STE100 (AGENTS.md §5) and `DESIGN.md`. Use "Coordinator", never "Admin".
- Never log a password, a token or an email address.
- **Commit only when the owner says so** (AGENTS.md §2). Each "Commit" step gives the message. Add no AI trailer.
- The `r7d-login` worktree has uncommitted login changes. In `src/app/(auth)/`, edit only `login/actions.ts`.

## Review Focus

| No. | Input or failure | Expected behavior | Task |
| :---- | :---- | :---- | :---- |
| 1 | The DNS lookup times out | The save or the reset request continues. | 1 |
| 2 | Neon Auth refuses the new email | The save fails with a reason. `app_user` does not change. | 5 |
| 3 | A later step fails after Neon Auth took the new email | The save fails. A second save completes the change. | 5 |
| 4 | The Coordinator changes their own email | The change works. Their password and session stay. | 5 |
| 5 | Many wrong current passwords | The 6th attempt in 15 minutes stops at the app limit. | 6 |

Known limits:

- The domain check cannot catch a wrong name before the `@`, or a wrong domain that receives email.
- The message cannot see a bounce. It sees only an email that Resend refused.
- With the `resend.dev` sender, the message appears for valid addresses too.
- A reset link already sent to an old address can stay valid. The library default is 1 hour.
- A Coordinator made on C9 gets the Neon Auth role `user`, so Neon Auth admin calls can fail for them (AD-A-006). Open a separate issue.
- The proxy block does not stop a direct call to the Neon Auth URL. Task 3 checks what that URL accepts.

---

### Task 1: Check the email domain

**Files:**
- Create: `src/server/notify/mail-domain.ts`
- Modify: `src/app/(auth)/login/actions.ts` (`requestReset`), `src/app/coordinator/users/actions.ts`, `src/app/coordinator/students/actions.ts`
- Test: `tests/unit/mail-domain.test.ts`

**Interfaces:**

```ts
export const DEAD_DOMAIN = "This email domain does not exist or does not accept email. Check the address.";
export function mailDomainProblem(email: string, lookup?: typeof import("node:dns/promises").resolveMx): Promise<string | null>;
```

- [ ] **Step 1: Write the failing tests** with a fake `lookup`.

| Lookup result | Expected |
| :---- | :---- |
| one MX record | `null` |
| error `ENOTFOUND` | `DEAD_DOMAIN` |
| one record with an empty `exchange` (null MX) | `DEAD_DOMAIN` |
| error `ENODATA` (the domain exists, with no MX) | `null` |
| error `ETIMEOUT` or `ESERVFAIL` | `null` |
| no answer in 3 seconds | `null` |
| address ends in `.test` (fake data) | `null`, no lookup |
| text with no `@` | `null`, no lookup |

- [ ] **Step 2:** Run `pnpm test tests/unit/mail-domain.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3:** Implement with `resolveMx` and a 3-second timeout.
- [ ] **Step 4: Call it from the actions**

| Action | On a problem |
| :---- | :---- |
| `requestReset` | Return `{ error: DEAD_DOMAIN }` before the send. Keep the same `SENT` message otherwise. |
| `addUserAction`, the C2 create action | Throw `InputProblem(DEAD_DOMAIN)` before account creation. |
| `updateUserAction` | The same, before `updateUser`. |

- [ ] **Step 5: Show a failed set-password link at creation**

In both create actions, wrap `neonSendSetLink` so the action knows that it threw. The message then reads `Account made. The system could not send the sign-in link. Tell the user to use Forgot password.`

- [ ] **Step 6:** Run `pnpm test`, `pnpm lint` and `pnpm typecheck`. Expected: PASS.
- [ ] **Step 7: Commit:** `feat: refuse a dead email domain and show a failed sign-in link (issue #91, FR-ACC-08, FR-NTF-08, BR-18)`

---

### Task 2: Show a failed email to the user and the Coordinator

**Files:**
- Modify: `src/server/data/notifications.ts`, `src/app/_components/role-shell.tsx`, `src/app/_components/shell-top-bar.tsx`, `src/components/patterns/top-bar/index.tsx` (`PreferencesBody`, `UserMenu`), `src/app/coordinator/users/page.tsx`
- Test: `tests/unit/data/notifications.test.ts`, `tests/unit/components/top-bar.test.ts`

**Interfaces:**

```ts
// The users whose latest email_log row is "failed", with its time. The Coordinator gets all users. Others get their own row only.
export function listEmailProblems(ctx: DataContext): Promise<Map<string, Date>>;
// UserMenu, new optional prop
emailProblem?: { email: string; at: Date } | null;
```

- [ ] **Step 1: Write the failing tests**

| Test | Assertion |
| :---- | :---- |
| reports a failed latest email | The map holds the user and the time. |
| clears after a later success | A `sent` row after the `failed` row removes the user. |
| gives a user their own row only | A Student never sees another user. |
| refuses a deactivated account | `AccessDeniedError` |
| shows the message in the preferences sheet | `The last email to <email> did not send (<date>). If this address is wrong, ask the Coordinator to change it.` |
| shows nothing without a problem | no such text |

- [ ] **Step 2:** Run both files. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement. Use one `selectDistinctOn` query by `recipientUserId`, newest first.
- [ ] **Step 4: Show the message**

| Place | Content |
| :---- | :---- |
| Email preferences sheet, at the top | The message above, with the time in PHT |
| C9, under the user's name | `The last email to this user did not send (<date>).` |

- [ ] **Step 5:** Run `pnpm test`, `pnpm lint` and `pnpm typecheck`. Expected: PASS.
- [ ] **Step 6: Commit:** `feat: show a failed email in the preferences sheet and on C9 (issue #91, FR-NTF-07, NFR-05, NFR-01)`

---

### Task 3: Check Neon Auth behavior (spike, no commit)

Tasks 5 and 6 rest on calls that nobody has run against Neon Auth.

**Files:** one throwaway script in the session scratchpad. It reads `.env.local`. It uses only a new fake user (`spike@example.test`) on the development branch.

- [ ] **Step 1: Run each call and record the HTTP status and error code**

| Call | Session | Needed result |
| :---- | :---- | :---- |
| `admin/update-user` with `data: { email, emailVerified: true }` | Coordinator | Success |
| `admin/set-user-password` | Coordinator | Success |
| `admin/revoke-user-sessions` | Coordinator | Success |
| `change-password`, wrong current password | Fake user | Status 400, code `INVALID_PASSWORD` |
| `change-password` with `revokeOtherSessions: true` | Fake user | Success, and a new session cookie |
| `change-email`, `update-user`, `unlink-account`, `link-social` on the Neon Auth URL | Fake user | Record each answer |
| `DELETE FROM neon_auth.account` for a row that does not exist | `DATABASE_URL` | No permission error |

- [ ] **Step 2: Report the results to the owner.** Stop if an admin call or the `DELETE` fails: D2 to D4 then need a new design. Report an accepted `change-email` as a security finding.

---

### Task 4: Block the account paths in the auth proxy

**Files:** Modify `src/server/auth/blocked-paths.ts`. Test `tests/unit/auth-route.test.ts`.

- [ ] **Step 1:** Add to the "blocks" table: `["change-password"]`, `["change-email"]`, `["update-user"]`, `["unlink-account"]`, `["link-social"]`. Add to the "allows" table: `["reset-password"]`.
- [ ] **Step 2:** Run `pnpm test tests/unit/auth-route.test.ts`. Expected: 5 new cases FAIL.
- [ ] **Step 3:** Block the five paths. Update the file comment.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5: Commit:** `fix: block password, email, name and link calls at the auth proxy (issue #91, NFR-01, FR-NTF-08)`

---

### Task 5: Move the sign-in email when the Coordinator changes it

**Files:**
- Modify: `src/server/data/users.ts` (`updateUser`), `src/server/data/accounts.ts`, `src/server/auth/admin.ts`, `src/app/coordinator/users/actions.ts`
- Test: `tests/unit/data/user-edits.test.ts`, `tests/unit/auth-admin.test.ts`

**Interfaces:**

```ts
// accounts.ts
export type MoveAuthEmail = (input: { authUserId: string; email: string; revokeAccess: boolean }) => Promise<void>;
export function deleteGoogleLink(ctx: DataContext, authUserId: string): Promise<void>; // Coordinator only
// users.ts
export function updateUser(ctx: DataContext, userId: string, edit: UserEdit, moveAuthEmail: MoveAuthEmail): Promise<AppUser>;
// admin.ts
export const neonMoveAuthEmail: MoveAuthEmail;
```

Order inside `updateUser`: all input checks, then `moveAuthEmail`, then one transaction (`deleteGoogleLink`, `app_user` update, audit row). A failure before the transaction keeps the old email in `app_user`, so a second save repeats each step.

- [ ] **Step 1: Write the failing tests**

In `user-edits.test.ts`, create a stub table `neon_auth.account ("userId" text, "providerId" text)` in `beforeEach`. Pass a fake `moveAuthEmail` to each existing `updateUser` call.

| Test | Assertion |
| :---- | :---- |
| moves the sign-in email | fake gets `{ authUserId, email: "new@example.test", revokeAccess: true }` |
| removes only the old Google link | The `google` row of that user goes. Its `credential` row and other users' rows stay. |
| skips an account with no auth user | `authUserId` null: no call, and the email changes |
| skips a name change | no call |
| keeps the old email on failure | The fake throws: reject, `app_user.email` unchanged, no audit row |
| completes on a second save | The fake throws once: the second call succeeds. |
| keeps the own access | The Coordinator edits their own email: `revokeAccess: false` |
| checks input first | A refused role change with a new email: no call |
| `deleteGoogleLink` refuses other roles | `AccessDeniedError` |

In `auth-admin.test.ts`:

| Test | Assertion |
| :---- | :---- |
| verifies the new address | `admin.updateUser` gets `{ userId, data: { email, emailVerified: true } }` |
| removes the old access | With `revokeAccess: true`: `setUserPassword` gets a new random password of 32 characters, then `revokeUserSessions({ userId })` runs. With `false`: neither runs. |
| gives a reason for a used address | code `USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL`: `InputProblem` `Neon Auth already has a sign-in with this email address.` |
| gives a reason for a missing right | status 403: `InputProblem` `Your sign-in cannot change sign-in accounts. Ask the first Coordinator.` |
| stops on a later error | A password or revoke error rejects. |

- [ ] **Step 2:** Run both files. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement. `deleteGoogleLink` deletes the rows of that user with `"providerId" = 'google'`. Cast `"userId"::text`.
- [ ] **Step 4: Send the new link from the action**

| Result | Message |
| :---- | :---- |
| Email changed, link sent | `Saved. A password link is on its way to the new address.` |
| Email changed, link failed | `Saved. The system could not send the password link. Tell the user to use Forgot password.` |
| No email change | `Saved.` |

- [ ] **Step 5:** Run `pnpm test` and `pnpm typecheck`. Expected: PASS.
- [ ] **Step 6: Commit:** `fix: a C9 email change moves the Neon Auth email and removes the old access (issue #91, FR-ACC-05, FR-NTF-08, D-23)`

---

### Task 6: Change the own password on the server

**Files:**
- Create: `src/lib/account.ts`, `src/server/auth/account.ts`, `src/app/_lib/account-actions.ts`
- Test: `tests/unit/auth-account.test.ts`

**Interfaces:**

```ts
// src/lib/account.ts (pure)
export type AccountResult = { ok?: string; error?: string };
export type PasswordInput = { currentPassword: string; newPassword: string; confirm: string; signOutOthers: boolean };
export function passwordProblem(input: PasswordInput): string | null;
// src/server/auth/account.ts
export function changeOwnPassword(db: Db, who: { email: string; ip: string | null }, input: PasswordInput): Promise<AccountResult>;
// src/app/_lib/account-actions.ts ("use server")
export function changePasswordAction(prev: AccountResult, form: FormData): Promise<AccountResult>;
```

Form fields: `currentPassword`, `newPassword`, `confirm`, `signOutOthers`. Do not trim a password.

- [ ] **Step 1: Write the failing tests.** Mock `@/server/auth/neon-auth` as `auth-admin.test.ts` does. Use `makeTestDb()`.

| Test | Input | Assertion |
| :---- | :---- | :---- |
| needs the current password | empty `currentPassword` | `Enter your current password.`, no call |
| needs 8 characters | `newPassword: "short"` | `Use at least 8 characters.`, no call |
| needs matching passwords | different `confirm` | `The new passwords do not match.`, no call |
| signs out other devices | `signOutOthers: true` | Call gets `{ currentPassword, newPassword, revokeOtherSessions: true }`. `Password changed. Other devices are signed out.` |
| keeps other sessions | `false` | `revokeOtherSessions: false`, `Password changed.` |
| refuses a wrong current password | status 400, `INVALID_PASSWORD` | `The current password is not correct.` |
| limits guesses | 6 wrong calls | 6th: `Too many attempts. Wait 15 minutes, then try again.` Neon Auth ran 5 times. |
| survives an outage | status 502 | `The password change is not available now. Try again in a few minutes.` |

- [ ] **Step 2:** Run `pnpm test tests/unit/auth-account.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3:** Implement. Reuse `withSignInLimit` and `clientIp` from `src/server/data/sign-in-limit.ts`. The action calls `context()` from `src/app/_lib/run.ts`, then `requireActive`, and reads the own email with `getUser`.
- [ ] **Step 4:** Run the test and `pnpm test tests/unit/data/users.test.ts` (a user reads only their own account). Expected: PASS.
- [ ] **Step 5: Commit:** `feat: change the own password on the server with the app rate limit (issue #91, FR-ACC-01, NFR-01)`

---

### Task 7: Add the Account settings panel

**Files:**
- Create: `src/components/patterns/top-bar/account.tsx`
- Modify: `src/components/patterns/top-bar/index.tsx` (`UserMenu`), `src/app/_components/shell-top-bar.tsx`, `src/app/_components/role-shell.tsx`, `src/app/lab/_mock/shell-demo.tsx`
- Test: `tests/unit/components/account-panel.test.ts`, `tests/unit/components/top-bar.test.ts`

**Interfaces:**

```ts
export type AccountProfile = { name: string; email: string; roleLabel: string };
export function AccountBody(props: {
  profile: AccountProfile;
  changePassword: (prev: AccountResult, form: FormData) => Promise<AccountResult>;
  onPreferences: () => void;
}): ReactElement;
```

`UserMenu` gets one required prop: `account: { profile: AccountProfile; changePassword }`.

- [ ] **Step 1: Write the failing tests** with `renderToStaticMarkup`.

| Test | Assertion |
| :---- | :---- |
| shows the profile read only | Name, email and role are text, with no input. |
| asks for the current password | `currentPassword` (`autocomplete="current-password"`), `newPassword` and `confirm` (`new-password`, `minlength="8"`) |
| offers the other-device option | checkbox `signOutOthers`, label `Sign out other devices` |
| says how to change the email | `To change your email address, ask the Coordinator.` |
| helps a Google-only user | `If you do not know your password, sign out and use Forgot password.` |
| links the preferences | button `Email preferences` |

- [ ] **Step 2:** Run `pnpm test tests/unit/components`. Expected: the new tests FAIL.
- [ ] **Step 3:** Build the panel. Add the menu item `Account settings`, which opens a `SheetPopup` with that title. Reuse `FormField`, `PendingButton` and `FormFeedback`. In `TopBarWithData`, replace the direct `appUser` query with `getUser(ctx, state.actor.userId)`.
- [ ] **Step 4:** Run `pnpm test`, `pnpm lint` and `pnpm typecheck`. Expected: PASS.
- [ ] **Step 5: Commit:** `feat: Account settings panel with password change (issue #91, FR-ACC-01, FR-NTF-09, BR-18)`

---

### Task 8: Update the sitemap and check the whole change

**Files:** Modify `spec/SITEMAP.md` (§1, §7.4 C9 row, §8) and `playwright.config.ts`. Create `tests/e2e/account.spec.ts`.

- [ ] **Step 1:** Add the §8 row `Account settings | User menu | Own name, email address and role, and password change (FR-ACC-01)`. Change the §1 panel count from 3 to 4. Add the failed-email message to the Preferences row and the C9 row.
- [ ] **Step 2:** Write the end-to-end test. For each entry of `ROLES`: open `Account settings` and expect the role email. For the Student: submit a wrong current password and expect `The current password is not correct.` Do not change a seed password. Skip without `.env.local`, as `shell.spec.ts` does. Add `account` to both `portals` patterns in `playwright.config.ts`.
- [ ] **Step 3:** Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm test:e2e`. Expected: all PASS, with no skipped account test.
- [ ] **Step 4: Check by hand with fake accounts.** The owner does the Google and email checks.

| Check | Expected |
| :---- | :---- |
| Sign in with Google on a Coordinator-made account | It works with no link step. |
| **Forgot password** with a domain that does not exist | The page shows `DEAD_DOMAIN`. |
| Change a password with **Sign out other devices** | A second browser is signed out within 5 minutes. |
| Change an email on C9 | The old address, old password and old Google sign-in fail. The new link arrives. |

- [ ] **Step 5: Commit:** `docs: Account settings panel in the sitemap, with its end-to-end test (issue #91, FR-ACC-01, FR-NTF-07)`
