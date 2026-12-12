// Reads the request fields of a C11 form (FR-PRV-01, INV-35). Server only. Codes and a date only: a refusal names the field.
import "server-only";
import { InputProblem } from "@/server/data/coordinator";
import type { PrivacyRequestInput } from "@/server/data/privacy";
import { APPROVAL_REF_PATTERN, IDENTITY_CHECKS, type IdentityCheck } from "@/server/data/schema";
import { text } from "../../_lib/action";

export function parsePrivacyRequest(form: FormData): PrivacyRequestInput {
  const receivedOn = text(form, "receivedOn");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(receivedOn) || Number.isNaN(Date.parse(receivedOn))) {
    throw new InputProblem("Enter the date the request arrived.");
  }
  const identityCheck = text(form, "identityCheck");
  if (!(IDENTITY_CHECKS as readonly string[]).includes(identityCheck)) throw new InputProblem("Pick how the office checked the identity.");
  const approvalRef = text(form, "approvalRef");
  if (!APPROVAL_REF_PATTERN.test(approvalRef)) {
    throw new InputProblem("Enter the approval reference: letters, numbers, spaces and . _ # - only, up to 40 characters.");
  }
  return { receivedOn, identityCheck: identityCheck as IdentityCheck, approvalRef };
}
