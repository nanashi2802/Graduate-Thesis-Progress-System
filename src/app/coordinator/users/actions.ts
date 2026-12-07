"use server";
// C9 actions (FR-ACC-05, FR-ACC-06, BR-03, AD-A-016). The data layer checks the role (NFR-01).
import { revalidatePath } from "next/cache";
import { neonCreateAuthUser, neonMoveAuthEmail, neonResetPassword, neonSendSetLink } from "@/server/auth/admin";
import { accountMailPort, createAccount, requireAccountRights } from "@/server/data/accounts";
import { InputProblem } from "@/server/data/coordinator";
import type { UserRole } from "@/server/data/schema";
import { getUser, resetUserPassword, setUserActive, updateUser } from "@/server/data/users";
import { runAction, text, type FormState } from "../_lib/action";
import { LINK_FAILED, requireLiveDomain, watchSetLink } from "../_lib/email-checks";

// Student accounts come only from C2, with their thesis (FR-ACC-04).
const STAFF_ROLES: UserRole[] = ["adviser", "panel_member", "coordinator"];

async function done(result: FormState): Promise<FormState> {
  if (result.ok) revalidatePath("/coordinator/users");
  return result;
}

export async function addUserAction(_prev: FormState, form: FormData): Promise<FormState> {
  return done(
    await runAction(async (ctx) => {
      const role = text(form, "role") as UserRole;
      if (!STAFF_ROLES.includes(role)) throw new InputProblem("Make Student accounts on the Accounts page.");
      if (!text(form, "fullName")) throw new InputProblem("Enter the name.");
      await requireAccountRights(ctx); // Issue 7: the reason comes before any Neon Auth call (BR-18).
      await requireLiveDomain(text(form, "email"));
      const link = watchSetLink(neonSendSetLink);
      await createAccount(ctx, { fullName: text(form, "fullName"), email: text(form, "email"), role }, neonCreateAuthUser, undefined, {
        sendSetLink: link.send,
        sendMail: accountMailPort(),
      });
      return link.failed() ? LINK_FAILED : "Account made. The user gets the sign-in email.";
    }),
  );
}

export async function updateUserAction(_prev: FormState, form: FormData): Promise<FormState> {
  return done(
    await runAction(async (ctx) => {
      const email = text(form, "email").toLowerCase();
      const userId = text(form, "userId");
      // Only a changed address is checked, so an old address never blocks a name or role change.
      const changed = email !== (await getUser(ctx, userId))?.email;
      if (changed) {
        await requireAccountRights(ctx); // Issue 7: a name or role change needs no Neon Auth call.
        await requireLiveDomain(email);
      }
      const user = await updateUser(
        ctx,
        userId,
        { fullName: text(form, "fullName"), email, role: text(form, "role") as UserRole },
        neonMoveAuthEmail,
      );
      // The Coordinator keeps their own password, so their own change sends no link.
      if (!changed || !user.authUserId || userId === ctx.actor.userId) return "Saved.";
      try {
        await neonSendSetLink(user.email);
      } catch {
        return "Saved. The system could not send the password link. Tell the user to use Forgot password.";
      }
      return "Saved. A password link is on its way to the new address.";
    }),
  );
}

// D-32: the reason comes before any Neon Auth call (BR-18). The message holds no password.
export async function resetPasswordAction(_prev: FormState, form: FormData): Promise<FormState> {
  return done(
    await runAction(async (ctx) => {
      await requireAccountRights(ctx);
      await resetUserPassword(ctx, text(form, "userId"), neonResetPassword);
      return "Password reset. The user is signed out and signs in with the default password, then changes it.";
    }),
  );
}

export async function setActiveAction(_prev: FormState, form: FormData): Promise<FormState> {
  return done(
    await runAction(async (ctx) => {
      const active = text(form, "active") === "true";
      await setUserActive(ctx, text(form, "userId"), active);
      return active ? "Account reactivated." : "Account deactivated. The user can no longer sign in to the portal.";
    }),
  );
}
