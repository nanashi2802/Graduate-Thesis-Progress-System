// Email sign-in attempts, for the app's own login rate limit (FR-ACC-01, NFR-01, issue #57).
// Neon Auth sees only the server address, so its own limit cannot tell users apart.
// It is not an audit record (BR-19 does not apply): old rows are deleted.
// It holds a hash, never the email address or the client address.
import { sql } from "drizzle-orm";
import { check, index, text } from "drizzle-orm/pg-core";
import { app } from "./app";
import { createdAt, id } from "./columns";

// Issue #91, issue 10 (owner decision, 4 Dec 2026): each counter counts only its own purpose.
// 'sign_in': /login. 'account_check': the current password in Account settings.
export const SIGN_IN_PURPOSES = ["sign_in", "account_check"] as const;
export type SignInPurpose = (typeof SIGN_IN_PURPOSES)[number];

export const signInAttempt = app.table(
  "sign_in_attempt",
  {
    id: id(),
    // sha256 of "email:<address>", "ip:<address>" or "user:<app user id>".
    bucket: text("bucket").notNull(),
    purpose: text("purpose", { enum: SIGN_IN_PURPOSES }).notNull().default("sign_in"),
    createdAt: createdAt(),
  },
  (t) => [
    index("sign_in_attempt_bucket_created_idx").on(t.bucket, t.createdAt),
    check("sign_in_attempt_purpose_check", sql`${t.purpose} in ('sign_in', 'account_check')`),
  ],
);
