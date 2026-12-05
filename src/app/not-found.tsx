// Issue #109 (BR-18, NFR-04): the site-wide not-found page. One maroon action, the same layout as AccessDeniedPage.
// `/auth/after-sign-in` sends a signed-in user to their dashboard and everyone else to /login, so no session read here.
import Link from "next/link";
import { Glyph } from "@/components/patterns/glyphs";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <main aria-labelledby="not-found-title" className="mx-auto flex max-w-[56ch] flex-col items-center gap-4 px-4 py-12 text-center sm:py-16">
      <span className="grid size-20 place-items-center rounded-full border border-border bg-muted text-muted-foreground">
        <Glyph name="search" size={30} className="size-10" />
      </span>
      <h1 id="not-found-title" className="font-serif text-[28px] leading-9 font-semibold text-foreground">
        We can&apos;t find this page
      </h1>
      <p className="text-sm text-muted-foreground">The link is wrong, or the page moved. Check the link.</p>
      <div className="flex flex-col items-center gap-3 pt-2">
        {/* No prefetch: the route signs out a session with no account, so a prefetch on view would end it. */}
        <Link href="/auth/after-sign-in" prefetch={false} className={cn(buttonVariants({ variant: "default" }), "px-4")}>
          Go to my dashboard
        </Link>
        <Link href="/" className={buttonVariants({ variant: "link" })}>
          Go to the home page
        </Link>
      </div>
    </main>
  );
}
