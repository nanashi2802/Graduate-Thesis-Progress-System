"use client";
// Task R7d.6 (design/screens/LOGIN.md, issue #89, FR-ACC-01, FR-ACC-08, D-23, UX-D-01, UX-X-04 per R7d-g A).
// LOGIN and `/login/reset` on the shared patterns: FormField, FormFeedback, PendingButton, Reveal. LOGIN is the public
// brand surface (DESIGN.md G4): the masthead rule and the full brand mark. The actions come in as props, so the lab
// shows the same view with mock actions. Each sign-in error and each reset result shows in one way: the form's
// FormFeedback slot (issue #88: an error from the address shows there too). No self sign-up (FR-ACC-04).
import Link from "next/link";
import { useActionState, useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { BrandMark } from "@/components/patterns/brand-mark";
import { FormFeedback, PendingButton, type FormFeedbackState } from "@/components/patterns/form-feedback";
import { FormField, control } from "@/components/patterns/form-field";
import { Reveal } from "@/components/patterns/reveal";
import { ThemeToggle } from "@/components/patterns/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { googleCallbackURL, nextFromSearch } from "./next-link";

/** The shape the sign-in server actions return (`./actions` `SignInState`). */
export type AuthFormState = { error?: string; message?: string };
export type AuthAction = (prev: AuthFormState, formData: FormData) => Promise<AuthFormState>;

export const LOGIN_TEXT = {
  note: "Accounts are made by the CpE Thesis Coordinator.",
  noToken: "This reset link is not valid. Ask for a new one on the sign-in page.",
  passwordHint: "Use at least 8 characters.",
} as const;

/** 44 px controls on LOGIN at every width (comfortable density, issue #89 item 2). */
const INPUT = cn(control.input, "lg:h-11");
const BUTTON = "h-11 w-full";

const feedback = (state: AuthFormState, pending: boolean): FormFeedbackState =>
  pending
    ? { status: "pending" }
    : state.error
      ? { status: "error", message: state.error }
      : state.message
        ? { status: "done", message: state.message }
        : { status: "idle" };

/** The public frame: the 3 px maroon masthead rule, the theme switch (UX-D-01), one 400 px column, and the note. */
function AuthFrame({ title, children, className, embedded }: { title: string; children: ReactNode } & Frame) {
  // The lab shows the frame inside its own <main>, so it uses a <div> there.
  const Main = embedded ? "div" : "main";
  return (
    <div className={cn("flex min-h-svh flex-col bg-background text-foreground", className)}>
      <div aria-hidden="true" className="h-[3px] bg-primary" />
      <div className="flex justify-end px-4 pt-4 sm:px-6">
        <ThemeToggle compact />
      </div>
      <Main id={embedded ? undefined : "main"} className="flex flex-1 items-start justify-center px-4 pt-6 pb-12 sm:items-center sm:pt-0">
        <div className="flex w-full max-w-[400px] flex-col gap-6">
          {/* UX-D-11 item 6: the full mark (the text treatment until the artwork arrives). */}
          <BrandMark variant="full" descriptor />
          <div className="flex flex-col gap-6 rounded-card border border-border bg-card p-6 sm:p-8">
            <h1 className="font-serif text-[28px] leading-9 font-semibold">{title}</h1>
            {children}
          </div>
          <p className="text-center text-sm text-muted-foreground">{LOGIN_TEXT.note}</p>
        </div>
      </Main>
    </div>
  );
}

/** `className` sets the frame height; `embedded` is for the lab only. */
type Frame = { className?: string; embedded?: boolean };

// The address does not change while the page is open.
const noSubscribe = () => () => {};

export type LoginViewProps = {
  /** The message for `?error=…` (`loginErrorMessage`), or null. */
  urlError: string | null;
  signIn: AuthAction;
  requestReset: AuthAction;
  /** Starts the Google sign-in (D-23) with the return address. */
  onGoogle: (callbackURL: string) => void;
  /** Lab only: show the reset form open, for a still shot. */
  forgotOpen?: boolean;
} & Frame;

export function LoginView({ urlError, signIn, requestReset, onGoogle, forgotOpen = false, ...frame }: LoginViewProps) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(signIn, {});
  const [submitted, setSubmitted] = useState(false);
  // Issue #93: the link the user opened. Null on the server, so the static page and the first render match.
  const next = useSyncExternalStore(noSubscribe, () => nextFromSearch(window.location.search), () => null);
  // The address error shows until the first submit; then the form's own result replaces it.
  const shown = submitted ? state : { error: urlError ?? undefined };
  return (
    <AuthFrame title="Sign in" {...frame}>
      <form action={action} onSubmit={() => setSubmitted(true)} className="flex flex-col gap-4">
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <FormField label="Email address" id="login-email" reserve={false}>
          <input name="email" type="email" autoComplete="email" required className={INPUT} />
        </FormField>
        <FormField label="Password" id="login-password" reserve={false}>
          <input name="password" type="password" autoComplete="current-password" required className={INPUT} />
        </FormField>
        <PendingButton pending={pending} label="Sign in" pendingLabel="Signing in…" className={BUTTON} />
        <FormFeedback id="login" state={feedback(shown, pending)} lines={3} />
      </form>
      <div className="flex items-center gap-3 text-xs text-muted-foreground" aria-hidden="true">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
      <Button type="button" variant="outline" className={BUTTON} onClick={() => onGoogle(googleCallbackURL(next))}>
        Sign in with Google
      </Button>
      <ForgotPassword requestReset={requestReset} initialOpen={forgotOpen} />
    </AuthFrame>
  );
}

