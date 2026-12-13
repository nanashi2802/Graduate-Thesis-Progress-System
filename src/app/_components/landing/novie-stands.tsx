/*
 * The nine places where Novie stands on the landing page, in page order (owner, 13 Dec 2026; DESIGN.md §5.7).
 * A `NovieStand` marks each place in the markup: its top edge is the ground. novie-guide.tsx moves Novie between them.
 */
import { cn } from "@/lib/utils";
import type { Pose } from "./novie";

type Stand = {
  id: string;
  rest: Pose;
  hover: Pose;
  /** A pose that answers a click. Without it, Novie hops in place. */
  click?: Pose;
  /** A pose to hold for a moment after the landing. */
  arrive?: Pose;
  /** Novie comes when the stand is this far down the screen. */
  at: number;
};

export const STANDS = [
  { id: "hero", rest: "proud", hover: "proud2", at: 0.72 },
  { id: "curve", rest: "idea", hover: "crouch", at: 0.64 },
  { id: "journey", rest: "presentation", hover: "presentation2", at: 0.64 },
  { id: "roles-title", rest: "standard", hover: "crouch", at: 0.72 },
  { id: "role-card", rest: "proud", hover: "proud2", at: 0.72 },
  { id: "comments", rest: "laptop", hover: "focused", click: "focused2", at: 0.72 },
  { id: "version-history", rest: "presentation2", hover: "presentation", at: 0.72 },
  { id: "result", rest: "think2", hover: "think", arrive: "think", at: 0.72 },
  { id: "footer", rest: "standard", hover: "crouch", at: 0.72 },
] as const satisfies readonly Stand[];

export const standAt = (i: number): Stand => STANDS[i]!;

/** An empty mark in a positioned parent. Novie's feet go to its top edge. */
export function NovieStand({ id, className }: { id: (typeof STANDS)[number]["id"]; className: string }) {
  return <span aria-hidden="true" data-novie-stand={id} className={cn("pointer-events-none absolute size-0", className)} />;
}

export type ScrollView = { top: number; height: number; pageHeight: number; down: boolean };

/** The stand for a scroll position. `grounds` holds the page height of each stand, in page order. */
export function pickStand(current: number, grounds: readonly number[], view: ScrollView): number {
  const last = grounds.length - 1;
  const place = (i: number) => (grounds[i]! - view.top) / view.height;
  if (view.top <= 2) return 0;
  if (view.top + view.height >= view.pageHeight - 2) return last;
  let i = current;
  if (view.down) {
    while (i < last && place(i + 1) <= standAt(i + 1).at) i++;
  } else {
    // The small margin stops Novie from hopping back and forth on a small scroll.
    while (i > 0 && place(i - 1) >= 0.2 && place(i) > standAt(i).at + 0.04) i--;
  }
  return i;
}
