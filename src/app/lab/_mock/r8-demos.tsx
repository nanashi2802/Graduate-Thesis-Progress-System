"use client";
// Lab only (R8.7, UX-P-08): the sidebar in the app shell below 1024 px, to try a tap on a locked item in the drawer.
import { AppShell } from "@/components/patterns/app-shell";
import { Sidebar } from "@/components/patterns/sidebar";
import { navFor } from "@/components/patterns/sidebar/nav";
import { FACTS } from "./shell-facts";

/** The shell below 1024 px: open the drawer with "Open menu", then tap a locked item. The drawer stays open. */
export function PopoverDrawerDemo() {
  return (
    <div className="w-full overflow-hidden rounded-card border border-border">
      <AppShell
        frame
        brand={<span className="font-serif text-base font-semibold">ThesIsko</span>}
        roleLabel="Student"
        nav={<Sidebar items={navFor("student", FACTS.firstDay)} activeHref="/student/dashboard" label="Student menu" />}
        topBar={null}
      >
        <p className="text-sm text-muted-foreground">Mock content. Below 1024 px, open the menu and tap a locked item.</p>
      </AppShell>
    </div>
  );
}
