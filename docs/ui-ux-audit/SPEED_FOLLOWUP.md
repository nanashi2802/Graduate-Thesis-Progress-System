# Page speed follow-up (after issues #85 and #97)

**Date:** 5 Dec 2026. **IDs:** NFR-01, NFR-04, NFR-06.
**Evidence:** the diagnosis comment on issue #97 and `DESIGN_DECISIONS.md` (issue #85 closed).
**Rules:** `AGENTS.md` wins over this file. Commit and push only when the owner says so.

## Step 1: Commit the issue #85 changes

**Status (5 Dec 2026):** committed on `ui/issue-85-pending-mark`. At the time of this plan, they were in the working tree of `chore/dependency-audit`.

| File | Change |
| :-- | :-- |
| `src/components/patterns/loading/pending-mark.tsx` (new) | The loading mark of a link that changes only the query |
| `commit-selector`, `thread-feed`, `inbox`, `queue-table` (`index.tsx`) | Use the mark |
| `src/app/coordinator/documents/view.tsx` | Use the mark |
| `src/app/coordinator/audit/view.tsx` | "Clear filters" is a `<Link>`. The form remounts when the filters change. |
| `tests/unit/components/pending-mark.test.ts` (new) | Test of the mark |
| `docs/ui-ux-audit/DESIGN_DECISIONS.md`, this file | Records |

1. Make a branch from `dev` for these files.
2. Do not add `package.json`, `pnpm-lock.yaml` or `pnpm-workspace.yaml`.
3. Run `pnpm lint`, `pnpm typecheck`, the full `pnpm test` and `pnpm test:e2e`.
4. Open a pull request into `dev`.

The full `pnpm test` did not run after the last edit. Step 3 is required.

## Step 2: Measure the deployment

Do this before steps 3 to 5. It decides if they are needed.

1. Open a preview of `dev`. It needs the owner's Vercel sign-in.
2. Sign in with a test account of each role.
3. In the browser Network panel, record the page time of the 4 home pages. Use the median of 5 loads.
4. Wait 10 minutes with no use of the app or the database. Record one sign-in and one page load (cold start).
5. Write the numbers in this file.

**Decide:** if each home page is near 300 ms warm, skip step 3.

## Step 3: Shorten the read chains

Do one row at a time. Keep each access check before the data read (NFR-01). Write the query-count test first.

| # | Change | File |
| :-- | :-- | :-- |
| 3.1 | Move the thread count and `adviseeLoad` into the first parallel group | `src/server/data/queues.ts` |
| 3.2 | In `loadMilestoneContext`, run the PR, committee and attempt reads together | `src/server/data/milestone-facts.ts` |
| 3.3 | In `panelDashboard` and `canReadManuscript`, run the independent reads together | `queues.ts`, `scope.ts` |
| 3.4 | Remove the second `thesisRelation` query | `manuscript.ts`, `scope.ts` |
| 3.5 | On the Student dashboard, do not read the full thread list for a count | `src/app/student/dashboard/page.tsx` |

## Step 4: Idle connections and cold start

Do these only if step 2 shows the delay on the deployment.

| # | Change | Warning |
| :-- | :-- | :-- |
| 4.1 | Set a longer `idleTimeoutMillis` in `src/server/data/db.ts` | A paused function can keep a dead connection. Test it on a preview. |
| 4.2 | Send one small query when the login page opens, to wake the database | Each visit uses compute hours, also a visit by a bot. Do not add a repeating ping. |

## Step 5: Indexes

Not needed for speed now. The largest table has 233 rows (dev data).

1. Add indexes to `src/server/data/schema/` for the foreign keys of `notification`, `audit_record`, `email_log`, `gate_action` and `document_event`.
2. Run `pnpm db:generate --name <name>`, then `pnpm db:migrate`.

## Open concerns

| Concern | State |
| :-- | :-- |
| Student, Adviser and Panel Member home pages | 634, 359 and 459 ms on a development machine. The target is about 300 ms. |
| Deployment | Not measured |
| Cold start | Not captured |
| Production URL | `thesisko-pup.me` (since 11 Dec 2026, PRD D-36; it redirects to `www.thesisko-pup.me`). `thesisko-pup.vercel.app` and `thesisko-tau.vercel.app` still serve the app. Production builds from `main`, which takes a pull request from `dev` only. |
| A click with a cold prefetch cache | Shows no loading mark |
| Older laptops | Only a slowed processor was tested. The landing page froze for 1.9 s at 6 times slower. Test a real old laptop. |
| PDF drawing speed | Not measured |
