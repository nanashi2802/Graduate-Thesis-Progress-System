# Defense Calendars Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** Built 13 Dec 2026. The A4 and P3 parts follow the section "Edit times" of the design.

**Goal:** Show defense availability and the defense date as calendars, and let a Student choose only a day when every required member is free.

**Architecture:** One new option on the `date-picker` pattern marks days and can block the other days. S4, A4 and P3 use it. A pure helper groups slots by PHT day. `proposeDefenseDate` checks the same common free windows that the page shows.

**Tech Stack:** Next.js 16, React 19, Tailwind 4 tokens, Drizzle, Vitest with PGlite.

**Spec:** `docs/superpowers/specs/2026-12-13-defense-calendars-design.md`

## Global Constraints

- No new dependency. No migration. No change to the seeded live or `dev` data.
- Days are PHT days, "yyyy-mm-dd" (NFR-11). Use `phtDay`. Never use `toISOString().slice(0, 10)` on a slot time.
- Colors come from tokens only: a marked day uses `tone-done-bg`, a `tone-done-fg` border and `tone-done-fg` text. The chosen day stays `bg-primary`.
- Color is never the only sign: each marked day has a border, bold text and words in its `aria-label`.
- One maroon action for each page (G1).
- UI text and docs: ASD-STE100 at about 80%. No rule ID in UI text.
- `AGENTS.md` §2: commit only when the owner says so. Each "Commit" step gives the files and the message for that moment. Do not stage `scripts/demo/reset-prod.mjs`, `tests/demo/target.ts` or `tests/unit/demo/target.test.ts`: they are separate work.

## Review Focus

1. A slot at 07:00 PHT is on the day before in UTC. It must mark the PHT day. (Task 1)
2. A member removes a slot after the page loads. The server must refuse the day, and the milestone must not move. (Task 3)
3. The only common days are before the earliest date. The Student sees the "no day" text, not an empty calendar. (Task 4)
4. The first day to choose is in a later month. The calendar must open on that month. (Task 2)
5. A member removes the last slot of a day. The day loses its mark, and the panel says "No times on this day." (Task 5)

---

### Task 0: Document buttons (done 13 Dec 2026, not committed)

**Files:** `src/app/student/documents/view.tsx`, `src/app/student/documents/page.tsx`, `tests/unit/screens/s3-documents.test.ts`

- [x] `RowActions` puts Download and Upload in 2 fixed columns, and the text under both.
- [x] Checked in Chromium at 1280 px and 375 px: the buttons have the same x position in each row, with no sideways scroll.
- [ ] **Commit** when told: `fix: keep the document buttons in line when a lock reason shows (FR-DOC-03, BR-18)`

### Task 1: Group periods by PHT day

**Files:**
- Create: `src/lib/day-groups.ts`
- Test: `tests/unit/lib/day-groups.test.ts`

**Interfaces:**
- Consumes: `phtDay(d: Date): DayKey` from `@/components/patterns/date-picker`. Move `phtDay` and `DayKey` to `src/lib/date.ts` and re-export them from `date-picker`, because the server also needs them.
- Produces: `groupByDay<T extends { startsAt: Date }>(items: readonly T[]): { day: DayKey; items: T[] }[]`, oldest day first, items sorted by start. A period belongs to the PHT day of its start.

- [ ] **Step 1: Write the failing tests**

```ts
const p = (iso: string) => ({ startsAt: new Date(iso) });
it("uses the PHT day of the start, not the UTC day", () => {
  // 18 Jan 23:00 UTC is 19 Jan 07:00 PHT.
  expect(groupByDay([p("2027-01-18T23:00:00Z")]).map((g) => g.day)).toEqual(["2027-01-19"]);
});
it("sorts the days and the periods of a day, and joins 2 periods of one day", () => {
  const out = groupByDay([p("2027-01-22T05:00:00Z"), p("2027-01-19T06:00:00Z"), p("2027-01-19T01:00:00Z")]);
  expect(out.map((g) => [g.day, g.items.length])).toEqual([["2027-01-19", 2], ["2027-01-22", 1]]);
  expect(out[0]!.items[0]!.startsAt.toISOString()).toBe("2027-01-19T01:00:00.000Z");
});
it("gives no day for no period", () => expect(groupByDay([])).toEqual([]));
```

