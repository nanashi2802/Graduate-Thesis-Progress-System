# Data privacy: ThesIsko

**Status:** Draft for the proposal, 5 December 2026. Not legal advice. PUP has not approved it.
**Marker `[CONFIRM]`:** PUP (its Data Protection Officer or privacy office) or the owner must decide.
**Covers:** NFR-01, NFR-07, BR-04, BR-08, BR-15, BR-19, FR-PRV-01 to FR-PRV-06. Companions: `BREACH_RESPONSE_PLAN.md`, `DATA_INVENTORY.md` (what we gather, and the record rules). The user text is the `/privacy` page.

## 1. Position

The Data Privacy Act of 2012 (Republic Act 10173) applies when the system holds data about real people. Information about a person's education is **sensitive personal information** (§3(l)). A privacy notice or a consent box does not remove any duty.

**Owner rules (5 December 2026):**
1. The system uses only the data that its intended use needs.
2. Development, tests and demonstrations use fake data only.
3. The "never delete" rule (BR-19) is a rule for development. A person can ask for the deletion of their data.
4. Data that the process no longer uses is marked as not in use.

The owner approved the change of BR-19 on 6 December 2026 (Functional Requirements v1.4, PRD D-34). BR-19 keeps all rows, file keys, hashes and audit records. Its one exception is the stored file, which the Coordinator may delete for an approved request. Rules 3 and 4 are **not built yet** (section 8). The record rules are in `DATA_INVENTORY.md`. PUP has not approved them.

## 2. Roles

| Role | Who |
| :---- | :---- |
| Personal information controller | PUP, for the CpE graduate program `[CONFIRM]` |
| Accountable person and Data Protection Officer | The PUP Data Protection Officer `[CONFIRM]` name |
| System owner | The CpE department office that runs the system `[CONFIRM]` |
| Processors | The services in section 6 |
| Data subjects | Students, Advisers, Panel Members, the Coordinator |

## 3. Data and purpose

| Data | Purpose | Seen by | Proposed retention `[CONFIRM]` |
| :---- | :---- | :---- | :---- |
| Account: name, email, role, status, Google identifier | Sign-in and access | Self, Coordinator | While active, then marked not in use |
| Study record: degree level, start term, exam date, writing course, title, Adviser | Thesis process, residency warning | Self, Adviser, Coordinator, assigned Panel Members (part) | Follows the PUP student records rule |
| Manuscript versions | Review and defense | Self, Adviser, Panel Members after BR-08, Coordinator | Follows the PUP thesis records rule |
| Signed form scans (they hold signatures), official receipt, evaluation sheets, conference and journal publication proofs | Proof for each gate and clearance | By role | Follows the PUP records rule |
| Comments, minutes, consultation log, schedules, meeting links, evaluation entries, verdicts | Thesis process | By role | Until the thesis record closes, then as PUP sets |
| Outside-office statuses: ethics, IPMO, RPO, copyright | Gates and clearance | By role | Follows the PUP records rule |
| Audit records | Accountability | Coordinator | As long as the related record |
| Notices, email choices and email log | Delivery and follow-up | Self, Coordinator (log) | 12 months |
| Technical logs and sessions at the providers, such as IP address and browser type `[CONFIRM]` the fields and periods | Security and operation | Maintainers, providers | As each provider sets |
| Sign-in attempt counts (a hash, no address) | Stop password guessing | Nobody in the app | Already removed when old |

The system shows no subject grade and no grade equivalent (BR-15), and holds no advertising or analytics data. **But** the scanned evaluation sheets (TDW 08 and TDW 13) have fields for the score and the grade equivalent, and TDW 03 has an email field. So the stored files can hold them.

**Minimization check, before real use:** `[CONFIRM]` that the process needs the comprehensive exam date, the official receipt scan and the full signature scans. Remove each item that it does not need.

## 4. Lawful basis `[CONFIRM]`

§13 forbids the processing of sensitive personal information unless an exception applies. The two likely candidates:

| Option | Meaning | Concern |
| :---- | :---- | :---- |
| §13(b): provided for by existing laws and regulations | The university runs its graduate program under its charter and rules | PUP must name the law or rule, and it must guarantee protection |
| §13(a): consent | Specific consent before the processing | Consent can be weak when a Student must use the system to finish. A person can withdraw it. |

PUP picks the basis. If it picks consent, the system needs a recorded acknowledgement before first use. That is not built.

## 5. Rights of the data subject (§16)

