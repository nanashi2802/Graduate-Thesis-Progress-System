# ThesIsko: Question and Answer sheet

For the 4-minute Q&A: about 5 to 8 questions. Give the direct answer, add one fact, then stop. If you do not know, say "We have not tested that yet", and say what you would do.

**★ = likely and hard. Everyone must know these.** Text in *italics* is a note for you. Do not say it.

| Part | Topic | Rubric area | First | Second |
| :-- | :-- | :-- | :-- | :-- |
| 1 | Numbers | All | Everyone | |
| 2 | Product, users and thesis process | Functional, Usability, Innovation | | |
| 3 | Architecture, database and stack | Pitch, Maintainability, Compatibility | | |
| 4 | Performance, reliability and limits | Performance, Reliability | | |
| 5 | Security and privacy | Security | | |
| 6 | Testing and product quality | Testing and QA | | |
| 7 | Software process and team | Testing and QA, Maintainability | | |
| 8 | Reference: stack and free plans | Pitch | | |

---

## 1. Numbers to remember

| Product | | Quality | | Free plan limits | |
| :-- | :-- | :-- | :-- | :-- | :-- |
| Roles | 4 | Unit and integration tests | 2,142 passed, 0 failed | Database (Neon) | 1 GB |
| Milestones | 3 | Browser tests in CI | 64 passed, 64 skipped | File storage (Neon) | 5 GB |
| Database tables | 41 | Public pages, live | 0.2 to 0.3 s | Data transfer (Neon) | 5 GB a month |
| Defense notice | 7 days or more | Failed sign-ins allowed | 5 in 15 minutes | Emails (Resend) | 100 a day, 3,000 a month |
| File limit | 50 MB | File link life | 5 minutes | Request size (Vercel) | 4.5 MB |

## 2. Product, users and thesis process

| Question | Answer |
| :-- | :-- |
| **What problem does it solve, and for whom?** | Students do not know the next step. Advisers lose comments between versions. The Coordinator checks rules by hand. Now they all see the same status. |
| ★ **How is it different from existing tools?** | Drive stores files, and a tracker lists tasks. ThesIsko knows this thesis process: who acts next, what blocks them, and why. It also links each comment to a manuscript version. |
| ★ **Can you show the complete workflow?** | A whole thesis takes months, so the video shows three Students at three stages: Proposal, Pre-Final and clearance. Automated tests run each milestone from start to close. We can open any of them live. |
| ★ **What is not finished?** | Search with saved filters, and forms that fill in automatically. One rule waits for the program: when a Panel Member may return a manuscript. |
| **Are the outputs accurate?** | A score cannot be more than its weight. The Coordinator checks each entry against the signed sheet before the Student sees any result. |
| ★ **Have intended users tested it?** | *With results:* "Yes. [Number] people tried it: [roles]. They found [problem], and we changed [fix]." *Without:* "Not in a formal test yet. That is our most important next step." |
| **How do you know it is user-friendly?** | We set rules and tested them: one next step on each dashboard, a reason on each blocked button, readable contrast and keyboard use. |
| ★ **Do the rules match the real PUP process?** | We built them from the official guidelines and the TDW forms. Some questions for the Graduate School are still open. *If true, add who confirmed them.* |
| **Why no e-signature?** | The signed paper is the official record. We check that the upload matches it. We do not replace it. |
| **What if the system and the paper disagree?** | The paper wins. The stage cannot close until the mismatch is fixed. |
| ★ **What if the Coordinator is absent?** | Only the Coordinator closes a stage, by design. More than one Coordinator account is allowed, so a second person can cover. |
| ★ **Why only one role for each account?** | It keeps access simple and safe. A professor can be an Adviser and a panelist in real life, so we would review this with the Program Chair before a pilot. |
| **What if a Student fails the defense?** | The milestone returns to Draft, the manuscript unlocks, and a new attempt follows. The old attempt stays on record. |
| **What if a form or a rule changes?** | The Coordinator can upload a new form and change some values, such as the notice days. A new step needs a code change. |
| **Is it in use now? What if a professor refuses?** | Not yet. It is a working system with demo data. The panel must endorse in the system, so a pilot needs their agreement and the program's approval. |

