# ThesIsko 10-minute showcase script

Version 3, 13 Dec 2026. Recorded on the live site: `https://thesisko-pup.me`.

The video follows three Students: Juan Dela Cruz (Milestone 1), Gabriel P. Evangelista (Milestone 2) and Engr. Liza Navarro (Milestone 3, clearance). All people and files are fictional. Each file has the mark "DEMO — NOT A VALID FORM".

## Before recording

### Accounts to sign in

All accounts have one password: `DEMO_SEED_PASSWORD` in `.env.prod-seed`, on the owner's computer. Never write it in this file.

| Window | Account | Role | Email | Used in |
| :-- | :-- | :-- | :-- | :-- |
| 1 | Juan Dela Cruz | Student | `juan.delacruz@demo.thesisko.test` | 2, 5 |
| 2 | Dr. Arturo S. Cruz | Coordinator | `arturo.cruz@demo.thesisko.test` | 2, 4, 5 |
| 3 | Gabriel P. Evangelista | Student | `gabriel.evangelista@demo.thesisko.test` | 3 |
| 4 | Dr. Elena C. Reyes, PECE | Adviser of all three | `elena.reyes@demo.thesisko.test` | 2, 3, 4 |
| 5 | Engr. Liza Navarro, PECE | Student | the inbox address (see Email setup) | 4, 5 |
| 5, tab 2 | The inbox of that address | Email | the same address | 4 |
| 6 | Engr. Marco V. Santos, PECE, Ph.D. | Lead Panel Member of Juan and Gabriel, Panel Chair of Liza | `marco.santos@demo.thesisko.test` | 2, 3, 4 |

Four more Panel Members exist: Dr. Mendoza, Dr. Valdez, Engr. Katigbak and Dr. Panganiban. They fill the committees. Nobody signs in as them.

### Setup checklist

- [ ] `dev` is merged into `main`, and the live site uses the `prod` database. The live site must show the calendars of steps 2b and 2c.
- [ ] Reset `prod` to the snapshot: `pnpm db:reset-demo --yes`. Do this before each take, because the live steps are permanent. **Warning:** it removes all changes on `prod` since the snapshot.
- [ ] After each reset, sign in again in each window. The reset ends all sessions. Wait about 5 seconds between sign-ins.
- [ ] Open six Chrome profiles, one for each account. Put them in the order of the table.
- [ ] Put these five files on the Desktop. They are in `demo/files/<student>/live/`.

| Step | File |
| :-- | :-- |
| 2d | `juan-dela-cruz/live/proposal/TDW_07.jpg` and `OR.jpg` |
| 2e | `juan-dela-cruz/live/proposal/TDW_03.jpg` |
| 3e | `gabriel-evangelista/live/pre_final/manuscript-v2.pdf` |
| 4d | `liza-navarro/live/final/JOURNAL_PUB.jpg` |

- [ ] Open each page of the script one time, so the pages load fast in the take. Do not click an action.
- [ ] Set the zoom to 110%. Close other tabs. Hide the bookmarks bar. Turn on Do Not Disturb.
- [ ] Record at 1920 × 1080. Do one 10-second sound test.

### Email setup

- [ ] Add `DEMO_INBOX_EMAIL="your address"` to `.env.prod-seed`. Then run the reset. Liza signs in with that address and the demo password.
- [ ] In Window 5, open the inbox in a second tab. Search for "Thesis progress".
- [ ] In a practice take, check that the email arrives in less than one minute and is not in Spam.

The other demo accounts get no email. They have no mailbox.

## Run sheet

| Time | Segment | Windows | What the panel sees |
| :-- | :-- | :-- | :-- |
| 0:00–0:40 | 1. Opening | signed out | Landing page, four roles, no public sign-up |
| 0:40–4:00 | 2. Juan, Milestone 1 | 1, 6, 1, 4, 2 | Availability, defense date, scans, TDW 03, Verify |
| 4:00–6:40 | 3. Gabriel, Milestone 2 | 3, 4, 6, 3 | History, threads, blocked Gate 1a, return, v2 |
| 6:40–9:20 | 4. Liza, clearance | 5, 4, 6, 5, 2, 5 | Results, checklist, journal, Cleared, email |
| 9:20–10:00 | 5. Closing | 5, 2, 1 | Access Denied, audit log, closing line |

