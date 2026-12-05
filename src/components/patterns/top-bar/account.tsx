"use client";
// Source: issue #91, FR-ACC-01, FR-NTF-08, FR-NTF-09, BR-18, DESIGN.md §10 Forms (UX-011, UX-D-16).
// The body of the Account settings sheet: the read-only account facts, the password change and the way to
// the email preferences. The server action comes in as a prop (the lab passes a mock).
import { useState, useTransition, type FormEvent } from "react";
import { FormFeedback, PendingButton, type FormFeedbackState } from "@/components/patterns/form-feedback";
import { control, FormField } from "@/components/patterns/form-field";
import { Button } from "@/components/ui/button";
import { PASSWORD_MIN, type AccountResult, type PasswordField } from "@/lib/account";

export type AccountProfile = { name: string; email: string; roleLabel: string };
export type ChangePassword = (prev: AccountResult, form: FormData) => Promise<AccountResult>;

const NEW_FIELDS = [
  { name: "newPassword", label: "New password", hint: `Use at least ${PASSWORD_MIN} characters.` },
  { name: "confirm", label: "Type the new password again", hint: undefined },
] as const;

// An error that names a field shows at that field. Any other error shows in the form slot (UX-011).
function feedback(state: AccountResult, pending: boolean): FormFeedbackState {
  if (pending) return { status: "pending" };
  if (state.error && !state.field) return { status: "error", message: state.error };
  if (state.ok) return { status: "done", message: state.ok };
  return { status: "idle" };
}

export function AccountBody({
  profile,
  changePassword,
  onPreferences,
}: {
  profile: AccountProfile;
  changePassword: ChangePassword;
  onPreferences: () => void;
}) {
  // Issue 11: not `<form action>`. React 19 resets such a form after the action, so an error cleared what the
  // user typed. This form keeps the values after an error and clears them only after a success.
  const [state, setState] = useState<AccountResult>({});
  const [pending, startTransition] = useTransition();
  const fieldError = (name: PasswordField) => (state.field === name ? state.error : undefined);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    startTransition(async () => {
      const result = await changePassword(state, data);
      setState(result);
      if (result.ok) form.reset();
      else if (result.field) (form.elements.namedItem(result.field) as HTMLInputElement | null)?.focus();
    });
  };
  const facts = [
    ["Name", profile.name],
    ["Email address", profile.email],
    ["Role", profile.roleLabel],
  ] as const;
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <dl className="flex flex-col gap-3">
          {facts.map(([term, value]) => (
            <div key={term}>
              <dt className="text-[0.8rem] text-muted-foreground">{term}</dt>
              <dd className="text-sm break-words">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-muted-foreground">To change your name or email address, ask the Coordinator.</p>
      </section>
      <section className="flex flex-col gap-3 border-t border-border pt-6">
        <h3 className="text-sm font-semibold">Change password</h3>
        {/* method="post": a submit before hydration never puts the passwords in the URL. */}
        <form method="post" onSubmit={submit} className="flex flex-col gap-3">
          <FormField label="Current password" id="currentPassword" error={fieldError("currentPassword")} reserve={false}>
            <input name="currentPassword" type="password" autoComplete="current-password" required className={control.input} />
          </FormField>
          {NEW_FIELDS.map((f) => (
            <FormField key={f.name} label={f.label} id={f.name} hint={f.hint} error={fieldError(f.name)} reserve={false}>
              <input name={f.name} type="password" autoComplete="new-password" minLength={PASSWORD_MIN} required className={control.input} />
            </FormField>
          ))}
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input type="checkbox" name="signOutOthers" className="size-4 accent-primary" />
            Sign out other devices
          </label>
          <FormFeedback id="change-password" state={feedback(state, pending)} />
          <PendingButton pending={pending} label="Change password" pendingLabel="Saving…" className="self-start" />
        </form>
        <p className="text-sm text-muted-foreground">If you do not know your password, sign out and use Forgot password.</p>
      </section>
      <div className="border-t border-border pt-6">
        <Button type="button" variant="outline" onClick={onPreferences}>
          Email preferences
        </Button>
      </div>
    </div>
  );
}
