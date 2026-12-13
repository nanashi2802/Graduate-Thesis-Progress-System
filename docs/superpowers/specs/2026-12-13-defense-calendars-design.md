# Defense calendars: design

**Status:** Approved by the owner, 13 Dec 2026. Section "Edit times" added and approved the same day.
**Mockup:** https://claude.ai/artifact/2LZ7mFhwmuALTYfMw2g4W5 (private to the owner)
**Touches:** FR-SCH-07, FR-SCH-08, FR-DEF-01, BR-09, BR-18, INV-12. Screens S4, A4 and P3.

## Intent

The owner asked for a real UI enhancement: a person sees the free days on a calendar and does not read a list of periods.

## Behavior

| Screen | Rule |
| :---- | :---- |
| S4, Defense date | The list of periods goes. The calendar highlights each day when every required member is free. The Student can choose only those days, and only from 7 days after Gate 1b. |
| S4, chosen day | The common free times of that day show next to the calendar. |
| S4, blocked day | The day stays focusable. A click shows why it is blocked: too early, or not every member is free. |
| S4, no day to choose | The Student cannot propose. The text says that the committee must publish more availability. |
| A4 and P3, defense availability | The calendar highlights each day with a published slot. A click shows the slots of that day, with Remove. |
| A4 and P3, "Add a time" | It opens the present "Publish a slot" sheet with that day filled in. A past day has no "Add a time". |
| A4, consultations | Requests and consultation slots stay as they are. |
| Server | `proposeDefenseDate` refuses a day when not every required member is free. This replaces the second point of AD-A-021. |

## Approaches

1. **Extend `date-picker` (chosen).** It has the grid, the keyboard and the PHT day keys. No new package.
2. A calendar package. It adds a dependency and a second look.
3. Highlight days but let the Student choose any day. The owner asked that only those days can be selected.

## Not in this work

The upload spinner and confirmation (point 4), the email designs (point 5), a week view, and a change to the Coordinator schedule (C5).

## Edit times (A4 and P3, approved 13 Dec 2026)

This section replaces the A4 and P3 parts above. The mockup is the two "Recommended" frames of the artifact.

| Part | Rule |
| :---- | :---- |
| Calendar | One calendar for all own times. The Adviser switches between Consultation and Defense. The "Publish a slot" button is gone. |
| Chosen day | The count, the first start and the last end. Then three times at most and "+ n more". A requested or confirmed time has a place before an open one. Its Student and its meeting link show (FR-SCH-03). |
| Button | "Edit times", or "Add a time" on an empty day. No button on a past day. It is the one maroon action (G1). |
| Sheet | All times of the day. The user changes, adds and removes times, then saves them together. A requested or confirmed time shows its reason and does not change (BR-18). |
| New time | The next free hour, past the times of both kinds. 09:00 to 12:00 on an empty day. Weekly repeat is for new times only. |
| Server | `saveSlots` saves all changes or none. Own slots only. It names the time that overlaps. It writes an audit record for each change (`slot.change`, `slot.withdraw`, `slot.publish`). No schema change. |
| Limit | A time with a declined request cannot change or go, because the request of the Student keeps its time. The server gives this reason. |
| Legend | Plain color squares on every calendar, with no numbers. |