## 3. Architecture, database and stack

| Question | Answer |
| :-- | :-- |
| ★ **Explain the architecture.** | The browser shows the screens. The server checks access, applies the rules, and is the only part that reaches the database. Files go directly from the browser to private storage, with a link that the server signs. |
| **Explain the database design.** | Relational Postgres, 41 tables. The thesis is the center. It has milestones, and each milestone has its versions, documents and defense. The database also enforces key rules, such as one thesis for each Student. |
| **Why this stack?** | One language, TypeScript, for the screens and the server. Postgres fits data with many relations. Every service has a free plan, which was our constraint. |
| **Why one provider for database, files and sign-in?** | Fewer accounts and one region. The risk is one outage for all three. |
| **What if Neon or Vercel goes down, or changes its plan?** | The app stops during an outage. We can move, because Postgres and S3 are open standards. Sign-in would take the most work. |
| ★ **How do you validate input?** | Four layers: the browser form, the server action, the process rules, then database constraints and triggers. |
| **Why not Zod?** | Our forms are small, and most checks are process rules that depend on the database. Zod checks the shape of data, not who may endorse. The weak point: a developer could forget a field check. With larger forms, we would add it. |
| **What if two people act at the same moment?** | Important writes run in a transaction. We know one gap, in committee seats, and it is logged as an issue. |
| **Is the code modular and easy to change?** | Rules, data access, files, notifications and screens are separate modules. If a change breaks a tested rule, the test fails before the merge. |
| **Why a web app? Which devices?** | Manuscripts and scans need a large screen, and there is nothing to install. The layout also works on tablets and phones. |
| ★ **Did you test other browsers?** | Automated tests use Chromium, the base of Chrome and Edge. *Add only what you checked by hand.* |

## 4. Performance, reliability and limits

| Question | Answer |
| :-- | :-- |
| ★ **What is the response time?** | Live public pages start to answer in 0.2 to 0.3 seconds: the median of 10 requests for each page, from one laptop. Signed-in pages were measured only in development: 0.3 seconds for Schedule to 1 second for Defense. |
| **How did you make it faster?** | Database queries now run together, not one after the other. Schedule went from 1.6 seconds to 0.3 in development. |
| ★ **What if many users come at once?** | We have not run a load test, so we claim no number. Serverless functions add capacity with the requests. |
| **What if the connection drops?** | A file becomes a record only after the server confirms it. If not, nothing is recorded, and the user uploads again. |
| **What about invalid actions and errors?** | The server refuses with a reason. A change and its audit row save together, or not at all. Each portal has an error page. |
| ★ **Do you have backups?** | A snapshot of the demo database, a script that restores from it, and 6 hours of history. An automatic backup of new data comes before a pilot. |
| ★ **How would you improve reliability?** | A read replica: a synchronized copy that serves reports. Also a scheduled backup in another place, because a replica copies mistakes too. |
| **Would the replica show old data?** | It can be a little behind. That is replication lag. So rule checks read from the primary. |
| ★ **Which limit comes first?** | Probably file storage or data transfer, 5 GB each. By our estimate, that is about 15 complete theses stored, or 330 manuscript downloads a month. |
| **Can it scale to all of PUP?** | Not on the free plan. It needs a paid plan, and other colleges need their own forms and rules. |
| ★ **Vercel allows 4.5 MB. How do you accept 50?** | The file never goes through our server. The server signs a link, and the browser uploads directly to storage. |
| **Are 1 GB and 100 emails a day enough?** | For a pilot, yes. The database holds only text. A busy defense week could reach the email limit, but in-app notifications still work. |
| **What would you upgrade first?** | Hosting, because the free plan has no data processing terms for real student data. Then Neon. |

## 5. Security and privacy

