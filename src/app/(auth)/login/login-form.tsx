"use client";
// Sign-in form: email and password, or Google (FR-ACC-01, D-23). R7d: on FormField, FormFeedback, PendingButton, Reveal.
import { useActionState, useEffect, useRef, useState } from "react";
import { createAuthClient } from "@neon/auth/next";
import { FormFeedback, PendingButton } from "@/components/patterns/form-feedback";
import { control, FormField } from "@/components/patterns/form-field";
import { Reveal } from "@/components/patterns/reveal";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { requestReset, signInWithEmail, type SignInState } from "./actions";
import { resetFeedback, signInFeedback } from "./messages";

const authClient = createAuthClient();

/** LOGIN keeps 44 px fields at every width (issue #89). */
export const loginInput = cn(control.input, "lg:h-11");

export function LoginForm({ redirectError }: { redirectError: string | null }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(signInWithEmail, {});
  const [reset, resetAction, resetPending] = useActionState<SignInState, FormData>(requestReset, {});
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const opened = useRef(false);

  // Focus moves into the reset form on open, and back to the button on close (spec §5.2).
  useEffect(() => {
    if (open) document.getElementById("reset-email")?.focus();
    else if (opened.current) toggle.current?.focus();
    opened.current = open;
  }, [open]);

  return (
    <div className="flex flex-col gap-4">
      <form action={action} className="flex flex-col gap-1">
        <FormField label="Email address" id="email">
          <input name="email" type="email" autoComplete="email" required className={loginInput} />
        </FormField>
        <FormField label="Password" id="password">
          <input name="password" type="password" autoComplete="current-password" required className={loginInput} />
        </FormField>
        <FormFeedback id="sign-in" state={signInFeedback(state, redirectError, pending)} />
        <PendingButton pending={pending} label="Sign in" pendingLabel="Signing in…" className="mt-1 h-11 w-full" />
      </form>
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
      <Button
        type="button"
        variant="outline"
        className="h-11 w-full"
        onClick={() => authClient.signIn.social({ provider: "google", callbackURL: "/auth/after-sign-in" })}
      >
        Sign in with Google
      </Button>
      <div>
        <button
          ref={toggle}
          type="button"
          aria-expanded={open}
          aria-controls="reset-panel"
          onClick={() => setOpen((v) => !v)}
          className="text-sm font-medium text-link underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Forgot password
        </button>
        <div id="reset-panel">
          <Reveal open={open}>
            <form action={resetAction} className="mt-3 flex flex-col gap-1">
              <FormField label="Email address for the reset link" id="reset-email">
                <input name="email" type="email" autoComplete="email" required className={loginInput} />
              </FormField>
              <FormFeedback id="reset" state={resetFeedback(reset, resetPending)} />
              <PendingButton pending={resetPending} label="Send reset link" pendingLabel="Sending…" variant="outline" className="h-11 w-full" />
            </form>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
