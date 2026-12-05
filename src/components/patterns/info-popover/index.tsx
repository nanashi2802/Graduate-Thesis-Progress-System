"use client";
// Source: Base UI Popover (WAI-ARIA dialog, non-modal). A small "i" button next to a label opens a popover with more
// information: what the item is and how it moves (DESIGN.md §2.1 "Teach at the edges"). A click or Enter opens it;
// Escape or a click outside closes it, and focus returns to the button. It holds text only, never an action.
import { Popover } from "@base-ui/react/popover";
import { Info, X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type InfoPopoverProps = {
  /** The name of the button for a screen reader, for example "About TDW 07, Proposal Defense Endorsement Form". */
  label: string;
  title: string;
  children: ReactNode;
  className?: string;
};

export function InfoPopover({ label, title, children, className }: InfoPopoverProps) {
  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={label}
        className={cn(
          "inline-grid size-6 shrink-0 place-items-center rounded-full align-middle text-muted-foreground transition-colors duration-(--motion-state) hover:bg-muted hover:text-foreground data-[popup-open]:bg-accent data-[popup-open]:text-accent-foreground",
          className,
        )}
      >
        <Info aria-hidden="true" strokeWidth={1.75} className="size-4" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="bottom" align="start" sideOffset={6} collisionPadding={16} className="z-50">
          <Popover.Popup className="w-[min(calc(100vw-2rem),400px)] rounded-panel border border-border bg-popover p-5 text-sm text-popover-foreground shadow-[var(--shadow-popover)] transition-[opacity,transform] duration-(--motion-overlay) data-[ending-style]:translate-y-1 data-[ending-style]:opacity-0 data-[starting-style]:translate-y-1 data-[starting-style]:opacity-0 motion-reduce:transition-none">
            <div className="flex items-start justify-between gap-3">
              <Popover.Title className="text-base font-semibold text-foreground">{title}</Popover.Title>
              <Popover.Close aria-label="Close" className="-mt-1 -mr-2 grid size-8 shrink-0 place-items-center rounded-control text-muted-foreground hover:bg-muted hover:text-foreground">
                <X aria-hidden="true" strokeWidth={1.75} className="size-4" />
              </Popover.Close>
            </div>
            <div className="mt-2 flex flex-col gap-3">{children}</div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