| Question | Answer |
| :-- | :-- |
| ★ **How are accounts and data protected?** | Only the Coordinator makes accounts. Passwords are hashed, and failed sign-ins are limited. File links expire after 5 minutes. Emails never contain manuscript text, scores or verdicts. |
| ★ **How are restricted functions secured?** | On the server. Each read and write checks the role and the person's relation to that thesis. Hiding a button is only for convenience. |
| **SQL injection and script injection?** | Queries send values as parameters, not as command text. React escapes what users type, and no page shows HTML from a user. |
| ★ **Can anyone change the audit log?** | Not in the app: the database refuses it, even for the Coordinator. A person with full database access could turn that off, so we would limit access and keep an outside copy. |
| **Can a submitted version be changed?** | No. The one planned exception is an approved privacy deletion, which is logged. |
| ★ **What about a virus renamed to `.pdf`?** | We check the declared type, size and hash, not the content. It could be stored, but it would not open in our viewer. A content check and a virus scan are needed before real use. |
| **What if the Coordinator's account is stolen?** | It is our highest-risk account. Every action is logged, and the paper is still the record. Two-factor sign-in is a good next step. |
| ★ **Do you comply with the Data Privacy Act?** | Not fully, so we use only fictional data. We have a privacy notice, and block and delete functions. Real data needs PUP approval, hosting with proper data terms, and a privacy impact assessment. |
| **Did you do a penetration test?** | No. We have automated access tests. A penetration test comes before real data. |

## 6. Testing and product quality

| Question | Answer |
| :-- | :-- |
| **What testing methods did you use?** | Unit tests for rules, integration tests on a real Postgres engine, and end-to-end tests in a browser. They run on every pull request. |
| ★ **How many passed or failed?** | 2,142 unit and integration tests passed, and none failed. In the browser, 64 passed and 64 were skipped. |
| ★ **Why were 64 skipped?** | They need a signed-in account, and our public repository holds no password. The other tests still check the access rules. |
| ★ **What is your test coverage?** | We have not measured the percentage. The main rules and status changes have tests. A coverage tool is an easy next step. *2,142 is a count, not full coverage.* |
| **Which defects did you correct?** | The most serious: no way to upload the appointment forms, so a Proposal could not finish. Automated tests missed it. We found it in a browser walkthrough and fixed it. |
| **Is it free of defects now?** | No. Two actions at the same moment could leave a committee one seat short. The chance is small with one Coordinator, and we know the fix. |
| **What technical debt do you have?** | Some pages run queries one after the other, one committee check needs a lock, and an upload can fail without a clear message. |
| ★ **Quality assurance or quality control?** | Assurance prevents defects through the process, such as our definition of done. Control finds defects in the product, such as our tests. |
| **Verification or validation?** | Verification: did we build it right? Our tests do that. Validation: did we build the right thing? Real users must confirm that. *With no user test, say this is the main gap.* |
| ★ **Strongest and weakest ISO 25010 characteristic?** | Strongest: maintainability, with modules, documents and traceable tests. Weakest: performance, because we have no load test. |
| **How do you measure quality?** | Test results, defects found and closed, and response time. We do not yet measure user satisfaction. |

## 7. Software process and team

| Question | Answer |
| :-- | :-- |
| ★ **Which development model?** | Incremental: a technical trial first, then one milestone at a time. Each phase had an exit test. *Do not say Scrum unless you ran sprints.* |
| **How did you gather requirements?** | From the official guidelines and the 13 TDW forms. Each has an ID and a priority: Must, Should or Could. |
| **How do you handle a change?** | Record the decision, update the requirement with a new version, then change the code. |
| ★ **How do you trace a requirement?** | By its ID. Search BR-09, the 7-day rule, and you find the document, the code, the test and the commit. |
| **How do you control releases?** | A branch, then a pull request into `dev`, then a release into `main`. Nobody pushes directly to `main`. |
| **When is a task done?** | When it meets our written definition: checks pass, the server checks access, and each blocked action gives its reason. |
| **How did you manage risk?** | A risk list with a response for each. File storage was the riskiest, so we tested it first. |
| **What would you do with one more month?** | A test with real users, a load test, and a backup that we restore at least once. |

