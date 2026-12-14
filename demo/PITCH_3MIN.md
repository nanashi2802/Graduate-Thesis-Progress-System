# ThesIsko: 3-minute pitch

The order follows the "Suggested Pitching and Demonstration Flow" of the rubric. The recorded video is the demo.

| Part | Rubric segment | Time |
| :-- | :-- | :-- |
| 1 | Product introduction and problem | 0:40 |
| 2 | Architecture and technology stack | 0:35 |
| **Video** | **System demonstration** (`DEMO_SCRIPT.md`) | **10:00, not in the 3 minutes** |
| 3 | Software quality and testing | 1:05 |
| 4 | Innovation and future enhancements | 0:40 |
| | Question and Answer | 4:00 |

Total: about 17 minutes. The limit is 15 to 20 minutes.

**How to use this file:** each slide has three parts. The same text is in the speaker notes of the deck.

| Part | Use |
| :-- | :-- |
| **Say** | The core script. All of it together is 3 minutes. |
| **Optional** | Extra lines. Pick one or two in total, not one for each slide. The number is the extra time. |
| **If asked** | Short answers. Do not say them in the pitch. |

**Best optional lines, if you have 30 seconds more:** the 13 forms (slide 2), the copied address (slide 7) and the missing button (slide 8).

---

## Slide 1. Cover (0:10)

**Say**

> Good day, panelists. We are the team behind ThesIsko, a thesis progress system for graduate students of PUP Computer Engineering.

**Optional**

- The name joins two words: thesis, and Isko, the name that PUP students use for themselves. *(+7 s)*
- Our mascot is Novie. Novie follows the Student along the path, from the Proposal to Clearance. *(+7 s)*

## Slide 2. The problem (0:20)

**Say**

> Today, a thesis moves through paper forms, emails and chats. Students do not know the next step. Comments get lost between versions. The Coordinator checks every rule by hand.

**Optional**

- One thesis passes three defenses, 13 official forms and several signers. One missing paper can stop it. *(+8 s)*
- To set one defense date, a Student must find a day when the Adviser and every Panel Member are free. Today, that is a group chat. *(+12 s)*
- When the status is not clear, the Student asks the Adviser, and the Adviser asks the Coordinator. *(+8 s)*

**If asked**

- **Did you measure this problem?** No. We took it from the official process and forms. A pilot would give us numbers.

## Slide 3. The solution (0:10)

**Say**

> ThesIsko gives Students, Advisers, Panel Members and the Coordinator one place. Everyone sees the same status, the same file and the next action.

**Optional**

- Each account has exactly one role, and each role has its own portal and its own first screen. *(+8 s)*
- The signed paper stays the official record. We track it and check it. We do not replace it. *(+8 s)*
- Only the Coordinator can close a stage, so the school keeps control. *(+6 s)*

**If asked**

- **Is it for Master’s or Doctoral students?** Both. The system knows the committee size for each degree.

## Slide 4. Architecture and technology (0:35)

**Say**

> ThesIsko is a web app, written in TypeScript with Next.js and hosted on Vercel. The data is in a Postgres database on Neon. Only our server can reach it, and the server checks access on every request. Manuscripts go directly from the browser to private storage, through a link that expires in five minutes. Now, let us show you how it works.

**Optional**

- We use one language, TypeScript, for the screens and the server. That is less to learn and less to maintain. *(+9 s)*
- The database has 41 tables. The thesis is at the center, and each milestone has its own versions, documents and defense. *(+10 s)*
- The most important rules are also in the database. Even a mistake in our code cannot change a submitted version. *(+9 s)*
- The direct upload also solves a limit: Vercel accepts 4.5 megabytes for each request, and we accept manuscripts of 50. *(+9 s)*
- Every service has a free plan. That was our constraint. *(+5 s)*

**If asked**

- **Why one provider for the database, files and sign-in?** Fewer accounts and one region. The risk is one outage for all three. Postgres and S3 are open standards, so we can move.

## Slide 5. Demo video (10:00, outside the 3 minutes)

**Say**

> Play the recorded demo.

**Optional**

- Before the video: “Watch three things: the next step on each dashboard, the reason on each blocked button, and who is allowed to act.” *(+11 s)*
- After the video: “Every action that you saw is in the audit log, with the person and the time.” *(+9 s)*
- After the video: “We can open the live site now, if you want to try something.” *(+7 s)*

**If asked**

- **Can we try it live?** Yes. The steps are in demo/LIVE_TEST_SCENARIOS.md.

## Slide 6. Testing (0:25)

**Say**

