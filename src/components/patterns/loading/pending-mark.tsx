"use client";
// The wait mark of a link whose navigation changes only the query (`?commit=`, `?thesis=`, issue #85): `loading.tsx`
// does not show again then. Put it inside a `<Link>` that has `relative`. It is absolute, so nothing moves.
import { useLinkStatus } from "next/link";
import { cn } from "@/lib/utils";
import { Spinner } from ".";

export function PendingMark({ className = "top-1 right-1" }: { className?: string }) {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return (
    <span role="status" data-slot="pending-mark" className={cn("pointer-events-none absolute", className)}>
      <Spinner />
      <span className="sr-only">Loading</span>
    </span>
  );
}
