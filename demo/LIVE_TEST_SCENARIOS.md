# ThesIsko: live test scenarios

Things a panelist may ask you to try live, which the recorded demo does not show. These are written from the code. **Practice each one once on the live site before the pitch.**

**Effect on the demo data**

| Mark | Meaning |
| :-- | :-- |
| 🟢 Safe | Changes nothing. Show it at any time. |
| 🟡 Undo | Changes something that you can put back by hand |
| 🔴 Reset | Permanent. Run `pnpm db:reset-demo --yes` after the pitch. |

## Set up

- Open the windows for Juan, Gabriel and Dr. Cruz, all signed in. Keep one private window signed out.
- Have ready on the Desktop: `TDW_07.jpg`, a text file `wrong-file.txt`, and a PDF larger than 50 MB.
- **Make a new account only after your last reset** (B6). `pnpm db:reset-demo` stops when it finds an account that is not from the demo cast.

## If you can show only five

1. Open another Student's page (A1)
2. Wrong file and oversized file (B1, B2)
3. A blocked action that gives its reason (C1)
4. The file fingerprint check (D1)
5. Phone size (E1)

---

## A. Security

### A1. "Can one Student open another Student's thesis?" 🟢
1. Gabriel's window: open **Manuscript**. Copy the address.
2. Juan's window: paste the address.
3. **Expect:** Access Denied. Nothing of Gabriel's thesis shows.

> The address is correct, but the server checks who is asking.

### A2. "What if I am not signed in?" 🟢
1. Private window: open `https://thesisko-pup.me/student/documents`.
2. **Expect:** the sign-in page. After Juan signs in, he lands on Documents, the page he asked for.

### A3. "Can I guess a password many times?" 🟡
1. Private window: use `clara.mendoza@demo.thesisko.test`. **Do not use an account that you need.**
2. Type a wrong password six times.
3. **Expect:** the first five say "The email address or the password is not correct." The sixth says "Too many sign-in attempts. Wait 15 minutes…"

The lock ends by itself after 15 minutes.

### A4. "Try SQL injection." 🟢
1. Private window: type a demo email, and the password `' OR '1'='1`.
2. **Expect:** the usual wrong-password message.

> The text goes to the sign-in service as a value, never as a command.

### A5. "Try script injection." 🔴
1. Gabriel's window, **Manuscript**: reply to a thread with `<script>alert(1)</script>`.
2. **Expect:** the reply shows as plain text. No box opens.

The reply stays on record.

### A6. "Can a stranger run your scheduled job?" 🟢
1. Private window: open `https://www.thesisko-pup.me/api/cron/daily`.
2. **Expect:** `{"error":"Unauthorized"}`.

### A7. "Remove a person's access now." 🟡
1. Dr. Cruz: **Users**. Open Dr. Mendoza, then **Deactivate account**.
2. Private window: sign in as Dr. Mendoza.
3. **Expect:** no access, and the page gives the reason.
4. Dr. Cruz: **Reactivate account**.

Do not do this right after A3, because that account is still locked.

## B. Invalid and boundary input

### B1. "Upload a wrong file type." 🟢
1. Juan, **Documents**: on TDW 07, click **Upload scan**. Set the file window to **All files**. Choose `wrong-file.txt`.
2. **Expect:** "A scan must be a PDF, a JPEG or a PNG."

If TDW 07 is already submitted, use another form that has **Upload scan**.

### B2. "Upload a file that is too large." 🟢
1. The same steps, with the PDF over 50 MB.
2. **Expect:** "The file is larger than 50 MB." The file is never sent.

### B3. "Create an account with a false email." 🟢
1. Dr. Cruz: **Users**, **Add faculty**. Type a name and `test@no-such-domain.invalid`. Click **Add user**.
2. **Expect:** the system refuses the address, and no account is made.

To show a real account, use B6.

### B4. "Leave a required field empty." 🟢
1. Dr. Cruz: **Documents**. Open a scan and click **Return**. Type only spaces.
2. **Expect:** **Send return** stays blocked, with "Write a reason first".