| Right | How to serve it now | Gap |
| :---- | :---- | :---- |
| Be informed | The `/privacy` page | PUP approval |
| Access | The Coordinator exports a Student dossier (FR-DOC-10) | No export for staff. The dossier is not every data item. |
| Correction | The Coordinator corrects account data and titles | A locked file needs a Return and a new version |
| Erasure or blocking | The Coordinator blocks an account (C11), then deletes it after a waiting period (30 days `[CONFIRM]`). Delete is final. Each step is logged. | Built (issues #127, #129, #130). The rules need PUP approval (`DATA_INVENTORY.md` §3 and §5). |
| Complaint | The National Privacy Commission, named on `/privacy` | None |

**Only Coordinator `[CONFIRM]`:** the app refuses a privacy action on the actor's own account and on the last active Coordinator (FR-PRV-06). If the only Coordinator asks for a block or a deletion, the owner handles it outside the app. The owner then writes the request log row by hand with the same fields (received date, identity check code, approval reference, outcome).

**Request procedure `[CONFIRM]`:** the person writes to the privacy office. The office checks the identity, logs the request, decides, and answers with the reason. Target: 30 days.

## 6. Processors

Read 5 December 2026 from each company's own pages. Terms change: check them again before real use.

| Service | Use and place | Data terms | Breach notice to us | Open problem |
| :---- | :---- | :---- | :---- | :---- |
| Vercel | Website and server functions (`sin1`). Main processing is in the United States. | [DPA](https://vercel.com/legal/dpa) covers Pro and Enterprise only. [Privacy notice](https://vercel.com/legal/privacy-notice). | "Without undue delay" (DPA §8.3, paid plans) | **Blocker.** See below. |
| Neon (Databricks) | Database, sign-in, files (Singapore) | [Schedule](https://neon.com/dpa) and [Databricks DPA](https://www.databricks.com/legal/dpa). [Privacy notice](https://www.databricks.com/legal/privacynotice). [Sub-processors](https://www.databricks.com/legal/databricks-subprocessors). | Within 72 hours (DPA §6.2) | The DPA takes effect by signature. No backups are included (§9.1). `[CONFIRM]` that it covers the Free plan. |
| Resend | Notice emails (United States) | [DPA](https://resend.com/legal/dpa), part of the terms. [Privacy notice](https://resend.com/legal/privacy-policy). [Sub-processors](https://resend.com/legal/subprocessors), which include AI companies. | "Without undue delay" (§8.6) | Deletes customer data within 90 days after account end |
| Google | Optional sign-in | [Privacy policy](https://policies.google.com/privacy). [API user data policy](https://developers.google.com/terms/api-services-user-data-policy). | Not a processor agreement | The app must publish a privacy policy that describes its use of Google data |

**Vercel blocker (Hobby plan):**
- The DPA names Pro and Enterprise customers only. Hobby has no data processing terms.
- DPA Schedule 1 §6.1 says that customers are prohibited from including sensitive data or special categories of data. The DPA does not define the term for this case. Education data is sensitive under Philippine law.
- The [terms](https://vercel.com/legal/terms) limit Hobby to personal or non-commercial use, and let Vercel train AI models on "Your Content" until you opt out.

Do not put real people's data on Vercel Hobby. Options: ask Vercel and PUP in writing, move to a paid plan, or move to another host. Each needs an owner decision, because the project uses free tiers only (AGENTS.md §10).

**Owner decisions (5 December 2026):** hosting on a PUP server is out of scope, because it takes long to set up and needs a maintainer. The app is not in use and not public. Fake data stays until the system is ready to comply. The research is in issue #117.

Section 21 keeps PUP responsible for the data that these companies handle. `[CONFIRM]` the cross-border terms (NPC Advisory 2024-01 gives model clauses).

## 7. Security measures in the system

- The server checks access for each read and write (NFR-01). The browser never reads the database.
- Roles are exclusive (BR-03). A Panel Member reads a manuscript only after the appointment and the agreement (BR-08).
- Files go straight to private storage with short-lived links. File keys are written once.
- Sign-in has a rate limit. Only accounts that the Coordinator made can sign in.
- Audit records are append-only.
- Notice emails hold no manuscript text, comment, score or verdict.

**Not done:** privacy impact assessment, staff training, written access review, backup and restore plan (Neon Free keeps 6 hours of history), penetration test.

## 8. Gaps to close before real data

| # | Gap | Owner |
| :---- | :---- | :---- |
| 1 | Resolve the Vercel terms (section 6) | Owner, PUP |
| 2 | Privacy impact assessment | PUP Data Protection Officer, department |
| 3 | Lawful basis and approval of the notice | PUP |
| 4 | Register the system with the National Privacy Commission, if the thresholds apply | PUP |
| 5 | Retention periods, and the government records disposal rules that apply `[CONFIRM]` | PUP |
| 6 | Block and deletion are built (issues #127, #129, #130, fake data only). Still open: the "not in use" marking and retention (#115), export and correction (#128), and PUP approval of the record rules. | Developer, PUP |
| 7 | Agreements with processors (sign the Neon DPA) | PUP |
| 8 | Backup and restore plan | Developer, owner |
| 9 | Access by staff from outside PUP property (§23(b) limits it and needs approval by the agency head). Ask how it applies to cloud hosting. | PUP |

**Work items:** requirements and record rules #126, request log and guard #127, export and correction #128, block #129, deletion #130 (parent #114), notice page #112, breach plan #113, access, correction and deletion by the Coordinator #114, unused data and retention #115, consent record #116, research #117.

## 9. Sources

[Republic Act 10173](https://lawphil.net/statutes/repacts/ra2012/ra_10173_2012.html) was read for §3, §11 to §13, §16 and §20 to §24. National Privacy Commission circulars (16-03 breaches, 2022-04 registration, 2023-06 security) come from secondary summaries, because the Commission site refused automated reading. Read the circulars before you rely on them.
