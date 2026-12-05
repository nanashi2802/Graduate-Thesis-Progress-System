"use client";
// Source: own (DESIGN.md §6.1 motion, D-10 timings). UX-P-07a feedback (owner, 28 Nov 2026): a form that a button
// opens grows into place, and shrinks away when it closes, so the section around it does not jump.
// CSS cannot animate to `height: auto` in every browser, so this uses `motion/react` (DESIGN.md §6.1: CSS first,
// motion/react where CSS cannot). Reduced motion: the change is instant. A form that is open on the first render
// does not animate (no motion on page load).
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

/** 200 ms: between `--motion-overlay` (160 ms) and `--motion-drawer` (280 ms). The same value as `--motion-reveal`. */
export const REVEAL_S = 0.2;

export function Reveal({ open, children, className }: { open: boolean; children?: ReactNode; className?: string }) {
  const reduce = useReducedMotion() ?? false;
  const duration = reduce ? 0 : REVEAL_S;
  return (
    <AnimatePresence initial={false}>
      {open ? (
        <motion.div
          key="reveal"
          data-slot="reveal"
          className={className ? `-m-1 overflow-hidden ${className}` : "-m-1 overflow-hidden"}
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration, ease: [0.2, 0, 0, 1] }}
        >
          {/* 4 px of room inside the clip, so the focus ring of a field is not cut (DESIGN.md §10). */}
          <div className="p-1">{children}</div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
