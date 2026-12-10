"use client";
// Source: own, the look of `Tabs` (index.tsx). Tabs that are links: each tab is its own route, so the back button and a
// shared link work, and each route loads only its own data. The current tab has aria-current="page" (a nav of links,
// not an ARIA tablist, because a click navigates). First use: Users with Accounts (C9) and Privacy (C11).
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export type RouteTab = { label: string; href: string };

export function RouteTabs({ label, tabs }: { label: string; tabs: RouteTab[] }) {
  const pathname = usePathname();
  // The longest matching href wins, so `/coordinator/users/privacy` marks Privacy, not Accounts.
  const current = tabs
    .filter((t) => pathname === t.href || pathname.startsWith(`${t.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <nav aria-label={label} className="flex flex-wrap gap-1 border-b border-border">
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.href === current ? "page" : undefined}
          className={cn(
            "-mb-px inline-flex min-h-11 shrink-0 items-center border-b-2 border-transparent px-3 text-sm font-medium text-muted-foreground hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:text-foreground",
            "outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring",
          )}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
