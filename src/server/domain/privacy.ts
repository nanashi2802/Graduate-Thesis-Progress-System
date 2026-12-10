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

// C11: why Block or Unblock is not open for one person (BR-18). The data layer checks the same rules again.
export type PrivacyPerson = {
  id: string;
  role: "student" | "adviser" | "panel_member" | "coordinator";
  isActive: boolean;
  notInUseAt: Date | null;
  notInUseReason: "privacy_block" | "retention" | null;
  anonymizedAt: Date | null;
};

export function blockReason(p: PrivacyPerson, selfId: string, activeCoordinators: number): string | null {
  if (p.anonymizedAt) return "This account is deleted.";
  if (p.id === selfId) return "You cannot block your own account. Ask another Coordinator.";
  if (p.notInUseAt) return "This account is already blocked.";
  if (p.role === "coordinator" && p.isActive && activeCoordinators <= 1) {
    return "This is the last active Coordinator. Another Coordinator must stay in use.";
  }
  return null;
}

export function unblockReason(p: PrivacyPerson, selfId: string): string | null {
  if (p.anonymizedAt) return "This account is deleted. Nobody can undo this.";
  if (p.id === selfId) return "You cannot unblock your own account. Ask another Coordinator.";
  if (!p.notInUseAt) return "This account is not blocked.";
  if (p.notInUseReason !== "privacy_block") return "This account is out of use for another reason. Only a privacy block is cleared here.";
  return null;
}

// C11: why Delete is not open for one person, or null (BR-18). `offer` is what the row can do: `delete` for a blocked
// account, `finish` for a deleted account with an open outside step. The data layer checks the same rules again.
export function deleteOffer(p: PrivacyPerson, pendingOutcome: string | null): "delete" | "finish" | null {
  if (p.anonymizedAt) return pendingOutcome && pendingOutcome !== "done" ? "finish" : null;
  return p.notInUseAt && p.notInUseReason === "privacy_block" ? "delete" : null;
}

export function deleteReason(p: PrivacyPerson, selfId: string, activeCoordinators: number, now: Date, formatDate: (d: Date) => string): string | null {
  if (p.anonymizedAt) return null; // finishing a deletion needs no waiting period
  if (p.id === selfId) return "You cannot delete your own account. Ask another Coordinator.";
  if (!p.notInUseAt || p.notInUseReason !== "privacy_block") return "Block this account first. A deletion follows a privacy block.";
  if (p.role === "coordinator" && p.isActive && activeCoordinators <= 1) {
    return "This is the last active Coordinator. Another Coordinator must stay in use.";
  }
  if (!isDeleteAllowed(p.notInUseAt, now)) return `You can delete this account from ${formatDate(deleteAllowedFrom(p.notInUseAt))}. The waiting period has not ended.`;
  return null;
}
