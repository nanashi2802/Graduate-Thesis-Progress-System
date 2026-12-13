"use client";

/** A script that runs while the HTML loads. React must not see a runnable script when it renders on the client
 * (node_modules/next/dist/docs/01-app/02-guides/preventing-flash-before-hydration.md). */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