- [ ] **Step 2:** Run `pnpm vitest run tests/unit/lib/day-groups.test.ts`. Expected: FAIL, the module does not exist.
- [ ] **Step 3:** Implement `groupByDay` and move `phtDay` and `DayKey`.
- [ ] **Step 4:** Run the new test and `tests/unit/components/date-picker.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit** when told: `feat: group periods by Philippine day (FR-SCH-08, NFR-11)`

### Task 2: Marked days on `date-picker`

**Files:**
- Modify: `src/components/patterns/date-picker/index.tsx`
- Test: `tests/unit/components/date-picker.test.ts`

**Interfaces:**
- Produces, on `DatePickerProps`:
  - `marked?: { days: readonly DayKey[]; label: string; othersBlocked?: string }`. `label` goes in the legend and in each marked day's `aria-label`. `othersBlocked` is the reason for the unmarked days; without it, each day stays open.
- A day is blocked when it is before `earliest`, or when `othersBlocked` is set and the day is not in `days`. The `earliest` reason wins. Only a day before `earliest` keeps the strike.
- A day before `earliest` never shows the mark.
- With `othersBlocked` and no `value`, the first focus is the first marked day on or after `earliest`.
- A click on a blocked day writes its reason in one `aria-live="polite"` line under the grid. A choice clears the line.
- Screens without `marked` do not change.

- [ ] **Step 1: Write the failing tests** (they use `render` with the new prop, `earliest` 19 Jan 2027)

```ts
const REASON = "Not every member is free on this day.";
const marked = { days: ["2027-01-15", "2027-02-02"], label: "Every member is free", othersBlocked: REASON };
it("blocks an unmarked day with its reason and opens a marked day", () => {
  const html = render(null, { marked });
  expect(day(html, "2027-02-02")).not.toContain("aria-disabled");
  expect(day(html, "2027-02-02")).toContain("Tuesday 2 February 2027, every member is free");
  expect(day(html, "2027-02-03")).toContain('aria-disabled="true"');
  expect(html).toContain(REASON);
});
it("opens on the month of the first day that can be chosen", () => {
  expect(render(null, { marked })).toContain("February 2027"); // 15 Jan is marked, but it is too early
});
it("does not mark a day before the earliest day", () => {
  expect(day(render("2027-01-20", { marked }), "2027-01-15")).not.toContain("tone-done");
});
it("marks days and blocks none without `othersBlocked`", () => {
  const html = render("2027-02-03", { marked: { days: ["2027-02-02"], label: "You are available" }, earliest: undefined });
  expect(html).not.toContain("aria-disabled");
  expect(day(html, "2027-02-02")).toContain("tone-done");
});
```

`day(html, key)` returns the `<button>` tag with that `data-day`. Extend `render` with a second argument that overrides the props.

- [ ] **Step 2:** Run the file. Expected: the 4 new tests FAIL, the old tests PASS.
- [ ] **Step 3:** Implement the prop and the legend ("Every member is free", "Your choice", and "Too early" only with `earliest`).
- [ ] **Step 4:** Run the file. Expected: PASS.
- [ ] **Step 5: Commit** when told: `feat: marked days on the date picker (FR-SCH-07, FR-SCH-08, BR-18)`

### Task 3: The server refuses a day that is not common

**Files:**
- Modify: `src/server/data/defense.ts` (`proposeDefenseDate`)
- Create: `tests/support/free-slots.ts`
- Modify: `tests/unit/data/defense.test.ts`, `tests/support/flow.ts`, `tests/support/story.ts`, `tests/unit/flow/milestone3.test.ts`, `tests/unit/flow/stories.test.ts`

**Interfaces:**
- Produces: `proposeDefenseDate(ctx, milestoneId, proposedDate, now: Date = new Date())`. `now` goes to `commonDefenseWindows(ctx, thesisId, now)`, because the tests and the demo story propose dates in the past.
- Produces: `NOT_COMMON = "Not every member is free on this date. Choose a highlighted day."`, thrown as `InputProblem`.
- Produces, test support: `freeOn(db, userIds: string[], day: string): Promise<void>`. It inserts one `available` in-person defense slot, 09:00 to 12:00 PHT, for each user.
- Order: the check runs inside the transaction, after `transitionMilestone`. The role, status and 7-day refusals keep their present errors, and a refusal rolls everything back.

- [ ] **Step 1: Write the failing tests**

```ts
it("refuses a day when one required member is not free, and changes nothing (FR-DEF-01)", async () => {
  const w = await setup();
  await freeOn(db, [w.adviser.id, w.lead.id], PROPOSED); // the chair is not free
  await expect(proposeDefenseDate(as(w.student), w.milestone.id, PROPOSED, daysAgo(29))).rejects.toThrow(NOT_COMMON);
  expect(await attemptOf(w.milestone.id)).toHaveLength(0);
  expect((await statusOf(w.milestone.id)).status).toBe("COMMITTEE_ENDORSED");
});
it("refuses a day after a member removes the slot", async () => {
  const w = await setup();
  await freeOn(db, [w.adviser.id, w.lead.id, w.chair.id], PROPOSED);
  await db.delete(s.slot).where(eq(s.slot.ownerUserId, w.chair.id));
  await expect(proposeDefenseDate(as(w.student), w.milestone.id, PROPOSED, daysAgo(29))).rejects.toThrow(NOT_COMMON);
});
```

- [ ] **Step 2:** Run `pnpm vitest run tests/unit/data/defense.test.ts`. Expected: the 2 new tests FAIL, because the date is accepted.
- [ ] **Step 3:** Implement the check with `groupByDay` on the windows.
- [ ] **Step 4:** Add `freeOn` and `now` before each successful proposal in the 5 test and support files. At the Final, the required members are the Final Panel without the Adviser. Do not weaken an assertion.
- [ ] **Step 5:** Run `pnpm vitest run tests/unit/data tests/unit/flow tests/unit/demo`. Expected: PASS.
- [ ] **Step 6: Commit** when told: `feat: the server takes only a common free defense date (FR-DEF-01, FR-SCH-08, INV-12)`

### Task 4: The Student's defense date (S4)

**Files:**
- Modify: `src/app/student/schedule/page.tsx`, `view.tsx`, `defense-date-field.tsx`, and the mock props in `src/app/lab/screens/S4/page.tsx`
- Test: `tests/unit/screens/s4-schedule.test.ts`

**Interfaces:**
- Consumes: `groupByDay` (Task 1), `marked` (Task 2).
- Produces: `defense.windows: string[]` becomes `defense.freeDays: { day: DayKey; times: string[] }[]`. `times` are "09:00 to 12:00". The page sends all days, with no limit of 12.
- `DefenseDateField({ earliest, freeDays })` shows the calendar, and the panel with the chosen day, its times and "The Coordinator confirms the start time and the room."
- `S4_TEXT.noFreeDay = "No day is free for every member yet. Ask your Adviser and Panel Members to publish more defense availability."` It replaces `noWindows`.

- [ ] **Step 1: Write the failing tests**

```ts
const open = { ...base.defense, block: null, nextStep: null, earliest: new Date("2027-01-12T00:00:00+08:00") };
it("shows the common free days on the calendar and no list of periods (FR-SCH-08)", () => {
  const out = html({ ...base, defense: { ...open, freeDays: [{ day: "2027-01-19", times: ["09:00 to 12:00"] }] } });
  expect(out).toMatch(/role="grid"/);
  expect(out).toContain("Tuesday 19 January 2027, every member is free");
  expect(out).not.toContain("Periods with every member free");
});
it.each([[[]], [[{ day: "2027-01-08", times: ["13:00 to 16:00"] }]]])("with no day to choose, shows the text and no calendar (BR-18)", (freeDays) => {
  const out = html({ ...base, defense: { ...open, freeDays } });
  expect(out).toContain(S4_TEXT.noFreeDay);
  expect(out).not.toMatch(/role="grid"/);
  expect(out).toMatch(/aria-disabled="true"[^>]*>(?:(?!<\/button>)[\s\S])*Propose date/);
});
```

- [ ] **Step 2:** Run the file. Expected: FAIL.
- [ ] **Step 3:** Implement. With no day to choose, `ActionForm` gets `noFreeDay` as `blockedReason`.
- [ ] **Step 4:** Run the file and `pnpm typecheck`. Expected: PASS.
- [ ] **Step 5: Commit** when told: `feat: choose the defense date on a calendar of common free days (FR-DEF-01, FR-SCH-08, BR-09)`

### Task 5: Defense availability (A4 and P3)

**Files:**
- Create: `src/app/_components/availability/defense-calendar.tsx`
- Modify: `src/app/_components/availability/index.tsx`, `parts.tsx` (`PublishSlot`), and the mock props in `src/app/lab/screens/{A4,P3}/page.tsx`
- Test: `tests/unit/screens/a4-availability.test.ts`, `tests/unit/screens/p3-availability.test.ts`

**Interfaces:**
- Consumes: `groupByDay`, `marked` with no `othersBlocked`, the present `SlotList`, `RemoveSlot` and `publishDefense`.
- Produces: `DefenseCalendar({ slots, onWithdraw, onPublish, addVariant, today }: { slots: A4Slot[]; onWithdraw: (slotId: string) => Result; onPublish: Publish; addVariant: "default" | "outline"; today?: Date })`.
- `PublishSlot` gains `day?: DayKey`, `label?: string` (default "Publish a slot") and `variant?`. With `day`, the form starts at `${day}T09:00` and ends at `${day}T12:00`, and the kind is defense.
- The first chosen day is the day of the next slot, else today.
- P3: no button in the header, and "Add a time" is the one maroon action. A4: the header keeps the maroon "Publish a slot", so "Add a time" is `outline`.

- [ ] **Step 1: Write the failing tests**

```ts
// P3
it("shows the defense slots on a calendar, with the slots of the next day (FR-SCH-07)", () => {
  const out = html({ ...firstDay, slots: [slot], today: at(6) });
  expect(out).toMatch(/role="grid"/);
  expect(out).toContain("Thursday 14 January 2027, you are available");
  expect(out).toContain("Remove");
});
it("a day with no slot says so, and Add a time is the one maroon button (G1)", () => {
  const out = html({ ...firstDay, today: at(6) });
  expect(out).toContain("No times on this day.");
  expect(maroonOf(out)).toEqual([expect.stringContaining("Add a time")]);
});
it("a past day has no Add a time", () => {
  expect(html({ ...firstDay, today: at(6), initialDay: "2027-01-04" })).not.toContain("Add a time");
});
// A4
it("keeps consultation slots as a list, and the calendar marks defense days only", () => {
  const out = html({ ...firstDay, today: at(6), slots: [slot(), slot({ id: "s2", kind: "defense", startsAt: at(19), endsAt: at(19, 12) })] });
  expect(out).toContain('aria-label="Consultation slots"');
  expect(out).toContain("Tuesday 19 January 2027, you are available");
  expect(out).not.toContain("Thursday 14 January 2027, you are available");
});
```

`AvailabilityView` and `DefenseCalendar` take `today` and `initialDay?: DayKey` for tests and `/lab`. `maroonOf` is the present maroon match of the file.

- [ ] **Step 2:** Run both files. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement. Keep the approved first-day sentence of each role above the calendar when the person has no slot. Change the present P3 test that expects "Publish a slot" to expect "Add a time".
- [ ] **Step 4:** Run both files and `pnpm typecheck`. Expected: PASS.
- [ ] **Step 5: Commit** when told: `feat: defense availability on a calendar (FR-SCH-07, FR-ADV-02, FR-PAN-01)`

### Task 6: Documents, full checks and a browser walk

**Files:** `spec/PRD.md` (D-37), `spec/AGENT_DECISIONS.md` (a note on AD-A-021 that points to D-37), `DESIGN.md` §7.4 (`date-picker` row), `spec/SITEMAP.md` (S4, A4 and P3 rows), `demo/DEMO_SCRIPT.md` (2b step 4, 2c steps 3 to 5 and its spoken text)

- [ ] **Step 1:** Write the documents. D-37: "A Student can propose only a day when every required member is free. The server refuses other days. This replaces the second point of AD-A-021. Owner, 13 Dec 2026."
- [ ] **Step 2:** Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build`. Expected: 0 errors, all tests pass.
- [ ] **Step 3:** In `/lab/screens/{S4,A4,P3}`, light and dark, at 1280 px and 375 px: no sideways scroll, and the arrow keys, Enter and a blocked day work.
- [ ] **Step 4:** On the `dev` branch data, as Juan: choose a free day, propose it and see it as Proposed. As Engr. Santos: add a time, see the mark, remove it and see the mark go.
- [ ] **Step 5: Commit** when told: `docs: defense calendars (D-37), the demo script and the design row`

**After the build:** the owner approves the pull request. After the release to `main`, update the recorder's PDF, then Miguel does the practice run.
