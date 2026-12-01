"use client";
// `/login/reset` form (FR-ACC-08). R7d: on FormField, FormFeedback and PendingButton.
import { useActionState } from "react";
import { FormFeedback, PendingButton } from "@/components/patterns/form-feedback";
import { control, FormField } from "@/components/patterns/form-field";
import { cn } from "@/lib/utils";
import { setNewPassword, type SignInState } from "../actions";
import { resetFeedback } from "../messages";

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(setNewPassword, {});
  return (
    <form action={action} className="flex flex-col gap-1">
      <input type="hidden" name="token" value={token} />
      <FormField label="New password" id="new-password">
        <input name="password" type="password" autoComplete="new-password" minLength={8} required className={cn(control.input, "lg:h-11")} />
      </FormField>
      <FormFeedback id="set-password" state={resetFeedback(state, pending)} />
      <PendingButton pending={pending} label="Set password" pendingLabel="Saving…" className="mt-1 h-11 w-full" />
    </form>
  );
}
