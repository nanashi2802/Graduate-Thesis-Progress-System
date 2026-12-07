// Source: own (BR-17, DESIGN.md §8.5). A flag warns and never blocks, and never looks like a block (F2).
// It sits near the record it concerns. The action next to it stays enabled.
// Compact (Coordinator rows): a glyph in the row. The text shows on hover and focus, and a screen reader reads it.
// The tooltip is in a portal, because a table cell clips anything that sticks out of it (owner, 5 Dec 2026).
import { Tooltip } from "@base-ui/react/tooltip";
import type { ReactNode } from "react";
import { Glyph } from "@/components/patterns/glyphs";
import { cn } from "@/lib/utils";

export type FlagProps = { children: ReactNode; compact?: boolean; className?: string };

export function Flag({ children, compact = false, className }: FlagProps) {
  if (compact) {
    return (
      <Tooltip.Root>
        <Tooltip.Trigger
          delay={150}
          render={
            <span
              data-slot="flag"
              role="note"
              tabIndex={0}
              className={cn(
                "inline-flex size-6 items-center justify-center rounded-control text-tone-pending-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring",
                className,
              )}
            />
          }
        >
          <Glyph name="flag" size={16} />
          <span className="sr-only">{children}</span>
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Positioner side="bottom" align="start" sideOffset={4} className="z-50">
            <Tooltip.Popup
              aria-hidden="true"
              className="max-w-64 rounded-control border border-tone-pending-line bg-popover px-2 py-1 text-[0.8rem] text-popover-foreground shadow-popover transition-opacity duration-(--motion-overlay) data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none"
            >
              {children}
            </Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      </Tooltip.Root>
    );
  }
  return (
    <div
      data-slot="flag"
      role="note"
      className={cn("flex w-fit items-start gap-2 text-sm text-tone-pending-fg", className)}
    >
      <Glyph name="flag" size={16} className="mt-0.5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}
