"use client";
// Issue #109 (BR-18, NFR-01): an error outside a portal (landing page, sign-in). Same text as the portal pages.
// No stack trace and no digest on the screen.
import { SegmentError } from "@/components/patterns/error";

export default function RootError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto w-full max-w-[72ch] px-4 py-12">
      <SegmentError reset={reset} />
    </main>
  );
}
