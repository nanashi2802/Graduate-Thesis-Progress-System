// C11 text (FR-PRV-01, FR-PRV-04, BR-18). Plain data, so the server page and the client view share it.
export const IDENTITY_OPTIONS = [
  { value: "id_in_person", label: "ID shown in person" },
  { value: "id_copy", label: "Copy of an ID" },
  { value: "known_to_office", label: "Known to the office" },
  { value: "other_verified", label: "Other, verified by the office" },
] as const;

export const KIND_LABEL: Record<string, string> = {
  access: "Access",
  correction: "Correction",
  block: "Block",
  unblock: "Unblock",
  delete: "Delete",
};

export const OUTCOME_LABEL: Record<string, string> = {
  done: "Done",
  files_pending: "Files pending",
  auth_pending: "Sign-in removal pending",
  refused: "Refused",
};

export const C11_TEXT = {
  title: "Privacy requests",
  intro: "Block a person's data after an approved request. A blocked person cannot sign in. Their data leaves every list. Nothing is deleted.",
  search: "Find a person by name or email address",
  noMatch: "No person matches.",
  noLog: { title: "No privacy request yet.", body: "Each Block and Unblock shows here." },
  blockedSheet: "The person cannot sign in, and their open sessions end. Their data leaves every list and every notice. Nothing is deleted. You can unblock later.",
  unblockedSheet: "The person can sign in again with the same role. Their data returns to the lists.",
  received: "Date the request arrived",
  identity: "How the office checked the identity",
  approval: "Approval reference",
  approvalHint: "The office reference. Letters, numbers, spaces and . _ # - only, up to 40 characters. No names.",
  deleteSheet: "The account becomes anonymous. The typed text and the stored files are removed, and the sign-in is removed. The signed paper, the audit records and the history stay (BR-19).",
  finishSheet: "The account is already anonymous. This finishes the steps that are still open: the stored files, then the sign-in.",
  noUndo: "Nobody can undo this.",
  typeEmail: "Type the email address of this account to confirm",
  done: { block: "Account blocked. The person is signed out.", unblock: "Account unblocked." },
} as const;