**Agree on these as a team. The answers must be true.**

| Question | Prepare |
| :-- | :-- |
| ★ **Did you use AI?** | *The repository is public and describes the AI agents.* Example: "Yes. AI agents wrote much of the code from our requirements. We made the decisions, and every change passed the same checks. Ask us about any part." |
| ★ **Who reviews the code?** | *Automated checks run on every pull request, and the repository describes an AI reviewer. Say which changes a member reviewed.* |
| ★ **Which part did you work on?** | *Each member: one part, one problem in it, and how it was solved.* |
| **What was the hardest part?** | *Use your own experience.* Example: "The rules between roles, such as when the manuscript locks and who can unlock it." |

---

## 8. Reference: stack and free plans

### The stack

| Layer | What we use | Why | Trade-off |
| :-- | :-- | :-- | :-- |
| Language | TypeScript (strict) | One language, and type errors show before the app runs | More setup than JavaScript |
| Framework | Next.js 16, React 19 | Screens and server in one project | Changes fast |
| Hosting | Vercel Hobby, Singapore | Built for Next.js, with a preview for each change | Serverless limits, non-commercial only |
| Database | PostgreSQL on Neon | Fits related data and enforces rules. Has test branches. | Sleeps after 5 minutes with no use |
| Database access | Drizzle ORM | Typed queries, and migrations in plain SQL | Less automatic than Prisma |
| Validation | Our own checks, then Postgres constraints and triggers | Most checks are process rules | Needs discipline |
| Sign-in | Neon Auth (Better Auth), email and Google | We store no passwords ourselves | Depends on one provider |
| Files | Neon Object Storage (S3-compatible) | Direct upload, and we can move it | Shares its transfer limit with the database |
| Email | Resend | Simple API, sends from our own domain | 100 emails a day |
| Daily job | Vercel Cron | Reminders and digests, with no extra service | Once a day only |
| Interface | Tailwind CSS, shadcn/ui on Base UI, Lucide, Motion | Accessible parts that we own | We maintain them |
| PDF viewer | react-pdf (PDF.js) | Manuscript and comments side by side | Large library |
| Tests | Vitest, PGlite, Playwright | Real Postgres in memory, with no password | Heavier than mock data |
| Automation | GitHub Actions | Free checks on each pull request | Free only while the repository is public |

### Free plan limits

Checked on 14 Dec 2026, on each provider's own pages.

| Service | Limit | Free plan | If we pass it |
| :-- | :-- | :-- | :-- |
| **Neon** | Database storage | 1 GB | New writes fail. Reading still works. |
| | File storage | 5 GB | Not stated on the pages that we read |
| | Data transfer, database and files | 5 GB a month | Database stops until next month or an upgrade |
| | Compute | 100 CU-hours a month, up to 2 CU | Database stops until next month or an upgrade |
| | Restore history | 6 hours, up to 1 GB of changes | Older states are lost |
| | Branches, snapshots, replicas | 10, 1 (by hand), 3 | |
| | Sign-in users | 60,000 a month | |
| **Vercel** | Data transfer | 100 GB a month | The feature can stop for up to 30 days. No surprise bill. |
| | Requests and function calls | 1,000,000 each a month | Same |
| | Active CPU and memory | 4 hours, 360 GB-hours a month | Same |
| | Each function | 300 seconds, 2 GB, 1 vCPU | |
| | Request or response size | 4.5 MB | |
| | Deployments | 100 a day, 45 minutes each | |
| | Cron | Once a day, up to 59 minutes late | |
| | Logs | Kept for 1 hour | |
| **Resend** | Emails, one for each recipient | 100 a day, 3,000 a month | Refused and not sent later. The step still completes. |
| | Domains, speed, logs | 3, 10 requests a second, 30 days | |