**Go to** is the window and the page. **Do** is the clicks. **Say** is the narration, about 130 words a minute. If a segment runs long, skip the lines marked *(optional)*.

## Segment 1 · Opening (0:00–0:40)

**Go to:** a signed-out window at `https://thesisko-pup.me`.

**Do:**

1. Wait for the logo animation to end. Hold 3 seconds on "Your thesis. One clear path."
2. Click the four role tabs.
3. Click **Sign in**. Point at "Accounts are made by the CpE Thesis Coordinator." Do not sign in.

**Say:**

> Good day, panelists. This is ThesIsko, a thesis progress system for graduate students. Today, a thesis moves on paper, emails and chats, so nobody sees the whole picture. ThesIsko puts the path in one place: three milestones and the exit clearance.
>
> It has four roles, and each account has exactly one. There is no public sign-up: the Coordinator makes the accounts.
>
> We follow three Students: Juan in the Proposal, Gabriel in the Pre-Final, and Liza in clearance.

**Features:** F1 Landing page and roles · F2 No public sign-up — **2 of 30**

## Segment 2 · Juan Dela Cruz, Milestone 1 (0:40–4:00)

**Start:** "EchoWood", Master's. Dr. Reyes, Engr. Santos and Dr. Mendoza endorsed v2, so the manuscript is locked.

### 2a. Juan's dashboard (0:40–0:55)

**Go to:** Window 1, **Dashboard**.

**Do:** Point at "Step 1 of 4 · Proposal", then at the next step.

**Say:**

> This is Juan's dashboard. He is in Milestone 1, the Proposal. The system names one next step: choose a defense date. Let's see why he can.

**Features:** F3 Dashboard and next step — **3 of 30**

### 2b. The Panel Member's side (0:55–1:40)

**Go to:** Window 6 (Engr. Santos), **Assignments**.

**Do:**

1. Point at Juan's row: Lead Panel Member, "Endorsed, manuscript locked".
2. On that row, click **Open the manuscript**. Point at v2 and at the lock message.
3. In the threads, click **Resolved**.
4. Sidebar, **Availability**. Click **Next month** if no day is highlighted. Click a highlighted day to show its times.
5. *(optional)* Click **Edit times**. Point at the times, then click **Cancel**. Do not save.

**Say:**

> Engineer Santos is Juan's Lead Panel Member. He could open the manuscript only after the Coordinator recorded his appointment and his non-disclosure agreement. His thread is resolved, and he endorsed v2 with the Adviser and Dr. Mendoza. That locked the manuscript.
>
> Each member also marks the days they are free for a defense on this calendar. These days feed Juan's schedule.

**Features:** F4 Panel access after appointment and NDA · F5 Versions locked at Gate 1b · F6 Critique threads · F7 Defense availability — **7 of 30**

### 2c. Juan proposes the date (1:40–2:20)

**Go to:** Window 1 (Juan), sidebar, **Submission**.

**Do:**

1. Point at the gate record: who returned, and who endorsed.
2. Sidebar, **Schedule**. Click the tab **Defense date**.
3. Point at a highlighted day, then at a crossed-out day. Click **Next month** if no day is highlighted.
4. Click a day that is not highlighted. Point at the reason under the calendar.
5. Click a highlighted day. Point at its times. Click **Propose date**.

**Say:**

> His submission record shows each endorsement. His calendar highlights the days when the Adviser and every Panel Member are free. The first days are blocked, because a defense must be at least seven days after the endorsement. He can choose only a highlighted day. No group chat, and no chasing three people.

**Features:** F8 Submission and gate record · F9 Common free times and the 7-day rule — **9 of 30**

### 2d. The form and the scans (2:20–2:50)

**Go to:** sidebar, **Documents**.

**Do:**

