"use server";
// C11 actions (FR-PRV-01, FR-PRV-04, FR-PRV-06, BR-18). The data layer checks the role and every rule (NFR-01).
import { revalidatePath } from "next/cache";
import { neonEndSessions, neonRemoveAuthUser } from "@/server/auth/admin";
import { requireAccountRights } from "@/server/data/accounts";
import { blockUser, unblockUser } from "@/server/data/privacy";
import { DELETE_DONE, deleteUser } from "@/server/data/privacy-delete";
import { deleteStoredFile } from "@/server/files/storage";
import { runAction, text, type FormState } from "../../_lib/action";
import { C11_TEXT } from "./copy";
import { parsePrivacyRequest } from "./request-form";

async function done(result: FormState): Promise<FormState> {
  if (result.ok) revalidatePath("/coordinator/users/privacy");
  return result;
}

export async function blockAction(_prev: FormState, form: FormData): Promise<FormState> {
  return done(
    await runAction(async (ctx) => {
      const request = parsePrivacyRequest(form);
      await requireAccountRights(ctx); // The reason comes before any Neon Auth call (BR-18).
      await blockUser(ctx, text(form, "userId"), request, neonEndSessions);
      return C11_TEXT.done.block;
    }),
  );
}

export async function unblockAction(_prev: FormState, form: FormData): Promise<FormState> {
  return done(
    await runAction(async (ctx) => {
      await unblockUser(ctx, text(form, "userId"), parsePrivacyRequest(form));
      return C11_TEXT.done.unblock;
    }),
  );
}

// FR-PRV-05: the Coordinator types the email address of the account. The server compares it with the stored one.
// A second call on a deleted account finishes the open steps (files, then the sign-in).
export async function deleteAction(_prev: FormState, form: FormData): Promise<FormState> {
  return done(
    await runAction(async (ctx) => {
      const request = parsePrivacyRequest(form);
      await requireAccountRights(ctx); // Removing the sign-in needs the account manager role (BR-18).
      await deleteUser(ctx, text(form, "userId"), request, text(form, "typedEmail"), { deleteFile: deleteStoredFile, removeAuthUser: neonRemoveAuthUser });
      return DELETE_DONE;
    }),
  );
}
