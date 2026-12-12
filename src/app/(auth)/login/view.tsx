"use client";
// Task R7d.6 (design/screens/LOGIN.md, issue #89, FR-ACC-01, FR-ACC-08, D-23, UX-D-01, UX-X-04 per R7d-g A).
// LOGIN and `/login/reset` on the shared patterns: FormField, FormFeedback, PendingButton, Reveal. LOGIN is the public
// brand surface (DESIGN.md G4): the full brand mark on the campus photo. The actions come in as props, so the lab
// shows the same view with mock actions. Each sign-in error and each reset result shows in one way: the form's
// FormFeedback slot (issue #88: an error from the address shows there too). No self sign-up (FR-ACC-04).
import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import GradualBlur from "@/app/_components/landing/gradual-blur";
import { BRAND_LOGO_REVERSED, BrandMark } from "@/components/patterns/brand-mark";
import { FormFeedback, PendingButton, type FormFeedbackState } from "@/components/patterns/form-feedback";
import { FormField, control } from "@/components/patterns/form-field";
import { Reveal } from "@/components/patterns/reveal";
import { ThemeToggle } from "@/components/patterns/theme-toggle";
import { Button } from "@/components/patterns/button";
import { cn } from "@/lib/utils";
import { googleCallbackURL, nextFromSearch } from "./next-link";

/** The shape the sign-in server actions return (`./actions` `SignInState`). */
export type AuthFormState = { error?: string; message?: string };
export type AuthAction = (prev: AuthFormState, formData: FormData) => Promise<AuthFormState>;

export const LOGIN_TEXT = {
  headline: "One clear path, from proposal to clearance.",
  paragraph: "Students, Advisers, Panel Members and the Coordinator see the same status, the same version and the next step.",
  note: "Accounts are made by the CpE Thesis Coordinator.",
  noToken: "This reset link is not valid. Ask for a new one on the sign-in page.",
  passwordHint: "Use at least 8 characters.",
} as const;

// LOGIN uses the shared 44 px tablet and 36 px laptop control sizes (FR-ACC-01, UX-012, UX-013).
const FORM_CONTENT = "w-full max-w-[300px]";
const INPUT = cn(control.input, "max-w-[300px]");
const BUTTON = "mx-auto h-11 w-full max-w-[300px]";

// The blur at the top and bottom edges of the photo (React Bits GradualBlur), with the settings of the landing page band. On the short stacked band, the two blurs leave the middle of the photo clear.
const PHOTO_BLUR = { height: "min(7rem, 28%)", strength: 2, layers: 6, curve: "bezier", zIndex: 0 } as const;

const feedback = (state: AuthFormState, pending: boolean): FormFeedbackState =>
  pending
    ? { status: "pending" }
    : state.error
      ? { status: "error", message: state.error }
      : state.message
        ? { status: "done", message: state.message }
        : { status: "idle" };

/**
 * The public frame (spec §5.1, option B): the PUP Pylon photo on the brand side (decoration only, aria-hidden, no
 * PUP logo or seal, F1), and the form side with the theme switch (UX-D-01) and the footnote band.
 * The page fits one screen from 640 px of height: `--auth-gap` and the phone photo band shrink on short screens. When the
 * form grows (Forgot password), the page scrolls and the photo stays in place. `split` (globals.css) is the two-column
 * layout: a landscape screen from 768 px, or any screen from 1024 px. An upright tablet stacks, so the photo keeps "PUP".
 */
function AuthFrame({ title, children, className, embedded }: { title: string; children: ReactNode } & Frame) {
  // The lab shows the frame inside its own <main>, so it uses a <div> there.
  const Main = embedded ? "div" : "main";
  return (
    <div className={cn("grid min-h-svh [--auth-gap:clamp(0.5rem,calc(8svh-3rem),1.5rem)] grid-rows-[auto_1fr] bg-background text-foreground split:max-lg:grid-cols-2 split:grid-rows-1 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]", className)}>
      <div data-slot="auth-brand" aria-hidden="true" className={cn("relative h-[clamp(5rem,calc(39.2svh-10.65rem),10rem)] overflow-hidden md:h-72", embedded ? "split:h-auto" : "split:sticky split:top-0 split:h-svh")}>
        <Image
          src={PHOTO_SRC}
          alt=""
          fill
          preload
          fetchPriority="high"
          quality={85}
          // The 4:3 photo fills the height of its column, so it is drawn 134vh wide, more than the column.
          // Each crop keeps all three letters of the Pylon. In the stacked layout it moves right, clear of the logo.
          sizes="(min-width: 1024px) max(70vw, 134vh), (min-width: 768px) and (orientation: landscape) max(50vw, 134vh), 150vw"
          className="object-cover origin-[0%_70%] scale-150 object-[50%_36%] split:scale-100 split:max-lg:object-[46%_50%] lg:portrait:object-[46%_50%] lg:landscape:object-[20%_50%]"
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {/* The shades keep the logo and the white text readable; the blur alone does not darken the photo.
              The headline needs 4.5:1 on the brightest part of the photo under it (tests/e2e/login.spec.ts). */}
          <div className="absolute inset-x-0 top-0 h-32 bg-linear-to-b from-black/45 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-[min(72%,26rem)] bg-linear-to-t from-black/70 via-black/50 via-55% to-transparent" />
          <GradualBlur position="top" {...PHOTO_BLUR} />
          <GradualBlur position="bottom" {...PHOTO_BLUR} />
        </div>
        <div className="absolute inset-0 flex flex-col justify-end p-4 split:justify-between split:p-10">
          {/* The supplied logo is for dark surfaces (F1, UX-D-10). */}
          <BrandMark variant="full" artwork={BRAND_LOGO_REVERSED} className="h-auto w-44 max-w-full md:w-56" />
          <div className="hidden max-w-md text-white [text-shadow:var(--photo-text-shadow)] lg:block">
            <div className="h-1 w-12 rounded-full bg-gold-500" />
            <p className="mt-5 font-serif text-[38px] leading-[1.15] font-semibold">{LOGIN_TEXT.headline}</p>
            <p className="mt-4 text-base leading-6">{LOGIN_TEXT.paragraph}</p>
          </div>
        </div>
      </div>
      <div className="relative flex flex-col">
        <div className="absolute top-4 right-4 sm:right-6">
          <ThemeToggle compact />
        </div>
        <Main id={embedded ? undefined : "main"} className="flex flex-1 items-center justify-center px-4 py-(--auth-gap) sm:px-8">
          <div className="flex w-full max-w-[400px] flex-col gap-(--auth-gap)">
            <h1 className={cn("mx-auto font-serif text-[28px] leading-9 font-semibold split:mb-4", FORM_CONTENT)}>{title}</h1>
            {children}
          </div>
        </Main>
        <FootnoteBand />
      </div>
    </div>
  );
}

