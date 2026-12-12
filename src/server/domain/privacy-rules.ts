// The record rules for an approved deletion (FR-PRV-05, BR-19, INV-08), as data.
// Source: docs/privacy/DATA_INVENTORY.md §3. Every table in the `app` schema has one rule.
// `tests/unit/data/privacy-delete.test.ts` fails when a table has no rule, or when a rule names a column that does not exist.
// The code that runs the rules is `src/server/data/privacy-delete.ts`.

/**
 * keep: change nothing. anonymize: replace the identity values, the row stays. clear: null the columns (a column
 * that cannot be null, or that a check needs (a Return reason, INV-18), gets `DELETED_TEXT`). delete: remove the row.
 */
export type RecordAction = "keep" | "anonymize" | "clear" | "delete";

export type PrivacyRule = {
  /** A Student whose Milestone 3 is not CLEARED, and every user without a thesis. */
  unfinished: RecordAction;
  /** A Student whose Milestone 3 is CLEARED (decision Q7 `[CONFIRM]`: the thesis record stays complete). */
  cleared: RecordAction;
  /** The columns that `clear` changes. */
  columns?: readonly string[];
  /** The file key column. The stored file leaves storage for an unfinished thesis. The row, key and hash stay. */
  fileKey?: string;
  /** The table is append-only (INV-08): the run never updates or deletes its rows. */
  appendOnly?: true;
  reason: string;
};

export const DELETED_TEXT = "[Deleted]";
export const deletedName = (userId: string) => `Deleted user ${userId.slice(0, 8)}`;
export const deletedEmail = (userId: string) => `deleted-${userId}@invalid.example`;

const keep = (reason: string, more: Partial<PrivacyRule> = {}): PrivacyRule => ({ unfinished: "keep", cleared: "keep", reason, ...more });
const template = "A template holds no personal data.";
const clearText = (columns: readonly string[], reason = "Typed text is part of the thesis record: it goes with an unfinished thesis and stays with a cleared one."): PrivacyRule => ({
  unfinished: "clear",
  cleared: "keep",
  columns,
  reason,
});

export const PRIVACY_RULES: Readonly<Record<string, PrivacyRule>> = {
  app_user: { unfinished: "anonymize", cleared: "anonymize", columns: ["full_name", "email"], reason: "Name and email identify the person. The role and the row stay, because other rows point to it." },
  thesis_instance: clearText(["title", "comprehensive_exam_date"], "The title and a unique exam date can identify a person. A cleared thesis stays complete `[CONFIRM]`."),
  milestone_instance: clearText(["return_reason"]),
  milestone_template: keep(template),
  template_version: keep(template),
  template_required_item: keep(template),
  rubric_indicator: keep(template),
  submission_pr: keep("A container of commits. No personal data."),
  manuscript_commit: keep("Append-only. The file leaves storage for an unfinished thesis. The row, key and hash stay.", { appendOnly: true, fileKey: "file_key" }),
  critique_thread: clearText(["body"]),
  thread_reply: clearText(["body"]),
  thread_address_tag: keep("Links two ids."),
  document_comment: clearText(["body"]),
  document_record: keep("A required document and its state."),
  document_file: keep("Append-only. The file leaves storage for an unfinished thesis. The row, key and hash stay.", { appendOnly: true, fileKey: "file_key" }),
  document_event: keep("Append-only. Reason text can hold names (inventory §5 point 2).", { appendOnly: true }),
  printed_copy_receipt: keep("A count and a date."),
  slot: { unfinished: "clear", cleared: "clear", columns: ["meeting_link"], reason: "A link can reach a private room. Only the slots that the person owns." },
  booking: clearText(["agenda"]),
  booking_thread_link: keep("Links two ids."),
  consultation_log_entry: clearText(["place_or_platform", "topic", "recommendations"]),
  committee: keep("A fact about the process."),
  committee_member: keep("A fact about the process. The row points to an anonymous account."),
  defense_substitute: keep("A fact about the process. The row points to an anonymous account."),
  defense_attempt: clearText(["room_or_link"], "The room or link can reach a private room. A cleared defense is over, so its schedule stays `[CONFIRM]`."),
  evaluation_entry: keep("Scores and action taken are facts. The sheet file leaves storage for an unfinished thesis.", { fileKey: "sheet_file_key" }),
  evaluation_score: keep("A score is a fact about the process."),
  evaluation_comment: clearText(["body"]),
  minutes: clearText(["body"]),
  revision_item: clearText(["body"]),
  revision_acceptance: keep("A fact about the process."),
  outside_status_event: keep("Append-only (INV-08).", { appendOnly: true }),
  clearance_item: keep("Append-only (INV-08).", { appendOnly: true }),
  gate_action: keep("Append-only (INV-08). Reason text can hold names (inventory §5 point 2).", { appendOnly: true }),
  audit_record: keep("Append-only (INV-08). A title edit holds the old title (inventory §5 point 1, Q8).", { appendOnly: true }),
  notification: keep("Each row points to an anonymous account."),
  email_log: keep("Append-only (INV-08). The error text can hold an address (inventory §5 point 3).", { appendOnly: true }),
  notification_preference: { unfinished: "delete", cleared: "delete", reason: "The process no longer uses the choices." },
  sign_in_attempt: keep("A hash only. Rows older than 15 minutes are deleted already."),
  blank_form: keep("Append-only (INV-08). A public blank form. The row points to the Coordinator who uploaded it.", { appendOnly: true }),
  privacy_request: keep("Proof that the request was answered. Ids, codes and counts only.", { appendOnly: true }),
};
