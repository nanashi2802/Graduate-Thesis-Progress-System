"use client";
// Lab only (R8.7, UX-P-08): the sidebar in the app shell below 1024 px, to try a tap on a locked item in the drawer.
// R8.9 (§14): the `reveal` pattern had no /lab page; RevealDemo shows it on /lab/motion.
import { useState } from "react";
import { AppShell } from "@/components/patterns/app-shell";
import { Sidebar } from "@/components/patterns/sidebar";
import { navFor } from "@/components/patterns/sidebar/nav";
import { Button } from "@/components/patterns/button";
import { Reveal } from "@/components/patterns/reveal";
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

/** `reveal` (UX-P-07a): the form grows into place in 200 ms and shrinks on close. Reduced motion: at once. */
export function RevealDemo() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <Button variant="secondary" size="sm" className="self-start" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? "Close the form" : "Edit title"}
      </Button>
      <Reveal open={open}>
        <div className="rounded-card border border-border bg-card p-4 text-sm">A form opens here. The section below moves down smoothly.</div>
      </Reveal>
      <p className="text-sm text-muted-foreground">The next section.</p>
    </div>
  );
}
