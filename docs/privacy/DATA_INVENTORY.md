# Data inventory and record rules: ThesIsko

**Status:** Draft for the owner, 6 December 2026. Not legal advice. PUP has not approved it.
**Marker `[CONFIRM]`:** PUP (its Data Protection Officer or privacy office) or the owner must decide.
**Covers:** NFR-07, BR-19, FR-PRV-01 to FR-PRV-06 (Functional Requirements v1.4). Issue #126, part of #114.
**Source:** the schema in `src/server/data/schema/` and the migrations in `db/migrations/` on 6 December 2026. Companion: `DATA_PRIVACY.md`.

## 1. What we gather

Each row is one group of data. "Original" is the place that holds the first copy. The system is never the original for school facts. The signed paper is the record (BR-01).

| # | Data | Who gives it | How it enters | Original | Stored in |
| :---- | :---- | :---- | :---- | :---- | :---- |
| 1 | Name, email address, role, active or not | The Coordinator, for every user | Typed on the Accounts screen (FR-ACC-04, FR-ACC-05) | PUP school records | `app_user` |
| 2 | Sign-in: password hash, session records, and the Google link (Google identifier, name, email). The hosting and sign-in services can also keep the IP address and browser type. | The user | Sign-in and password setup | Neon Auth, Google | Neon Auth tables |
| 3 | Study record: degree level, program start term, comprehensive exam date, writing course, Adviser | The Coordinator | Typed when the Student account is made | PUP school records | `thesis_instance` |
| 4 | Thesis title | The Student, or the Coordinator | Typed until Gate 1b (FR-ACC-09) | The Student | `thesis_instance` |
| 5 | Manuscript versions (PDF) and the change note of each | The Student | Direct upload to file storage | The Student | File storage, `manuscript_commit` |
| 6 | Scans of signed forms, the official receipt, evaluation sheets, minutes scans, conference and journal publication proofs | The Student, the Adviser, the Coordinator | Direct upload to file storage | Signed paper | File storage, `document_file` |
| 7 | Comments and replies on the manuscript and on scans | The Adviser, Panel Members, the Student | Typed | The author | `critique_thread`, `thread_reply`, `document_comment` |
| 8 | Consultation slots, meeting links, bookings, agenda, consultation log (place, topic, recommendations) | The Adviser, the Student | Typed | The author | `slot`, `booking`, `consultation_log_entry` |
| 9 | Committee seats, the defense schedule, room or link, substitutes | The Coordinator, the Adviser | Typed | PUP | `committee`, `committee_member`, `defense_attempt`, `defense_substitute` |
| 10 | Evaluation entries: scores, action taken, comments. Verdict, minutes, revision items | Panel Members, the Coordinator | Typed | The signed sheet | `evaluation_entry`, `evaluation_score`, `evaluation_comment`, `defense_attempt`, `minutes`, `revision_item` |
| 11 | Gate actions, document events with reasons, the outside statuses of ethics, IPMO, RPO and copyright, clearance items | The Coordinator, the system | Made by each action | The action | `gate_action`, `document_event`, `outside_status_event`, `clearance_item` |
| 12 | Audit records: actor id, role, action, target, short facts | The system | Made by each action | The action | `audit_record` |
| 13 | Notices, email log (event, result, error text), your email choices (notice preferences) | The system, the user | Made by events and settings | The system | `notification`, `email_log`, `notification_preference` |
| 14 | Sign-in attempt counters: a hash, no address | The system | Made at sign-in. Rows older than 15 minutes are deleted. | The system | `sign_in_attempt` |

**Files can hold more than the database does.** A signed form can show a signature, a student number, an email address (TDW 03), the score and the grade equivalent (TDW 08, TDW 13). The system shows no grade (BR-15), but it stores the scan.

## 2. What we do not gather

| Not gathered | Note |
| :---- | :---- |
| Student number, phone number, home address, birth date | No column holds them. A scan can show them. |
| Subject grades | BR-15 |
| Payment data | The system takes no payment. |
| Advertising or analytics data | The system has none. |
| Client address or device data in our own tables | The rate limit keeps a hash only. The privacy notice says that the hosting and sign-in services can keep the IP address and browser type. `[CONFIRM]` Read what Neon Auth keeps in its session records. This inventory did not verify it. |

## 3. Record rules (proposal)

Rules for an approved deletion request (FR-PRV-05). The three actions mean:

| Action | Meaning |
| :---- | :---- |
| **Delete** | The system removes the value or the file. |
| **Make anonymous** | The system replaces the value with a placeholder. The row stays. |
| **Keep** | The system changes nothing. The reason is in the last column. |

A **cleared thesis** is a Student whose Milestone 3 is `CLEARED`. An **unfinished thesis** is every other Student.