1. On TDW 07, click **Download form**. Show the file for a moment.
2. On TDW 07, click **Upload scan**. Choose `TDW_07.jpg`.
3. On Official Receipt, click **Upload scan**. Choose `OR.jpg`.
4. Point at the new state: **Locked as submitted**.

**Say:**

> The official endorsement form is one click away. Juan fills it in, collects the signatures on paper, then uploads the signed scan and his official receipt. Each scan is locked as submitted.

**Features:** F10 Official form download · F11 Scan upload with a state for each form — **11 of 30**

### 2e. The Adviser's side (2:50–3:25)

**Go to:** Window 4 (Dr. Reyes), **Advisees**.

**Do:**

1. Point at the three advisees, then at the action queue.
2. Sidebar, **Consultations**. Click **Juan Dela Cruz**. Point at the confirmed entries.
3. Click **Upload the signed TDW 03**. Choose `TDW_03.jpg`.

**Say:**

> Dr. Reyes advises all three Students, each at a different milestone. Her queue shows what waits on her. Each consultation with Juan is logged here, and the log is the TDW 03 form. She signs the paper and uploads the scan.

**Features:** F12 Adviser roster and queue · F13 Consultation log and TDW 03 — **13 of 30**

### 2f. The Coordinator verifies (3:25–4:00)

**Go to:** Window 2 (Dr. Cruz).

**Do:**

1. Click the bell. Point at "A Student proposed a defense date". Press Escape.
2. Sidebar, **Documents**, tab **Scans to check**. Click Juan's TDW 07.
3. Click **Verify**, then confirm.
4. *(optional)* Sidebar, **Schedule**. Do not click a return button: it sends Juan back to Draft, and the take needs a reset. Point at Juan's date and the date checklist.

**Say:**

> The Coordinator gets a notification. All scans arrive in one inbox. Dr. Cruz verifies each one, or returns it with a written reason. When the checklist is complete, he confirms the date and the room for everyone at once.

**Features:** F14 Scan inbox · F15 In-app notifications — **15 of 30**

## Segment 3 · Gabriel P. Evangelista, Milestone 2 (4:00–6:40)

**Start:** "Low-Power Air Quality Mesh for Public Schools", Master's. The Proposal is certified. The Pre-Final v1 is Ready, with 3 open threads from Dr. Reyes.

### 3a. Dashboard and history (4:00–4:25)

**Go to:** Window 3 (Gabriel), **Dashboard**.

**Do:**

1. Point at "Step 2 of 4 · Pre-Final" and at the completed Proposal.
2. Sidebar, **Documents**, tab **History**. Scroll slowly.

**Say:**

> Gabriel is one milestone ahead. His Proposal is certified, and the Pre-Final is open. Every form from Milestone 1 stays in his history, with each upload and each check.

**Features:** F16 Document history · again F3 — **16 of 30**

### 3b. Threads on the Pre-Final (4:25–4:55)

**Go to:** sidebar, **Manuscript**.

**Do:**

1. Point at the **Ready** mark on v1, then at the 3 open threads.
2. On the thread "You report a mean error of 4.1, but not the spread", click **Reply**.
3. Type "I added the standard deviation and a plot." Click **Send reply**.

**Say:**

> His Adviser left three comments on version 1. Gabriel answers each one in its own thread, tied to the exact version and page. He marked this version Ready, so it waits in his Adviser's queue.

**Features:** F17 Ready and the review queue · again F6 — **17 of 30**

### 3c. The Adviser: a blocked gate and a return (4:55–5:45)

**Go to:** Window 4 (Dr. Reyes), **Advisees**.

**Do:**

1. In the action queue, on Gabriel's row, click **Open the review**.
2. Point at the gate checks, then at the reason below **Endorse (Gate 1a)**.
3. Click **Return to the Student**. Point at "Write a reason first" below **Send return**.
4. Type "Answer the three threads, then mark v2 Ready." Click **Send return**.

**Say:**

