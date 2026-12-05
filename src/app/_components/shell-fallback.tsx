// The shell while its data loads (R7a.8, GitHub issue #85, UX-D-15). `RoleGate` shows `RoleShellFallback` while it
// checks the role; `RoleShell` shows `ShellTopBarFallback` while the user name, the notifications and the preferences
// load, and the sidebar items with no facts while the facts load. No data and no server import here.
// Issue #93: `RoleShellFallback` runs before the role check, so it names no portal and no menu item.
import { BrandMark } from "@/components/patterns/brand-mark";
import { Block, PageLoadingBlocks } from "@/components/patterns/loading";
import { Glyph } from "@/components/patterns/glyphs";
import { NO_FACTS, navFor, type NavRole } from "@/components/patterns/sidebar/nav";
import { ThemeToggle } from "@/components/patterns/theme-toggle";

export const ROLE_LABEL: Record<NavRole, string> = { student: "Student", adviser: "Adviser", panel_member: "Panel Member", coordinator: "Coordinator" };

/**
 * The sidebar items of the role before the facts arrive: the same names and glyphs, in the same order (G3), muted
 * and not yet links. No item claims a lock state it may not have, so nothing flips from locked to open when the
 * facts arrive. It reads no URL, so it can be part of the static prerender.
 */
export function SidebarFallback({ role }: { role: NavRole }) {
  return (
    <nav aria-label={`${ROLE_LABEL[role]} menu`} aria-busy="true" className="flex-1 py-3">
      <ul className="flex flex-col gap-0.5">
        {navFor(role, NO_FACTS).map((item) => (
          <li key={item.label}>
            <span className="flex h-11 items-center gap-3 border-l-[3px] border-transparent px-4 text-sm text-muted-foreground">
              <Glyph name={item.glyph} size={20} />
              <span>{item.label}</span>
            </span>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** The theme switch at once, and two blocks of the bell and user menu size. No count shows before the data. */
export function ShellTopBarFallback() {
  return (
    <>
      <ThemeToggle compact />
      <span aria-busy="true" className="flex items-center gap-1 sm:gap-2">
        <span className="sr-only">Loading the notifications and the user menu</span>
        <Block className="size-9 rounded-control" />
        <Block className="h-9 w-24 rounded-control max-sm:w-9" />
      </span>
    </>
  );
}

/**
 * The whole shell with a loading content region, while the role check runs. With Cache Components this fallback is
 * part of the static prerender, so it reads no URL and no data: the same frame as `AppShell` (skip link, masthead
 * rule, 56 px top bar, 240 px sidebar from 1024 px), with no drawer button. The sidebar rows are neutral blocks:
 * `role` gives their count only, so nothing moves when the real sidebar arrives (UX-D-15).
 */
export function RoleShellFallback({ role }: { role: NavRole }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <a
        href="#main"
        className="sr-only z-50 rounded-control bg-card px-4 py-2 text-sm font-semibold text-link outline-none focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Skip to content
      </a>
      <div aria-hidden="true" className="h-[3px] bg-primary" />
      <header className="flex h-14 items-center gap-3 border-b border-border bg-card px-4 sm:px-6">
        <BrandMark variant="text" />
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <ShellTopBarFallback />
        </div>
      </header>
      <div className="flex flex-1">
        <aside className="hidden w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
          <ul className="flex flex-1 flex-col gap-0.5 py-3">
            {navFor(role, NO_FACTS).map((item) => (
              <li key={item.label} className="flex h-11 items-center gap-3 border-l-[3px] border-transparent px-4">
                <Block className="size-5" />
                <Block className="h-3 w-28" />
              </li>
            ))}
          </ul>
        </aside>
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 outline-none">
          <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6">
            <PageLoadingBlocks kind="queue" />
          </div>
        </main>
      </div>
    </div>
  );
}
