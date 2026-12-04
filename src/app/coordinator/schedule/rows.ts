// The data of the C5 screen as the view shows it (R7d.14, design/screens/C5.md). Plain data and pure functions: the
// server loader and the tests call them. Nothing here reads the database.

export type DateRequestRow = {
  /** The milestone: the confirm and Return actions use it. */
  id: string;
  student: string;
  milestone: string;
  /** YYYY-MM-DD, Philippine time. */
  proposedDate: string;
  /** The same age as the C1 queue. Absent when the queue has no row. */
  ageDays?: number;
  late: boolean;
  /** Each evaluator: the open defense slot on the proposed date, or null (D-13). */
  members: { name: string; free: string | null }[];
  checklist: { label: string; done: boolean }[];
  /** Why "Confirm date" is not possible now (BR-18), or null. */
  blocked: string | null;
  copiesDueDate: string;
  expectedCopies: number;
  /** BR-17: information only. */
  copiesLate: boolean;
};

export type Receipt = { count: number; receivedOn: string; result: "pending" | "matched" | "mismatch" };

export type DefenseRow = {
  attemptId: string;
  student: string;
  milestone: string;
  when: Date | null;
  room: string | null;
  status: "scheduled" | "held" | "closed";
  copiesDueDate: string | null;
  expectedCopies: number;
  receipt: Receipt | null;
  copiesLate: boolean;
};

const TIME = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" });
const DAY = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" });

/** "2027-02-10" as "Feb 10, 2027". A date has no time zone: read it as UTC. */
export const dayLabel = (isoDate: string) => DAY.format(new Date(`${isoDate}T00:00:00Z`));

export function freeText(slot: { startsAt: Date; endsAt: Date; mode: "in_person" | "online" } | null): string | null {
  if (!slot) return null;
  // The runtime puts a narrow no-break space before AM and PM: use a plain space.
  const t = (d: Date) => TIME.format(d).replace(/\s/gu, " ");
  return `${t(slot.startsAt)} to ${t(slot.endsAt)}, ${slot.mode === "online" ? "online" : "in person"}`;
}

/** BR-18, SITEMAP §9: the missing checklist items first, else the data layer's own reason. */
export function blockedReason(checklist: readonly { label: string; done: boolean }[], decision: { ok: boolean; reason?: string }): string | null {
  if (decision.ok) return null;
  const missing = checklist.filter((i) => !i.done);
  return missing.length ? `An item is missing: ${missing.map((i) => i.label).join(", ")}.` : (decision.reason ?? null);
}

export const RESULT_WORD: Record<Receipt["result"], string> = { pending: "waiting for the check", matched: "matched", mismatch: "mismatch" };

/** One line for the table: what happened with the printed copies. */
export function copiesText(d: Pick<DefenseRow, "receipt" | "copiesDueDate" | "copiesLate">): string {
  if (d.receipt) return `${d.receipt.count} on ${dayLabel(d.receipt.receivedOn)}, ${RESULT_WORD[d.receipt.result]}`;
  if (!d.copiesDueDate) return "No due date";
  return d.copiesLate ? `Late: not received (due ${dayLabel(d.copiesDueDate)})` : `Due ${dayLabel(d.copiesDueDate)}`;
}
