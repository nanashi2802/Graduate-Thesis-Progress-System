"use client";
// Task R7d.6 (design/screens/LOGIN.md, issue #89, FR-ACC-01, FR-ACC-08, D-23, UX-D-01, UX-X-04 per R7d-g A).
// LOGIN and `/login/reset` on the shared patterns: FormField, FormFeedback, PendingButton, Reveal. LOGIN is the public
// brand surface (DESIGN.md G4): the masthead rule and the full brand mark. The actions come in as props, so the lab
// shows the same view with mock actions. Each sign-in error and each reset result shows in one way: the form's
// FormFeedback slot (issue #88: an error from the address shows there too). No self sign-up (FR-ACC-04).
import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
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

export type PhotoTreatment = "gradient" | "blur";

const PHOTO_TREATMENTS: Record<PhotoTreatment, { top: string; bottom: string }> = {
  gradient: {
    top: "bg-linear-to-b from-black/45 to-transparent",
    bottom: "bg-linear-to-t from-black/70 via-black/25 to-transparent",
  },
  blur: {
    top: "bg-black/10 backdrop-blur-[3px] [mask-image:linear-gradient(to_bottom,black,transparent)]",
    bottom: "bg-black/15 backdrop-blur-[5px] [mask-image:linear-gradient(to_top,black,transparent)]",
  },
};

const feedback = (state: AuthFormState, pending: boolean): FormFeedbackState =>
  pending
    ? { status: "pending" }
    : state.error
      ? { status: "error", message: state.error }
      : state.message
        ? { status: "done", message: state.message }
        : { status: "idle" };

/**
 * The public frame (spec §5.1, option B): the clear campus photo on the brand side (decoration only, aria-hidden, no
 * PUP logo or seal, F1), and the form side with the 3 px masthead rule, the theme switch (UX-D-01) and the footnote band.
 */
function AuthFrame({ title, children, className, embedded, photoTreatment = "gradient" }: { title: string; children: ReactNode } & Frame) {
  // The lab shows the frame inside its own <main>, so it uses a <div> there.
  const Main = embedded ? "div" : "main";
  return (
    <div className={cn("grid min-h-svh grid-rows-[auto_1fr] bg-background text-foreground md:grid-cols-[2fr_3fr] md:grid-rows-1 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]", className)}>
      <div data-slot="auth-brand" data-photo-treatment={photoTreatment} aria-hidden="true" className="relative h-40 overflow-hidden md:h-auto">
        <Image
          src={PHOTO_SRC}
          alt=""
          fill
          preload
          fetchPriority="high"
          quality={85}
          sizes="(min-width: 1024px) 70vw, (min-width: 768px) 40vw, 100vw"
          className="object-cover object-[58%_50%]"
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className={cn("absolute inset-x-0 top-0 h-32", PHOTO_TREATMENTS[photoTreatment].top)} />
          <div className={cn("absolute inset-x-0 bottom-0 h-[min(58%,22rem)]", PHOTO_TREATMENTS[photoTreatment].bottom)} />
        </div>
        <div className="absolute inset-0 flex flex-col justify-end p-5 md:justify-between md:p-10">
          {/* The supplied logo is for dark surfaces (F1, UX-D-10). */}
          <BrandMark variant="full" artwork={BRAND_LOGO_REVERSED} className="h-auto w-56 max-w-full" />
          <Shade treatment={photoTreatment} className="hidden max-w-md text-white lg:block">
            <div className="h-1 w-12 rounded-full bg-gold-500" />
            <p className="mt-5 font-serif text-[38px] leading-[1.15] font-semibold">{LOGIN_TEXT.headline}</p>
            <p className="mt-4 text-base leading-6">{LOGIN_TEXT.paragraph}</p>
          </Shade>
        </div>
      </div>
      <div className="relative flex flex-col">
        <div aria-hidden="true" className="h-[3px] bg-primary" />
        <div className="absolute top-4 right-4 sm:right-6">
          <ThemeToggle compact />
        </div>
        <Main id={embedded ? undefined : "main"} className="flex flex-1 items-center justify-center px-4 py-12 sm:px-8">
          <div className="flex w-full max-w-[400px] flex-col gap-6">
            <h1 className="font-serif text-[28px] leading-9 font-semibold">{title}</h1>
            {children}
          </div>
        </Main>
        <FootnoteBand />
      </div>
    </div>
  );
}