export const PHOTO_SRC = "/login/pup-pylon.jpg";

const footLink = "underline underline-offset-2 outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";

/** The note and photo credit on the LOGIN frame, on the plain page ground (FR-ACC-01, FR-ACC-08). */
function FootnoteBand() {
  return (
    <footer className="px-4 pt-[calc(var(--auth-gap)*1.5)] pb-[max(0.75rem,calc(var(--auth-gap)*0.75))] sm:px-8">
      <div className="mx-auto max-w-[400px] text-footnote-fg split:max-w-[300px]">
        <p className="text-[13px] leading-5 font-medium">{LOGIN_TEXT.note}</p>
        <p className="mt-1 text-xs leading-5">
          <Link className={footLink} href="/privacy">
            Privacy notice
          </Link>
        </p>
        <p className="mt-1 text-xs leading-5">
          Photo:{" "}
          <a className={footLink} href="https://commons.wikimedia.org/wiki/File:PUP_Mabini_Campus_pylon_(Anonas_Street,_Santa_Mesa,_Manila;_06-18-2023).jpg">
            PUP Pylon
          </a>{" "}
          by Patrick Roque,{" "}
          <a className={footLink} href="https://creativecommons.org/licenses/by-sa/4.0/">
            CC BY-SA 4.0
          </a>
          , via Wikimedia Commons. Resized.
        </p>
      </div>
    </footer>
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
      <form action={action} onSubmit={() => setSubmitted(true)} className="flex w-full flex-col items-center gap-[min(1rem,var(--auth-gap))]">
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <FormField label="Email address" id="login-email" reserve={false} className={FORM_CONTENT}>
          <input name="email" type="email" autoComplete="email" required className={INPUT} />
        </FormField>
        <FormField label="Password" id="login-password" reserve={false} className={FORM_CONTENT}>
          <input name="password" type="password" autoComplete="current-password" required className={INPUT} />
        </FormField>
        <PendingButton pending={pending} label="Sign in" pendingLabel="Signing in…" className={cn(BUTTON, "split:mt-2")} />
        <div className={FORM_CONTENT}>
          <FormFeedback id="login" state={feedback(shown, pending)} lines={3} />
        </div>
      </form>
      <div className={cn("mx-auto flex items-center gap-3 text-xs text-muted-foreground", FORM_CONTENT)} aria-hidden="true">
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
    <div className={cn("mx-auto flex flex-col gap-2", FORM_CONTENT)}>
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
          <form action={action} className="flex w-full flex-col items-center gap-3 pt-2">
            <FormField label="Email address for the reset link" id="reset-email" reserve={false} className={FORM_CONTENT}>
              <input ref={field} name="email" type="email" autoComplete="email" required className={INPUT} />
            </FormField>
            <PendingButton pending={pending} label="Send reset link" pendingLabel="Sending…" variant="outline" className={BUTTON} />
            <div className={FORM_CONTENT}>
              <FormFeedback id="reset" state={feedback(state, pending)} lines={2} />
            </div>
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
        <form action={action} className="flex w-full flex-col items-center gap-[min(1rem,var(--auth-gap))]">
          <input type="hidden" name="token" value={token} />
          <FormField label="New password" id="reset-password" hint={LOGIN_TEXT.passwordHint} className={FORM_CONTENT}>
            <input name="password" type="password" autoComplete="new-password" minLength={8} required className={INPUT} />
          </FormField>
          <PendingButton pending={pending} label="Save password" pendingLabel="Saving…" className={BUTTON} />
          <div className={FORM_CONTENT}>
            <FormFeedback id="set-password" state={feedback(state, pending)} lines={2} />
          </div>
        </form>
      ) : (
        <FormFeedback id="set-password" state={{ status: "error", message: LOGIN_TEXT.noToken }} lines={2} />
      )}
      <Link
        href="/login"
        className={cn("mx-auto text-sm font-medium text-link underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring", FORM_CONTENT)}
      >
        Back to sign in
      </Link>
    </AuthFrame>
  );
}
