// The privacy request log insert (FR-PRV-01, FR-PRV-06, INV-35). Server only.
// Pass the transaction of the action as `db`, so a failed log rolls back the action.
// The input has ids, counts, a date and fixed codes only. No value can enter.
import "server-only";
import type { Db } from "./db";
import { privacyRequest, type IdentityCheck, type PrivacyKind, type PrivacyOutcome, type PrivacyRequest } from "./schema";

export type PrivacyRequestEntry = {
  kind: PrivacyKind;
  subjectUserId: string;
  actorUserId: string;
  receivedOn: string; // YYYY-MM-DD
  identityCheck: IdentityCheck;
  approvalRef: string;
  outcome: PrivacyOutcome;
  itemCount?: number;
};

export async function recordPrivacyRequest(db: Db, entry: PrivacyRequestEntry): Promise<PrivacyRequest> {
  const [row] = await db
    .insert(privacyRequest)
    .values({ ...entry, itemCount: entry.itemCount ?? 0 })
    .returning();
  return row!;
}
