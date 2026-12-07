// The privacy request log (FR-PRV-01, FR-PRV-06, INV-35). Append-only (INV-08, NFR-03).
// It has no free-text column, so no name, email or other value can enter it.
import { sql } from "drizzle-orm";
import { check, date, integer, text, uuid } from "drizzle-orm/pg-core";
import { appUser } from "./accounts";
import { app } from "./app";
import { createdAt, id } from "./columns";

export const PRIVACY_KINDS = ["access", "correction", "block", "unblock", "delete"] as const;
export const IDENTITY_CHECKS = ["id_in_person", "id_copy", "known_to_office", "other_verified"] as const;
export const PRIVACY_OUTCOMES = ["done", "files_pending", "auth_pending", "refused"] as const;
export type PrivacyKind = (typeof PRIVACY_KINDS)[number];
export type IdentityCheck = (typeof IDENTITY_CHECKS)[number];
export type PrivacyOutcome = (typeof PRIVACY_OUTCOMES)[number];

export const privacyRequestKind = app.enum("privacy_request_kind", PRIVACY_KINDS);
export const identityCheck = app.enum("identity_check", IDENTITY_CHECKS);
export const privacyOutcome = app.enum("privacy_outcome", PRIVACY_OUTCOMES);

// The pattern of `approval_ref`: a short office reference, never a name or an address.
export const APPROVAL_REF_PATTERN = /^[A-Za-z0-9 ._#-]{1,40}$/;

export const privacyRequest = app.table(
  "privacy_request",
  {
    id: id(),
    kind: privacyRequestKind("kind").notNull(),
    subjectUserId: uuid("subject_user_id")
      .notNull()
      .references(() => appUser.id),
    actorUserId: uuid("actor_user_id")
      .notNull()
      .references(() => appUser.id),
    receivedOn: date("received_on", { mode: "string" }).notNull(),
    identityCheck: identityCheck("identity_check").notNull(),
    approvalRef: text("approval_ref").notNull(),
    outcome: privacyOutcome("outcome").notNull(),
    itemCount: integer("item_count").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [
    check("privacy_request_approval_ref", sql`${t.approvalRef} ~ '^[A-Za-z0-9 ._#-]{1,40}$'`),
    check("privacy_request_item_count", sql`${t.itemCount} >= 0`),
  ],
);
export type PrivacyRequest = typeof privacyRequest.$inferSelect;
