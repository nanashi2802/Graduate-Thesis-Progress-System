"use client";
// Source: WAI-ARIA APG tabs (manual activation), the tab look of `workspace` and `thread-feed` (Task R5.4, R5.6).
// Decision R7a-b A (UX-P-07a): one small pattern for the S3 History tab and the S4 Consultations and Defense date tabs.
// The arrow keys move and wrap, Home and End jump (`nextTab`). Only the selected tab is in the tab order. A hidden
// panel stays in the DOM, so its forms keep what the user typed.
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { nextTab } from "@/lib/tabs";
import { cn } from "@/lib/utils";

export type TabItem = {
  id: string;
  label: string;
  /** A count in mono after the label, for example the open items. */
  count?: number;
  panel: ReactNode;
};

export type TabsProps = {
  /** The accessible name of the tab list. */
  label: string;
  tabs: TabItem[];
  defaultTab?: string;
  className?: string;
};

const FOCUS = "outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";

export function Tabs({ label, tabs, defaultTab, className }: TabsProps) {
  if (tabs.length === 0) throw new Error("Tabs: give at least one tab.");
  const base = useId();
  const [selected, setSelected] = useState(tabs.some((t) => t.id === defaultTab) ? defaultTab! : tabs[0]!.id);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    const n = nextTab(e.key, i, tabs.length);
    if (n === null) return;
    e.preventDefault();
    setSelected(tabs[n]!.id);
    refs.current[n]?.focus();
  };
  return (
    <div data-slot="tabs" className={cn("flex min-w-0 flex-col gap-6", className)}>
      <div role="tablist" aria-label={label} className="flex flex-wrap gap-1 border-b border-border">
        {tabs.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${base}-tab-${t.id}`}
            aria-selected={selected === t.id}
            aria-controls={`${base}-panel-${t.id}`}
            tabIndex={selected === t.id ? 0 : -1}
            onClick={() => setSelected(t.id)}
            onKeyDown={(e) => onKey(e, i)}
            className={cn(
              "-mb-px inline-flex min-h-11 shrink-0 items-center gap-2 border-b-2 border-transparent px-3 text-sm font-medium text-muted-foreground hover:text-foreground aria-selected:border-primary aria-selected:text-foreground",
              FOCUS,
            )}
          >
            {t.label}
            {t.count !== undefined ? <span className="font-mono text-[0.8rem] text-muted-foreground tabular-nums">{t.count}</span> : null}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div
          key={t.id}
          role="tabpanel"
          id={`${base}-panel-${t.id}`}
          aria-labelledby={`${base}-tab-${t.id}`}
          hidden={selected !== t.id}
          className="flex min-w-0 flex-col gap-6"
        >
          {t.panel}
        </div>
      ))}
    </div>
  );
}
