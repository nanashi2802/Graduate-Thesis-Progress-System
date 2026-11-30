// Source: own (issue #94, option A; FR-ACC-02, BR-18, NFR-01). The page for each refusal of a signed-in user:
// another role, a deactivated account, a sign-in with no account. The text is the same for each refusal. It names
// no role, no owner and no reason that tells which portal the page belongs to (OWASP A01:2025). The page is not the
// control: every read and write keeps its server check (NFR-01).
// One graphic from the glyph set (no PUP logo or seal, F1). One maroon action only (G1).
import Link from "next/link";
import { Glyph } from "@/components/patterns/glyphs";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const ACCESS_DENIED_TEXT = {
  title: "You can't open this page",
  body: "Your account does not give access to this page. Check the link.",
  /** BR-18: the reason that "Go to my dashboard" is missing. */
  noHome: "This sign-in has no dashboard. To get access, ask the Coordinator.",
} as const;

export type AccessDeniedPageProps = {
  /** The home page of the user's own role. `null` for a deactivated account or a sign-in with no account. */
  homeHref: string | null;
  /** Signs out, then opens /login. Leave it out in /lab. */
  signOutAction?: () => Promise<void>;
};

export function AccessDeniedPage({ homeHref, signOutAction }: AccessDeniedPageProps) {
  return (
    <section data-slot="access-denied" aria-labelledby="access-denied-title" className="mx-auto flex max-w-[56ch] flex-col items-center gap-4 py-12 text-center sm:py-16">
      <span className="grid size-20 place-items-center rounded-full border border-border bg-muted text-muted-foreground">
        <Glyph name="lock" size={30} className="size-10" />
      </span>
      <h1 id="access-denied-title" className="font-serif text-[28px] leading-9 font-semibold text-foreground">
        {ACCESS_DENIED_TEXT.title}
      </h1>
      <p className="text-sm text-muted-foreground">{ACCESS_DENIED_TEXT.body}</p>
      {homeHref === null ? <p className="text-sm text-foreground">{ACCESS_DENIED_TEXT.noHome}</p> : null}
      <div className="flex flex-col items-center gap-3 pt-2">
        {homeHref !== null ? (
          <Link href={homeHref} data-variant="default" className={cn(buttonVariants({ variant: "default" }), "px-4")}>
            Go to my dashboard
          </Link>
        ) : null}
        <form action={signOutAction}>
          <button type="submit" data-variant="link" className={buttonVariants({ variant: "link" })}>
            Sign in with another account
          </button>
        </form>
      </div>
    </section>
  );
}
