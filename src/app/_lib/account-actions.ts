"use server";
// The account settings actions (issue #91, FR-ACC-01, NFR-01). They act on the signed-in account
// only. The browser never names an account.
import { headers } from "next/headers";
import type { AccountResult } from "@/lib/account";
import { changeOwnPassword } from "@/server/auth/account";
import { AccessDeniedError, requireActive } from "@/server/data/access";
import { clientIp } from "@/server/data/sign-in-limit";
import { getUser } from "@/server/data/users";
import { context } from "./run";

// A password is used as typed: no trim.
const raw = (form: FormData, key: string): string => String(form.get(key) ?? "");

export async function changePasswordAction(_prev: AccountResult, form: FormData): Promise<AccountResult> {
  try {
    const ctx = await context();
    requireActive(ctx.actor);
    const me = await getUser(ctx, ctx.actor.userId);
    if (!me) throw new AccessDeniedError("no account");
    return await changeOwnPassword(
      ctx.db,
      { email: me.email, ip: clientIp(await headers()) },
      {
        currentPassword: raw(form, "currentPassword"),
        newPassword: raw(form, "newPassword"),
        confirm: raw(form, "confirm"),
        signOutOthers: form.has("signOutOthers"),
      },
    );
  } catch (e) {
    if (e instanceof AccessDeniedError) return { error: "You cannot do this action." };
    console.error(e);
    return { error: "The system could not change the password. Try again." };
  }
}
