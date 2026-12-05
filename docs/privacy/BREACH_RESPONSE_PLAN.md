# Personal data breach response plan: ThesIsko

**Status:** Draft, 5 December 2026. Not approved. Not legal advice. Fill each `[CONFIRM]` before real use.
**Basis:** Republic Act 10173 §20(f) and NPC Circular 16-03. The circular details here come from secondary summaries: check the circular text.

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
| Head of agency or delegate | Accountable for compliance (§22) |
| Backup for each role | Acts when the first person is away |

## 3. Clock

**72 hours** from the time that anyone on the team knows of, or reasonably believes in, a breach that needs notification. Do not wait to be certain of its size.

Notify the Commission and the affected people when **all** of these are likely: the data is sensitive or can enable identity fraud, an unauthorized person likely got it, and it can cause a real risk of serious harm. `[CONFIRM]` against Circular 16-03. Education data is sensitive, so treat a doubtful case as notifiable and ask the Data Protection Officer at once. A full report follows within 5 days, unless the Commission allows more. Concealing a breach can be a crime (§30, `[CONFIRM]` the wording).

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
- What happened, and how it was found
- Data types, number of people, whether the data was encrypted
- Containment actions with times
- Notification decision, reason, who decided, when
- Cause, fix, follow-up actions and dates

`[CONFIRM]` whether PUP's annual security incident report includes this system.

## 7. Notices

**To the Commission (through the Data Protection Officer):** nature of the breach, when and how it was found, data involved, approximate number of people, likely harm, measures taken, contact person.

**To affected people** (plain words, direct to each one):

> Subject: Important notice about your data in ThesIsko
>
> On [date] we found that [what happened]. The data involved: [list].
> What we did: [actions].
> What you can do: [steps, for example change your password].
> Contact: [Data Protection Officer contact].

Do not put another person's data, or details that help an attacker, in a notice.

## 8. Readiness `[CONFIRM]`

- [ ] Names, contacts and backups are filled in and stored outside the repository.
- [ ] The team has the access to Vercel, Neon, Resend and Google to do section 5.
- [ ] Each processor has our security contact.
- [ ] The Neon DPA is signed, and the Vercel terms problem is resolved (`DATA_PRIVACY.md` §6).
- [ ] A restore from a Neon branch was tried once.
- [ ] The team ran one tabletop exercise. Repeat it each year.