### B5. "Open a page that does not exist." 🟢
1. Open `https://www.thesisko-pup.me/abc`.
2. **Expect:** "We can't find this page", with a link back to the dashboard.

### B6. "Register a new user." 🔴
1. Do this after your last reset. Use a spare Gmail address that you own, and keep its inbox open.
2. Dr. Cruz: **Users**, **Add faculty**. Type a name and the Gmail address. Choose **Adviser**. Click **Add user**.
3. **Expect:** "Account made. The user gets the sign-in email."
4. Open the email, set a password, and sign in. **Expect:** an empty Adviser dashboard.
5. Dr. Cruz: **Deactivate account**. The account cannot sign in any more.

The app has no quick delete: it needs a block and a 30-day wait. The demo reset stays blocked until you remove the account from the database.

## C. Process rules

### C1. "What if a Student skips a step?" 🟢
1. Juan: click the locked **Clearance** item in the sidebar.
2. **Expect:** it does not open, and it gives the reason.

### C2. "Can he change the manuscript after the endorsement?" 🟢
1. Juan: **Manuscript**.
2. **Expect:** the manuscript is locked. There is no way to upload a new version, and the page says why.

### C3. "Can the Coordinator change a verified document?" 🔴
1. Dr. Cruz: open the same scan in two tabs.
2. Tab 1: click **Verify** and confirm.
3. Tab 2, without a refresh: click **Return**, type a reason, then **Send return**.
4. **Expect:** the server refuses. The document stays verified.

> This also shows what happens when two people act on the same record.

### C4. "Return a defense date." 🔴
1. Juan must have proposed a date first. Dr. Cruz: **Schedule**. Return the date with a reason.
2. **Expect:** Juan goes back to Draft and sees the reason.

**Do this last.** Juan's story cannot continue without a reset.

### C5. "Show the scoring on Defense Day." ⚠️ Not possible live
The page opens only at the start of a scheduled defense, and the demo data has no defense today. Show Liza's **Defense results** and say:

> The evaluation opens at the scheduled start. This is the result of a completed one.

## D. Data integrity

### D1. "How do you know the file was not changed?" 🟢
1. Dr. Cruz: **Documents**. Open Juan's TDW 07 (he must have uploaded it). Find the SHA-256 value in the details.
2. On your computer, in PowerShell: `Get-FileHash .\TDW_07.jpg`
3. **Expect:** the two values are the same. Capital letters do not matter.

> If one byte changes, the fingerprint changes.

### D2. "Can you delete an audit record?" 🟢
1. Dr. Cruz: **Audit**.
2. **Expect:** no edit or delete button for any row.

> The database also refuses it. We have a test for that.

## E. Usability and compatibility

### E1. "Does it work on a phone?" 🟢
Open the live site on a real phone and sign in as Juan. You can also press `F12`, then `Ctrl+Shift+M`.

### E2. "Does it work in another browser?" 🟢
Open the sign-in page in Edge or Firefox. **Try it before the pitch.**

### E3. "Can I use it without a mouse?" 🟢
Press `Tab` from the top of a portal page. **Expect:** the first stop is a skip link, then each control shows a clear outline.

### E4. "Is there a dark mode?" 🟢
Turn on the **Dark theme** switch.

---

## Avoid these live

| Request | Why | Say |
| :-- | :-- | :-- |
| Turn off the internet during an upload | The button can stay on "Uploading…" with no error. After a refresh, no file is recorded. | "Nothing is saved until the server confirms the file. The message for this case needs work." |
| Many users at the same time | No load test was done | "We have not measured that yet." |
| Delete a person's data | It is final, and it needs a 30-day wait after a block | "We can show you the privacy page, but we do not run a deletion." |

## If a test gives a different result

1. Say what you expected and what you see. Do not guess the cause.
2. Say: "We will record this as an issue."
3. Continue. The rubric gives credit for how you handle defects.