/** "Forgot password": a text button that grows the reset form into place (Reveal), and focuses its field. */
function ForgotPassword({ requestReset, initialOpen }: { requestReset: AuthAction; initialOpen: boolean }) {
  const [open, setOpen] = useState(initialOpen);
  // Focus the field only after a click, never on page load.
  const clicked = useRef(false);
  const [state, action, pending] = useActionState<AuthFormState, FormData>(requestReset, {});
  const regionId = useId();
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open && clicked.current) field.current?.focus();
  }, [open]);
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={regionId}
        onClick={() => {
          clicked.current = true;
          setOpen((v) => !v);
        }}
        className="w-fit text-sm font-medium text-link underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Forgot password
      </button>
      <div id={regionId}>
        <Reveal open={open}>
          <form action={action} className="flex flex-col gap-3 pt-2">
            <FormField label="Email address for the reset link" id="reset-email" reserve={false}>
              <input ref={field} name="email" type="email" autoComplete="email" required className={INPUT} />
            </FormField>
            <PendingButton pending={pending} label="Send reset link" pendingLabel="Sending…" variant="outline" className={BUTTON} />
            <FormFeedback id="reset" state={feedback(state, pending)} lines={2} />
          </form>
        </Reveal>
      </div>
    </div>
  );
}

export type ResetViewProps = { token: string; setPassword: AuthAction } & Frame;

/** `/login/reset`: the page a reset link opens (FR-ACC-08). Part of LOGIN (UX-X-04, R7d-g A). */
export function ResetView({ token, setPassword, ...frame }: ResetViewProps) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(setPassword, {});
  return (
    <AuthFrame title="Set a password" {...frame}>
      {token ? (
        <form action={action} className="flex flex-col gap-4">
          <input type="hidden" name="token" value={token} />
          <FormField label="New password" id="reset-password" hint={LOGIN_TEXT.passwordHint}>
            <input name="password" type="password" autoComplete="new-password" minLength={8} required className={INPUT} />
          </FormField>
          <PendingButton pending={pending} label="Save password" pendingLabel="Saving…" className={BUTTON} />
          <FormFeedback id="set-password" state={feedback(state, pending)} lines={2} />
        </form>
      ) : (
        <FormFeedback id="set-password" state={{ status: "error", message: LOGIN_TEXT.noToken }} lines={2} />
      )}
      <Link
        href="/login"
        className="w-fit text-sm font-medium text-link underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Back to sign in
      </Link>
    </AuthFrame>
  );
}