export const PHOTO_SRC = "/login/pup-main-building-vivid.jpg";

/** The blur choice adds a soft shade behind the copy. Each choice also shapes the photo edges. */
function Shade({ children, className, treatment }: { children: ReactNode; className?: string; treatment: PhotoTreatment }) {
  return (
    <div
      className={cn(
        "relative isolate [text-shadow:var(--photo-text-shadow)]",
        treatment === "blur" && "before:absolute before:-inset-12 before:-z-10 before:rounded-[64px] before:bg-(--photo-shade) before:blur-[24px]",
        className,
      )}
    >
      {children}
    </div>
  );
}

const footLink = "underline underline-offset-2 outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";

/** The note and the photo credit on a maroon wash with the landing page's triangle lattice (spec §5.1b). */
function FootnoteBand() {
  const pattern = useId();
  return (
    <footer className="relative overflow-hidden bg-linear-to-b from-transparent via-footnote-mid to-footnote-ground px-4 pt-16 pb-6 sm:px-8">
      <svg aria-hidden="true" className="absolute inset-0 size-full [mask-image:linear-gradient(to_top,black,transparent)]">
        <defs>
          <pattern id={pattern} width="40" height="69.28" patternUnits="userSpaceOnUse">
            <path data-slot="auth-footnote-pattern" d="M0 0H40M0 34.64H40M0 0L40 69.28M40 0L0 69.28" fill="none" stroke="var(--footnote-line)" strokeWidth="1" />
            <g fill="var(--footnote-node)">
              <circle cx="0" cy="0" r="1.5" />
              <circle cx="40" cy="0" r="1.5" />
              <circle cx="20" cy="34.64" r="1.5" />
              <circle cx="0" cy="69.28" r="1.5" />
              <circle cx="40" cy="69.28" r="1.5" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${pattern})`} />
      </svg>
      <div className="relative mx-auto max-w-[400px] text-footnote-fg">
        <p className="text-[13px] leading-5 font-medium">{LOGIN_TEXT.note}</p>
        <p className="mt-1 text-xs leading-5">
          <Link className={footLink} href="/privacy">
            Privacy notice
          </Link>
        </p>
        <p className="mt-1 text-xs leading-5">
          Photo:{" "}
          <a className={footLink} href="https://commons.wikimedia.org/wiki/File:PUP_Mabini_Campus,_NLEX_Connector,_Teresa_drone_(Santa_Mesa,_Manila;_01-05-2026).jpg">
            PUP Mabini Campus
          </a>{" "}
          by Patrick Roque,{" "}
          <a className={footLink} href="https://creativecommons.org/licenses/by-sa/4.0/">
            CC BY-SA 4.0
          </a>
          , via Wikimedia Commons. Cropped and colour-edited.
        </p>
      </div>
    </footer>
  );
}

/** `className` sets the frame height; `embedded` is for the lab only. */
type Frame = { className?: string; embedded?: boolean; photoTreatment?: PhotoTreatment };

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
      <form action={action} onSubmit={() => setSubmitted(true)} className="flex w-full flex-col items-center gap-4">
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <FormField label="Email address" id="login-email" reserve={false} className={FORM_CONTENT}>
          <input name="email" type="email" autoComplete="email" required className={INPUT} />
        </FormField>
        <FormField label="Password" id="login-password" reserve={false} className={FORM_CONTENT}>
          <input name="password" type="password" autoComplete="current-password" required className={INPUT} />
        </FormField>
        <PendingButton pending={pending} label="Sign in" pendingLabel="Signing in…" className={BUTTON} />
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
        <form action={action} className="flex w-full flex-col items-center gap-4">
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