> Gabriel's version waits in her queue. Gate 1a is the Adviser's endorsement. It is blocked, and the system says why: she has open threads. In Milestone 2, the IPMO check must also pass. Every blocked button explains itself.
>
> So she returns the version. The system does not send a return without a written reason, so the Student knows exactly what to fix.

**Features:** F18 Blocked actions explain why · F19 Return with a written reason · again F12 — **19 of 30**

### 3d. The Panel Member's side (5:45–6:10)

**Go to:** Window 6 (Engr. Santos), **Assignments**.

**Do:** Point at "Action queue · 0", then at Gabriel's row.

**Say:**

> Engineer Santos is also on Gabriel's committee. He can see the thesis, but nothing is due from him yet. The committee's turn starts only after the Adviser endorses at Gate 1a. So the panel is not asked to endorse a draft that the Adviser has not approved.

**Features:** F20 The committee waits for Gate 1a · again F4 — **20 of 30**

### 3e. Gabriel uploads v2 (6:10–6:40)

**Go to:** Window 3 (Gabriel), **Dashboard**. Refresh the page.

**Do:**

1. Point at "Your manuscript was returned" and at the reason.
2. Sidebar, **Manuscript**. Scroll to **Upload a new version**. Type the change note "v2: spread of the error and past tense".
3. Click **Choose a PDF**. Choose `manuscript-v2.pdf`. The upload starts at once.
4. Scroll up. Point at v2, then at the **Outdated** marks on the threads.

**Say:**

> Gabriel sees the reason on his dashboard and uploads version 2 with a change note. The old threads are marked outdated, but they stay on record, so everyone can see how the manuscript changed.

**Features:** F21 New version, old threads kept — **21 of 30**

## Segment 4 · Engr. Liza Navarro, clearance (6:40–9:20)

**Start:** "Urban Estero Telemetry", Doctoral. All three milestones are complete. 5 of 7 clearance items are done.

### 4a. The whole journey (6:40–7:05)

**Go to:** Window 5 (Liza), **Dashboard**.

**Do:**

1. Point at the three completed milestones.
2. Sidebar, **Defense results**. Point at the verdict and the member results.

**Say:**

> Liza is at the end of the road. She is a doctoral Student, so her Final Panel has five members, and the system knows that size. She sees results only after the Coordinator verifies every evaluation sheet.

**Features:** F22 Results after verified sheets · F23 Committee size by degree · again F3 — **23 of 30**

### 4b. The Adviser and the Panel Chair (7:05–7:45)

**Go to:** Window 4 (Dr. Reyes), **Advisees**. Then Window 6 (Engr. Santos), **Assignments**.

**Do:**

1. Point at Liza's row in the advisees: Clearance is the current step.
2. In Window 6, point at the row of Liza that says **Final · Panel Chair** and "Final approved".
3. On that row, click **Open the manuscript**. In the threads, click **Resolved**.

**Say:**

> The same Adviser sees Juan, Gabriel and Liza on one page. One roster covers every stage.
>
> Engineer Santos was the chair of Liza's Final Panel. After the defense, every panel member approved the final manuscript at Gate 2. The system allowed that only after the IPMO and RPO checks were complete and every thread was resolved.

**Features:** F24 Gate 2 final approval · again F4, F12 — **24 of 30**

### 4c. The exit checklist (7:45–8:05)

**Go to:** Window 5 (Liza), sidebar, **Clearance**.

**Do:** Point at "5 of 7 items done", then at the final copy and the journal publication.

**Say:**

> Before graduation, the thesis must clear seven items. Liza has five. The final copy waits for the Coordinator, and one item is missing: the journal publication.

**Features:** F25 Exit clearance checklist — **25 of 30**

### 4d. Liza uploads the journal publication (8:05–8:25)

**Do:**

1. On the journal publication, click **Upload evidence**. It opens Documents.
2. On that row, click **Upload scan**. Choose `JOURNAL_PUB.jpg`.

**Say:**

> She uploads the proof of publication, and it goes straight to the Coordinator's queue.

**Features:** F26 Clearance evidence upload · again F11 — **26 of 30**

