"use client";
// Issue #109 (BR-18, NFR-01): an error in the root layout. It replaces the layout, so it has its own <html> and <body>.
// No stack trace and no digest on the screen.
import { SegmentError } from "@/components/patterns/error";
import "./globals.css";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body className="bg-background font-sans text-foreground antialiased">
        <main className="mx-auto w-full max-w-[72ch] px-4 py-12">
          <SegmentError reset={reset} />
        </main>
      </body>
    </html>
  );
}