| # (from §1) | Record | Unfinished thesis, and every user without a thesis | Cleared thesis | Reason |
| :---- | :---- | :---- | :---- | :---- |
| 1 | Name, email | Make anonymous | Make anonymous | The name and email identify the person. The role and the row stay, because other records point to the row. |
| 1 | Staff who acted on a thesis (Adviser, Panel Member, Coordinator) | Keep the name `[CONFIRM]` | Keep the name `[CONFIRM]` | The name is part of the Student's record: the signed forms and the minutes show it. A staff account with no action is made anonymous. |
| 2 | Sign-in data and the Google link | Delete | Delete | The person no longer signs in. |
| 3 | Degree level, start term, writing course, Adviser link | Keep | Keep | Alone they do not identify a person after the name is gone. |
| 3 | Comprehensive exam date | Delete | Keep `[CONFIRM]` | A unique date can identify a person. PUP holds the original. |
| 4 | Thesis title | Delete | Keep `[CONFIRM]` | The title identifies the work. A cleared thesis is an academic record. |
| 5 | Manuscript files | Delete the file. The row, key and hash stay. | Keep `[CONFIRM]` | PUP may need the final copy. The key and the hash hold no personal data. |
| 6 | Form scans, receipt, evaluation sheets | Delete the file. The row, key and hash stay. | Keep `[CONFIRM]` | The signed paper is the record. The scan is a copy. PUP decides if the copy stays. |
| 7, 8, 10 | Typed text: comments, replies, agenda, consultation log, evaluation comments, minutes, revision items | Delete the text | Keep | The text is part of the thesis record. |
| 8 | Meeting links | Delete | Delete | A link can reach a private room. The process no longer uses it. |
| 9, 10 | Schedule, seats, scores, verdicts, action taken | Keep | Keep | They are facts about the process. The row points to an anonymous account. |
| 11 | Gate actions, document events, outside statuses, clearance items | Keep | Keep | Append-only (INV-08, BR-19). Reason text can hold names: see §5. |
| 12 | Audit records | Keep | Keep | Append-only (INV-08, BR-19). They hold ids and short facts. A title edit holds the old and new title: see §5. |
| 13 | Notices, email log | Keep | Keep | Append-only. Each row points to an anonymous account. `[CONFIRM]` The error text can hold an address: see §5. |
| 13 | Notice preferences | Delete | Delete | The process no longer uses them. |
| 14 | Sign-in counters | Already removed after 15 minutes | Same | |
| New | Blank TDW forms that the Coordinator uploads (issue #139) | Keep | Keep | Append-only (INV-08). A public form with no student data. The row points to the uploader's account. |
| New | The request log (FR-PRV-06) | Keep | Keep | Proof that we answered the request. It holds counts and ids, never the deleted values. |

**How the code applies these rules (7 Dec 2026, issue #130).** The rules are data in `src/server/domain/privacy-rules.ts`. A test fails when a table has no rule. Decisions that need PUP `[CONFIRM]`:

- A **staff account** that is the subject is made anonymous like any account. Its typed text on other Students' theses stays, because that text is part of those Students' records. The row points to the anonymous account.
- The **Return reason** of a milestone cannot be empty while the status is Returned (INV-18). The run writes `[Deleted]` there.
- The **room or link** of a defense is cleared for an unfinished thesis and kept for a cleared one.
- The **account's Neon Auth id** stays on the row until the Neon Auth user is removed (issue #130, step 6). A second run needs it.

## 4. What we cannot delete

The system deletes from itself only. These copies stay, and the privacy notice says so.

| Copy | Held by | Note |
| :---- | :---- | :---- |
| Signed paper forms, printed copies, school records | PUP | PUP rules apply. |
| Files that a user already downloaded | The Adviser, Panel Members, the Student | We cannot reach them. |
| Emails already sent | The recipient, and Resend | Resend deletes its data within 90 days after the account ends. |
| Logs of the host | Vercel | Its terms apply. |
| Database history | Neon | The Free plan keeps about 6 hours. A deleted value leaves the history after that. |
| Google account data | Google | The user manages it with Google. |

## 5. Open points `[CONFIRM]`

| # | Point | Proposal |
| :---- | :---- | :---- |
| 1 | The audit record of a title edit stores the old and new title (`students.ts`). It is append-only, so a deletion cannot clear it. | Store "changed" only, like the account edit does. This loses the old title. The owner decides. |
| 2 | Reason text in gate actions and document events can hold names. It is append-only. | Show a hint on the Return form: do not type personal details. |
| 3 | The `error` text in `email_log` can hold an address. | Check what the mail service writes there. Store a code only. |
| 4 | Does PUP keep the manuscript and the scans of a cleared thesis? | Ask the PUP Data Protection Officer and the Graduate School. |
| 5 | A staff member who acted keeps their name. | Ask the PUP Data Protection Officer. |
| 6 | The waiting period between Block and Delete is 30 days. | Ask the PUP Data Protection Officer. |
| 7 | What do the Neon Auth session records hold? | Read the Neon Auth tables on a test branch. |
