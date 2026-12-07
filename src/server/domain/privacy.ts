// Privacy rules as pure functions (FR-PRV-04, FR-PRV-05, BR-18). No database, no clock.

// The waiting period between a block and a deletion (decision Q2, PRD D-35 `[CONFIRM]`).
export const DELETE_WAIT_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

// The first moment a Delete is allowed: exactly 30 days after the block.
export function deleteAllowedFrom(notInUseAt: Date): Date {
  return new Date(notInUseAt.getTime() + DELETE_WAIT_DAYS * DAY_MS);
}

// Allowed at the second, not before.
export function isDeleteAllowed(notInUseAt: Date, now: Date): boolean {
  return now.getTime() >= deleteAllowedFrom(notInUseAt).getTime();
}
