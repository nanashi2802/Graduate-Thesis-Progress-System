# ThesIsko live demo: main flow

For the 6-minute **Live System Demonstration** of the SPQ pitch. The recorded showcase stays in `DEMO_SCRIPT.md`.

**The story:** Juan asks for a defense date and submits his signed form. The Coordinator returns it, Juan corrects it, and the Coordinator verifies it. Then the audit log shows every step.

## Two actors

| Window | Actor | Role | Email |
| :-- | :-- | :-- | :-- |
| 1 | Juan Dela Cruz | Student, Milestone 1 | `juan.delacruz@demo.thesisko.test` |
| 2 | Dr. Arturo S. Cruz | Coordinator | `arturo.cruz@demo.thesisko.test` |

Best with two presenters: one drives both windows, and one speaks.

## Before you start

- [ ] Reset the live site: `pnpm db:reset-demo --yes`. **Warning:** it removes all changes on `prod` since the snapshot. Do it after each practice, because the steps are permanent.
- [ ] Open two Chrome profiles. Window 1 is **signed out** at `https://thesisko-pup.me/login`. Window 2 is **signed in** as Dr. Cruz.
- [ ] Put two files on the Desktop: `TDW_07.jpg` (from `demo/files/juan-dela-cruz/live/proposal/`) and any text file, named `wrong-file.txt`.
- [ ] Open the Student and Coordinator pages one time, so they load fast. Do not click an action. Sign Juan out again.
- [ ] Set the zoom to 110%. Test the projector and the internet. Keep a phone hotspot ready.

## The flow (6:00)

### 1. Sign in (0:00–0:45) · Window 1, Juan

1. Type Juan's email and a wrong password. Click **Sign in**. Point at the error.
2. Type the correct password. Click **Sign in**.

> There is no public sign-up. The Coordinator makes each account, and each account has one role. A wrong password is refused, and after five tries in 15 minutes the account must wait.

### 2. One next step (0:45–1:10) · Window 1

1. On **Dashboard**, point at "Step 1 of 4 · Proposal", then at the next step.

> This is Juan. His Adviser and panel endorsed his proposal. The system tells him one thing to do next: choose a defense date.

### 3. Propose a defense date (1:10–2:05) · Window 1

1. Sidebar, **Schedule**, tab **Defense date**.
2. Click a day that is **not** highlighted. Point at the reason under the calendar.
3. Click a highlighted day (**Next month** if there is none). Click **Propose date**.

> The calendar highlights only the days when his Adviser and every Panel Member are free. The first days are blocked, because a defense must be at least seven days after the endorsement. The server checks this rule again when he clicks.

### 4. Submit the signed form (2:05–3:00) · Window 1

1. Sidebar, **Documents**. On TDW 07, click **Upload scan**.
2. In the file window, change the file type to **All files**. Choose `wrong-file.txt`. Point at "A scan must be a PDF, a JPEG or a PNG."
3. Click **Upload scan** again. Choose `TDW_07.jpg`. Point at **Locked as submitted**.

> Juan signs on paper, then uploads the scan. A wrong file type is refused, with the reason. The correct scan is accepted and locked, so he cannot replace it without the Coordinator.

### 5. The Coordinator returns it (3:00–3:50) · Window 2, Dr. Cruz

1. Refresh. Click the bell. Point at "A Student proposed a defense date". Press Escape.
2. Sidebar, **Documents**, tab **Scans to check**. Click **Juan's TDW 07**.
3. Click **Return**. Point at "Write a reason first".
4. Type "The scan is not clear. Upload it again." Click **Send return**.

> The Coordinator is notified of the date, and all scans arrive in one inbox. He can verify a scan or return it. He cannot return it without a written reason.

### 6. Juan corrects it, the Coordinator verifies it (3:50–4:50) · Window 1, then Window 2

1. Window 1: refresh **Documents**. Point at the reason on TDW 07.
2. Click **Upload scan**. Choose `TDW_07.jpg`.
3. Window 2: refresh. Click Juan's TDW 07. Click **Verify**, then confirm. Point at **Verified**.

> Juan sees the exact reason and uploads again. The Coordinator compares the scan with the signed paper and verifies it. That is one complete transaction between two roles.

### 7. Access control (4:50–5:15) · Window 1

1. In the address bar, open `https://thesisko-pup.me/coordinator/dashboard`.
2. Point at "You can't open this page". Click **Go to my dashboard**.

> Juan knows the address of the Coordinator's page, but the server refuses him. We do not only hide the button.

### 8. The record and the report (5:15–6:00) · Window 2

1. Sidebar, **Audit**. Point at the newest rows: the date, the uploads, the return, the verification.
2. Click **Export CSV**. Open the file.

> Everything we did in the last five minutes is here: who, what and when. Nobody can edit these records, and the Coordinator can export them as a report. That is ThesIsko: everyone sees the same status, the same file and the next step.

## If time is short

Skip these in order: the wrong password (step 1), the text file (step 4), opening the CSV (step 8). Never skip steps 5 and 6. They are the main transaction.

## If something goes wrong

| Problem | Do this |
| :-- | :-- |
| A page loads slowly | Keep talking. The database sleeps when nobody uses it, so the first page can be slow. |
| The other window shows old data | Refresh it. |
| Sign-in says too many attempts | Use Juan's window only for what is open. Continue in Window 2. Do not try again. |
| A button is blocked | Read its reason aloud. It is a feature. |
| The internet fails | Use the hotspot. |

## What this shows for the rubric

| Rubric item | Step |
| :-- | :-- |
| Authentication | 1 |
| Core features | 2, 3, 4 |
| Transaction workflow | 4, 5, 6 |
| Data processing | 3 (common free days) |
| Input validation | 1, 3, 4, 5 |
| Access restriction | 7 |
| Reports and outputs | 8 |

**If a panelist asks for the Adviser or the panel:** say that they endorsed this proposal before the demo. Show the gate record on Juan's **Submission** page.
