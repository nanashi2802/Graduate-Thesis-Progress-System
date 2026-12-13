/*
 * The Page Curve of the brand assets (03-Graphics/page-curve_maroon.png) as the bottom edge of the hero.
 * The path and the dot positions are traced from the 2400 x 840 artwork. The curve is flatter here, so the
 * dots are HTML: they stay round at every width. Four dots, one for each milestone; the last is always gold.
 * On the first visit of a session, the logo reveal draws the curve (hero-reveal.tsx).
 */
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { NovieStand } from "./novie-stands";

const CURVE = "M0 780 H40 Q520 780 1200 508 Q1880 236 2320 96 L2400 71";

// Percent of the artwork: [left, top].
export const DOTS: [left: number, top: number, label: string][] = [
  [24.54, 84.2, "Proposal"],
  [45.58, 65.4, "Pre-Final"],
  [68.46, 39.9, "Final"],
  [96.67, 11.4, "Clearance"],
];

/** Height of the curve at `x`, both in artwork units. */
export function curveY(x: number): number {
  if (x < 40) return 780;
  if (x > 2320) return 96 - (x - 2320) * 0.3125;
  if (x < 1200) {
    const t = (-960 + Math.sqrt(921600 + 800 * (x - 40))) / 400;
    return 780 - 272 * t * t;
  }
  const t = (1360 - Math.sqrt(1849600 - 960 * (x - 1200))) / 480;
  return 508 - 544 * t + 132 * t * t;
}

export function PageCurve() {
  return (
    <div aria-hidden="true" className="page-curve pointer-events-none absolute inset-x-0 bottom-9 h-20 sm:h-28 lg:h-32">
      <div className="absolute inset-x-0 top-[calc(100%-1px)] h-[calc(2.25rem+1px)] bg-white" />
      <svg viewBox="0 0 2400 840" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <path d={`${CURVE} V840 H0 Z`} className="fill-white" />
        <path d={CURVE} vectorEffect="non-scaling-stroke" className="page-curve-line fill-none stroke-maroon-500 stroke-[4] sm:stroke-[6]" />
      </svg>
      {/* On the Pre-Final dot. */}
      <NovieStand id="curve" className="top-[calc(65.4%-0.75rem)] left-[45.58%]" />
      {DOTS.map(([left, top], i) => (
        <span
          key={left}
          style={{ left: `${left}%`, top: `${top}%`, "--i": i } as CSSProperties}
          className={cn(
            "page-curve-dot absolute -translate-x-1/2 -translate-y-1/2 rounded-full",
            i === DOTS.length - 1
              ? "size-5 bg-[#f4b41a] sm:size-8"
              : "size-4 border-[3px] border-maroon-500 bg-white sm:size-6 sm:border-[5px]",
          )}
        />
      ))}
      {DOTS.map(([left, top, label], i) => (
        <span
          key={label}
          style={{ left: i === DOTS.length - 1 ? undefined : `${left}%`, top: `${top}%` }}
          className={cn(
            "page-curve-label absolute text-[13px] leading-none font-semibold whitespace-nowrap text-neutral-600",
            i === DOTS.length - 1 ? "right-3 mt-4 sm:mt-6" : "mt-3.5 -translate-x-1/2 sm:mt-5",
          )}
        >
          {label}
        </span>
      ))}
    </div>
  );
}