> How do we know that it works? We test at three levels. Unit tests check each rule, such as the seven-day notice. Integration tests check that the server and the database work together, with the access of each role and each full milestone. End-to-end tests open the app in a real browser, as a user does.

**Optional**

- Example of a boundary test: a file of exactly 50 megabytes is accepted, and one byte more is refused. *(+9 s)*
- The integration tests use a real Postgres engine in memory, with our real database rules. They are not simulated. *(+9 s)*
- These checks run on every pull request. If one fails, GitHub does not let us merge. *(+7 s)*
- In our latest release, 2,142 unit and integration tests passed, and none failed. *(+6 s)*

**If asked**

- **Do all browser tests run each time?** No. 64 pass in the automatic run, and 64 are skipped. Those need a signed-in account, and our public repository holds no password.

## Slide 7. Security and performance (0:20)

**Say**

> For security, only the Coordinator makes accounts, and failed sign-ins are limited. Nobody can edit the audit log in the app. For performance, our public pages start to answer in about 0.2 to 0.3 seconds on the live site.

**Optional**

- If a Student copies the address of another Student’s thesis, the server refuses. We do not only hide the button. *(+9 s)*
- A Panel Member can open a manuscript only after the appointment and the non-disclosure agreement are recorded. *(+8 s)*
- Our emails never contain manuscript text, scores or verdicts. They hold only the event, the next action, the deadline and a link. *(+10 s)*
- We made the Schedule page about five times faster in our development setup, from 1.6 seconds to 0.3, because its database queries now run together. *(+12 s)*

**If asked**

- **How fast are the signed-in pages?** On our development setup, from about 0.3 seconds to 1 second. We have not measured them on the live site.
- **How many users at once?** We have not run a load test yet.

## Slide 8. Defect (0:20)

**Say**

> Testing also found real problems. Our most serious defect had no way to upload the appointment forms, so a Proposal could not finish. We found it by walking through the process, and we fixed it.

**Optional**

- Our automated tests passed at that time, because each rule was correct. The missing part was a button. *(+8 s)*
- Another defect: Google sign-in returned the user to the sign-in page with no message. Now every sign-in error gives a reason. *(+10 s)*
- We record each defect as a GitHub issue, with the cause, the fix and the test. *(+7 s)*

**If asked**

- **Is there a known open defect?** Yes. Two actions at the same moment could leave a committee one seat short. The chance is small with one Coordinator, and we know the fix.

## Slide 9. What is different (0:15)

**Say**

> Other tools store files or list tasks. ThesIsko knows the thesis process. It tells you who acts next, what blocks you, and why.

**Optional**

- Each blocked button gives its reason. The user never has to guess. *(+6 s)*
- Each comment belongs to one version and can point to a page. When a new version comes, the old comments stay on record. *(+11 s)*
- The calendar shows only the days when everyone is free, and it blocks a date that breaks the seven-day rule. *(+9 s)*

**If asked**

- **Why not Google Drive with a spreadsheet?** They cannot stop a wrong step. ThesIsko checks the rule before the action.

## Slide 10. Limits and next steps (0:20)

**Say**

> It has limits. It runs on free plans, so it fits a pilot and not yet the whole university. Next, we will test it with real users, run a load test and add scheduled backups.

**Optional**

- The first limit is storage and data transfer: 5 gigabytes each. By our estimate, that is about 15 complete theses. *(+9 s)*
- For growth, we can add a read replica: a synchronized copy of the database for reports, so they do not slow down the main one. *(+12 s)*
- We use only fictional data now. Real student data needs approval from PUP and a hosting plan with proper data terms. *(+10 s)*
- Other programs could use the same design, with their own forms and rules. *(+6 s)*

**If asked**

- **Do you have a backup today?** We have a snapshot of the demo database and 6 hours of history. An automatic backup is the next step.

## Slide 11. Closing (0:05)

**Say**

> ThesIsko: your thesis, one clear path. Thank you. We welcome your questions.

**Optional**

- Thank you also to [adviser or instructor name], who guided us in this project. *(+6 s)*
- The live site is on the screen: thesisko-pup.me. *(+4 s)*

---

## Before you present

- [ ] **Ask the instructor if the video is accepted.** The rubric says: "Screenshots or prerecorded videos should not replace the live demonstration."
- [ ] Keep the live site open and signed in, in case a panelist asks to see it live.
- [ ] Put the video on the laptop, not only online. Test the sound.
- [ ] Practice with a timer. Speak at about 130 words a minute.
- [ ] If your user test is done, replace "we will test it with real users" with the result.