### 4e. The Coordinator clears the thesis (8:25–9:00)

**Go to:** Window 2 (Dr. Cruz), sidebar, **Clearance**.

**Do:**

1. On Liza's row, click **Check item**.
2. Open the final copy. Tick "The final copy matches the approved manuscript". Click **Verify** and confirm.
3. Open the journal publication. Click **Verify** and confirm.
4. Click **Record cleared** and confirm. Point at **Cleared**.

**Say:**

> Dr. Cruz checks the final copy against the approved manuscript, then the journal publication. With all seven items done, he records the thesis as cleared. Only the Coordinator can close a stage. Each check also sends Liza an email. Let's look at her inbox.

**Features:** F27 Only the Coordinator verifies and closes — **27 of 30**

### 4f. Liza gets the email (9:00–9:20)

**Go to:** Window 5, tab 2, the inbox.

**Do:**

1. Refresh. Open the newest email: **Thesis progress: A clearance item changed**. Two arrive, one for each item.
2. Point at the event, the next action and the button **Open ThesIsko**. Do not click the button.
3. Go to tab 1. Refresh **Clearance**. Point at **Cleared** and "7 of 7 items done".

**Say:**

> The email has the event, the next action and a button that opens ThesIsko. It has no manuscript text, no comments and no grades. Those stay behind sign-in. And here is the result: Liza's thesis is cleared.

**Features:** F28 Email notification — **28 of 30**

## Segment 5 · Closing (9:20–10:00)

### 5a. Role separation (9:20–9:30)

**Go to:** Window 5 (Liza). Open `https://thesisko-pup.me/coordinator/dashboard`.

**Do:** Point at "You can't open this page". Click **Go to my dashboard**.

**Say:**

> Each role sees only its own pages. The server stops a Student who opens a Coordinator page.

**Features:** F29 Role-based access — **29 of 30**

### 5b. The audit log (9:30–9:45)

**Go to:** Window 2 (Dr. Cruz), sidebar, **Audit**.

**Do:** Point at the newest rows. Click **Export CSV**.

**Say:**

> Every action we did today is in the audit log: who did it and when, in Philippine time. Nobody can change it, and the Coordinator can export it.

**Features:** F30 Audit log and CSV export — **30 of 30**

### 5c. Closing line (9:45–10:00)

**Do:** Go to Window 1, Juan's dashboard. Hold the screen.

**Say:**

> Three Students, three milestones, one system. ThesIsko shows each person where they are, what blocks them, and what to do next. Thank you, panelists. We welcome your questions.

## If something goes wrong during the take

| Problem | What to do |
| :-- | :-- |
| A page loads slowly | Keep talking. If it takes more than 5 seconds, cut it in editing. |
| A Student is not at the expected stage | Stop the take. Reset `prod` and sign in again. |
| A sign-in is refused after many fast tries | Wait one minute. The sign-in service limits fast tries. |
| A button is blocked | Read its reason on camera. It still shows a feature. |
| You clicked a wrong step | You cannot undo it. Finish the segment, reset, and record again. |
| The take runs long | Skip the *(optional)* lines. Then shorten 3a, 3d and 4a. |
| The email does not arrive in 4f | Open the bell in tab 1. Say that the same event went to her inbox. Check Spam later. |

You can record each segment as its own clip. Reset one time before Segment 2, then do the segments in order. Segment 5 shows the audit rows of the earlier segments.

## Practice and bug fixes

1. Test a fix first on `localhost` with the `dev` branch. It costs no reset.
2. Practice the full script on the live site when the fix is merged.
3. Before the real recording, reset `prod`. The reset also applies new migrations and moves Juan's endorsement to 3 days ago.

**Warning:** stop using the reset when real people have accounts on `prod`. The command refuses to run if it finds an account that is not from the demo cast.

The snapshot is the Neon branch `demo-snapshot`. Do not delete it, and do not connect an app to it. The defense dates in it run for 14 weeks from 12 Dec 2026. To make the demo files again: `python scripts/demo/make_demo_files.py`.
