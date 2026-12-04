// Source: own, from the A3 advisee chips (R7b-e A). design/screens/C1.md, C2.md, C9.md, C10.md: filter chips above a
// table. Each chip is a link that sets one query value, so the filter survives a reload and the back button.
// The current chip is neutral (G1: maroon is only for the one action to do now) and has aria-current="page".
// 44 px below 1024 px, 36 px at laptop (DESIGN.md §10 targets).
import Link from "next/link";
import { cn } from "@/lib/utils";

export type FilterChip = { label: string; href: string; current: boolean; count?: number };

const CHIP =
  "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring lg:min-h-9";
const ON = "border-foreground bg-muted font-semibold text-foreground";
const OFF = "border-border bg-card text-foreground hover:bg-muted";

export function FilterChips({ label, chips, className }: { label: string; chips: readonly FilterChip[]; className?: string }) {
  return (
    <nav aria-label={label} data-slot="filter-chips" className={className}>
      <ul className="flex flex-wrap gap-2">
        {chips.map((c) => (
          <li key={c.label}>
            <Link href={c.href as never} aria-current={c.current ? "page" : undefined} className={cn(CHIP, c.current ? ON : OFF)}>
              {c.label}
              {c.count !== undefined ? <span className="font-mono text-[0.8rem] text-muted-foreground tabular-nums">{c.count}</span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
