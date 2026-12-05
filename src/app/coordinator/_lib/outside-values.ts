// The values of each outside office (INV-27, FR-WFL-10), for the selectors of C4 and C7. A view imports no runtime code
// from the server, so the type check holds this list equal to the schema list.
import type { OUTSIDE_VALUES, OutsideKind } from "@/server/data/schema";

export const VALUES = {
  ethics: ["NOT_SUBMITTED", "UNDER_REVIEW", "CHANGES_REQUIRED", "APPROVED"],
  ipmo: ["NOT_SUBMITTED", "UNDER_CHECK", "FAILED", "PASSED"],
  rpo: ["NOT_SUBMITTED", "UNDER_EDITING", "DONE"],
  copyright: ["NOT_APPLIED", "APPLIED", "REGISTERED"],
} as const satisfies typeof OUTSIDE_VALUES;

export type SetOutside = (milestoneId: string, kind: OutsideKind, form: FormData) => Promise<{ ok?: unknown; error?: string }>;
