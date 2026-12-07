# Personal data breach response plan: ThesIsko

**Status:** Draft, 6 December 2026. Not approved. Not legal advice. Fill each `[CONFIRM]` before real use.
**Basis:** Republic Act 10173 §20(f) and NPC Circular 16-03. We compared the circular details with an unofficial copy of the text (6 December 2026, https://legaldex.com/laws/personal-data-breach-management). That copy does not verify later amendments. Check the official text (section 9, item 2).

## 1. What counts

A **security incident** is an event that affects, or can affect, the confidentiality, integrity or availability of data. A **personal data breach** is an incident that leads to the unlawful or unauthorized access, disclosure, change, loss or destruction of personal data.

Examples for this system:
- A user sees another user's manuscript, form or record.
- A secret (database URL, storage key, email key, cookie secret, cron secret) is exposed.
- An account is taken over.
- A file link or an export reaches the wrong person.
- Data is lost or changed with no good copy.
- A processor reports a breach.

Report each suspected case. The team decides whether it is a breach. Nobody is blamed for a report.

## 2. Team `[CONFIRM]` names and contacts (keep them outside the public repository)

| Role | Duty |
| :---- | :---- |
| Incident lead (system owner) | Runs the response, keeps the timeline |
| PUP Data Protection Officer | Decides on notification, speaks to the National Privacy Commission |
| Technical lead | Contains, investigates, recovers |
| CpE Thesis Coordinator | Identifies affected users, helps them |
| Head of agency or delegate | Accountable for compliance (RA 10173 §22) |
| Backup for each role | Acts when the first person is away |

At least one team member must have the authority to make immediate decisions (Circular §5).

## 3. Clock

**72 hours** from the time that anyone on the team knows of, or reasonably believes in, a breach that needs notification (Circular §17(A)). Notify the Commission **and** the affected people within this time (Circular §18(A)). Do not wait to be certain of its size.

Notification is needed when **all** of these are true (Circular §11):
- The data is sensitive personal information, or it can enable identity fraud (for example a username with a password, or a copy of an ID).
- There is reason to believe that an unauthorized person got it.
- It is likely to cause a real risk of serious harm.

Education data is sensitive (Circular §3(L)). Treat a doubtful case as notifiable, and ask the Data Protection Officer at once.

| Rule | Detail |
| :---- | :---- |
| Permitted delay (Circular §17(B)) | Only as far as needed to find the scope, to stop more disclosure, or to restore the system |
| No delay (Circular §17(C)) | 100 or more affected people, or disclosed sensitive data that will harm a person. Send the notice with the facts that you have. |
| Full report (Circular §17(C)) | Within 5 days, unless the Commission allows more time |
| Concealment (RA 10173 §30) | A crime: to conceal, on purpose or by omission, a breach that must be notified. `[CONFIRM]` the wording and the penalty. |

## 4. Steps

| # | When | Action |
| :---- | :---- | :---- |
| 1 | At once | The finder tells the incident lead. Do not discuss it in a public issue, pull request or chat. |
| 2 | First hour | Open the incident record (section 6). Note the time of discovery. Tell the Data Protection Officer. |
| 3 | First hours | Contain (section 5). Keep evidence before you change things. |
| 4 | Within 24 hours | Find what data, whose, how many, how, and whether it is still open. |
| 5 | Within 72 hours | The Data Protection Officer decides. Send the notices (section 7), or write why none is needed. |
| 6 | Within 5 days of the notice | Send the full report to the Commission. |
| 7 | After recovery | Fix the cause, add a test, review the plan. |

## 5. Containment

Warning: copy the logs first. Several logs are short-lived, and the Neon Free history window is 6 hours.

| Case | Action |
| :---- | :---- |
| Wrong access in the app | Take the route or the deployment offline, or roll back in Vercel. Fix the access check. Add a test. |
| Exposed secret | Make a new value, set it in Vercel, redeploy, then revoke the old value: `DATABASE_URL` password, `NEON_AUTH_COOKIE_SECRET`, storage keys, `RESEND_API_KEY`, `CRON_SECRET`, Google client secret. |
| Account taken over | Deactivate the account. End its sessions in Neon Auth. Reset the password. |
| Exposed file link | Rotate the storage keys, which ends the signed links. |
| Data loss or damage | Stop writes. Restore a Neon branch to a time before the event. |
| Processor breach | Ask the processor for the facts in writing. Our 72-hour clock does not wait for them. |

**Evidence:** `audit_record`, `email_log`, Vercel request logs, Neon logs, provider messages, screenshots. Keep them in a restricted place, never in the repository.

## 6. Incident record

Keep one record for each incident and each near miss, also when no notice is sent:

- ID, finder, time found, time of the event
- Impact: confidentiality, integrity or availability (Circular §22)
- What happened, and how it was found
- Data types, number of people, whether the data was encrypted
- Containment actions with times
- Notification decision, reason, who decided, when
- Root cause, fix, follow-up actions and dates
- Team decisions, outcome and help given to the affected people (Circular §9)

A summary of all incident records goes to the Commission each year (Circular §22). `[CONFIRM]` the due date, and whether PUP's annual report includes this system.

## 7. Notices

**To the Commission (through the Data Protection Officer), in writing or electronically (Circular §17(D)):**
- Nature of the breach: how it occurred, the weakness of the system, and a timeline
- Approximate number of people or records
- Likely consequences
- Data involved, with the sensitive data and the identity fraud data named
- Measures taken or planned: to secure or recover the data, to reduce harm, to tell the affected people (or why this is late), and to prevent a repeat
- Name and contact details of the Data Protection Officer

`[CONFIRM]` how to file. The Commission has an online system (DBNMS) and a 2026 advisory on it, which we did not read.

**To affected people** (Circular §18(C), (D)): plain words, direct to each one, by secure means. Check who receives it. If individual notice is not possible, ask the Commission to approve a public notice.

> Subject: Important notice about your data in ThesIsko
>
> On [date] we found that [what happened]. The data involved: [list].
> What we did: [actions].
> What you can do: [steps, for example change your password].
> How we help you: [assistance].
> Contact: [Data Protection Officer contact].

Do not put another person's data, or details that help an attacker, in a notice.

## 8. Readiness `[CONFIRM]`

- [ ] Names, contacts and backups are filled in and stored outside the repository.
- [ ] The team has the access to Vercel, Neon, Resend and Google to do section 5.
- [ ] Each processor has our security contact.
- [ ] The Neon DPA is signed, and the Vercel terms problem is resolved (`DATA_PRIVACY.md` §6).
- [ ] A restore from a Neon branch was tried once.
- [ ] The team ran one tabletop exercise (section 10). Repeat it each year.
- [ ] The team reviews this plan at least each year, and records the review date and the next date (Circular §10).

**Last review:** not reviewed yet. **Next review:** `[CONFIRM]`.

## 9. Owners of the open points

The owners are proposals. The system owner accepts or changes each one.

| # | Open point | Where | Owner |
| :---- | :---- | :---- | :---- |
| 1 | Names, contacts and backups of the team | §2, §8 | System owner |
| 2 | Check sections 3, 6 and 7 against the official text of NPC Circular 16-03, its later issuances and RA 10173 §30 | §3 | System owner gets the text. PUP Data Protection Officer confirms. |
| 3 | Is this system part of PUP's annual security incident report? | §6 | PUP Data Protection Officer |
| 4 | Access to Vercel, Neon, Resend and Google for containment | §8 | Technical lead |
| 5 | Our security contact at each processor | §8 | System owner |
| 6 | Neon DPA signature and the Vercel terms problem | §8 | System owner, PUP |
| 7 | One restore from a Neon branch | §8 | Technical lead |
| 8 | Tabletop exercise | §8, §10 | Incident lead |

## 10. Tabletop exercise

Use fake data only. Do not change the live system. Plan one hour.

**Scenario:** On Friday at 17:00, a Student reports that they can open the manuscript of another Student. The incident lead is away.

| Question | Section |
| :---- | :---- |
| Who takes the report, and who acts for the incident lead? | §2, §4 |
| Which evidence do you copy first? | §5 |
| How do you contain the problem? | §5 |
| When does the 72-hour clock start, and when does it end? | §3 |
| Is this case notifiable? Who decides? | §3, §4 |
| What do you tell the affected Student? | §7 |

**Record of each run** (add one row after a real run):

| Date | Roles present | Gaps found | Actions, owner and date |
| :---- | :---- | :---- | :---- |
| Not run yet | | | |
