// The LOGIN and reset shell (R7d, option B, spec §5.1): the clear campus photo on the brand side, the form side on
// the page surface, and the footnote band. The brand side is decoration only (aria-hidden). No PUP logo or seal (F1).
import Image from "next/image";
import type { ReactNode } from "react";
import { LOGIN_TEXT } from "@/app/(auth)/login/messages";
import { BrandMark } from "@/components/patterns/brand-mark";
import { ThemeToggle } from "@/components/patterns/theme-toggle";
import { cn } from "@/lib/utils";

export const PHOTO_SRC = "/login/pup-main-building-vivid.jpg";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-svh grid-rows-[auto_1fr] md:grid-cols-[2fr_3fr] md:grid-rows-1 lg:grid-cols-2">
      <div data-slot="auth-brand" aria-hidden="true" className="relative h-40 overflow-hidden md:h-auto">
        <Image src={PHOTO_SRC} alt="" fill priority sizes="(min-width: 768px) 200vh, 100vw" className="object-cover object-[58%_50%]" />
        <div className="absolute inset-0 flex flex-col justify-end p-5 md:justify-between md:p-10">
          <Shade className="self-start">
            <BrandMark variant="full" descriptor className="*:text-white!" />
          </Shade>
          <Shade className="hidden max-w-md text-white lg:block">
            <div className="h-1 w-12 rounded-full bg-gold-500" />
            <p className="mt-5 font-serif text-[38px] leading-[1.15] font-semibold">{LOGIN_TEXT.headline}</p>
            <p className="mt-4 text-base leading-6">{LOGIN_TEXT.paragraph}</p>
          </Shade>
        </div>
      </div>
      <div className="relative flex flex-col bg-background">
        <div className="h-[3px] bg-primary" />
        <div className="absolute top-4 right-4 sm:right-6">
          <ThemeToggle compact />
        </div>
        <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-8">
          <div className="w-full max-w-[400px]">{children}</div>
        </main>
        <FootnoteBand />
      </div>
    </div>
  );
}

/** A soft, blurred shade behind one text block (it covers the whole block, so each letter gets 4.5:1) on the photo (spec §5.1a). The photo itself keeps no overlay. */
function Shade({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "relative isolate [text-shadow:var(--photo-text-shadow)] before:absolute before:-inset-12 before:-z-10 before:rounded-[64px] before:bg-(--photo-shade) before:blur-[24px]",
        className,
      )}
    >
      {children}
    </div>
  );
}

const link = "underline underline-offset-2 outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";

/** The footnotes on a maroon wash with the landing page's triangle lattice (spec §5.1b). */
function FootnoteBand() {
  return (
    <footer className="relative overflow-hidden bg-linear-to-b from-transparent via-footnote-mid to-footnote-ground px-4 pt-16 pb-6 sm:px-8">
      <svg aria-hidden="true" className="absolute inset-0 size-full [mask-image:linear-gradient(to_top,black,transparent)]">
        <defs>
          <pattern id="footnote-lattice" width="40" height="69.28" patternUnits="userSpaceOnUse">
            <path d="M0 0H40M0 34.64H40M0 0L40 69.28M40 0L0 69.28" fill="none" stroke="var(--footnote-line)" strokeWidth="1" />
            <g fill="var(--footnote-node)">
              <circle cx="0" cy="0" r="1.5" />
              <circle cx="40" cy="0" r="1.5" />
              <circle cx="20" cy="34.64" r="1.5" />
              <circle cx="0" cy="69.28" r="1.5" />
              <circle cx="40" cy="69.28" r="1.5" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#footnote-lattice)" />
      </svg>
      <div className="relative mx-auto max-w-[400px] text-footnote-fg">
        <p className="text-[13px] leading-5 font-medium">{LOGIN_TEXT.note}</p>
        <p className="mt-1 text-xs leading-5">
          Photo:{" "}
          <a className={link} href="https://commons.wikimedia.org/wiki/File:PUP_Mabini_Campus,_NLEX_Connector,_Teresa_drone_(Santa_Mesa,_Manila;_01-05-2026).jpg">
            PUP Mabini Campus
          </a>{" "}
          by Patrick Roque,{" "}
          <a className={link} href="https://creativecommons.org/licenses/by-sa/4.0/">
            CC BY-SA 4.0
          </a>
          , via Wikimedia Commons. Cropped and colour-edited.
        </p>
      </div>
    </footer>
  );
}
