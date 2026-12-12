"use client";

/*
 * Novie goes with the reader (owner, 13 Dec 2026; DESIGN.md §5.7, F1). The scroll picks a stand (novie-stands.tsx), and
 * a timed hop takes Novie there, so Novie never stops over text. At rest Novie is fixed to the page, and no code runs.
 * The Novie of the hero card is the first stand: it hides while this one is out, so there is only ever one.
 * Below 1024 px, Novie stays in the card. With reduced motion, Novie stays in the card and does not react.
 */
import { useEffect, useRef } from "react";
import { FEET, loadPoses, Novie, showPose, type Pose } from "./novie";
import { onRevealEnd } from "./reveal-state";
import { pickStand, STANDS, standAt } from "./novie-stands";

const ALL: readonly Pose[] = [
  "standard", "crouch", "jump", "idea", "presentation", "presentation2", "laptop",
  "focused", "focused2", "think", "think2", "proud", "proud2",
];
/** The hero card needs only these. */
const CARD: readonly Pose[] = ["proud", "proud2", "crouch", "jump"];

const TAKE_OFF = 100;
const LAND = 120;
const THINK = 700;
const REACT = 1000;

type Spot = { x: number; y: number; size: number };
type Step = { ms: number; pose: Pose; move?: (u: number) => void };

const mix = (a: number, b: number, u: number) => a + (b - a) * u;

export function NovieGuide() {
  const novieRef = useRef<HTMLDivElement>(null);
  const hitRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const novie = novieRef.current;
    const hit = hitRef.current;
    const page = novie?.parentElement;
    const card = page?.querySelector<HTMLElement>('[data-slot="landing-milestone-mascot"]');
    const marks = STANDS.slice(1).map(({ id }) => page?.querySelector<HTMLElement>(`[data-novie-stand="${id}"]`));
    if (!novie || !hit || !page || !card || marks.some((mark) => !mark)) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const wide = window.matchMedia("(min-width: 1024px)");
    const base = novie.offsetWidth;
    let spots: Spot[] = [];
    let spot: Spot = { x: 0, y: 0, size: base };
    let current = 0;
    let steps: Step[] = [];
    let clock = 0;
    let last = 0;
    let raf = 0;
    let over = false;
    let ready = false;
    let lastY = window.scrollY;

    /** The place in the page without transforms, so a card that still fades in gives its final place. */
    const place = (el: HTMLElement) => {
      let x = 0;
      let y = 0;
      for (let at: HTMLElement | null = el; at && at !== page; at = at.offsetParent as HTMLElement | null) {
        x += at.offsetLeft;
        y += at.offsetTop;
      }
      return { x, y };
    };
    const measure = () => {
      const home = place(card);
      const size = card.offsetWidth;
      spots = [
        { x: home.x + size / 2, y: home.y + size * FEET, size },
        ...marks.map((mark) => ({ ...place(mark!), size: base })),
      ];
    };

    const draw = () => {
      const scale = spot.size / base;
      novie.style.transform = `translate(${spot.x - spot.size / 2}px, ${spot.y - spot.size * FEET}px) scale(${scale})`;
    };
    /** Shows this Novie, or gives the place back to the one in the hero card. */
    const take = (out: boolean) => {
      // The images set their own visibility, so hide them with the opacity.
      novie.style.opacity = out ? "1" : "0";
      card.style.opacity = out ? "0" : "";
    };
    const rest = () => {
      spot = { ...spots[current]! };
      draw();
      showPose(novie, over ? standAt(current).hover : standAt(current).rest);
      take(current > 0 || over);
      hit.style.display = current > 0 ? "block" : "none";
      hit.style.transform = `translate(${spot.x - spot.size * 0.36}px, ${spot.y - spot.size * 0.88}px)`;
    };

    const tick = (now: number) => {
      clock += Math.min(50, Math.max(0, now - last));
      last = now;
      let step = steps[0];
      while (step && clock >= step.ms) {
        step.move?.(1);
        clock -= step.ms;
        steps.shift();
        step = steps[0];
      }
      if (!step) {
        raf = 0;
        rest();
        return;
      }
      step.move?.(clock / step.ms);
      showPose(novie, step.pose);
      draw();
      raf = requestAnimationFrame(tick);
    };
    const play = (next: Step[]) => {
      steps = next;
      clock = 0;
      last = performance.now();
      hit.style.display = "none";
      take(true);
      draw();
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const fly = (from: Spot, to: Spot, ms: number, height: number): Step => ({
      ms,
      pose: "jump",
      move: (u) => {
        spot = { x: mix(from.x, to.x, u), y: mix(from.y, to.y, u) - 4 * height * u * (1 - u), size: mix(from.size, to.size, u) };
      },
    });

    const go = (i: number) => {
      if (i === current) return;
      const inAir = steps[0]?.pose === "jump";
      const to = spots[i]!;
      const from = { ...spot };
      // From far away, start just outside the screen.
      const top = window.scrollY - 20;
      const bottom = window.scrollY + window.innerHeight + 20 + from.size;
      from.y = Math.min(bottom, Math.max(top, from.y));
      const far = from.y !== spot.y;
      const ms = Math.min(600, Math.max(450, 350 + Math.hypot(to.x - from.x, to.y - from.y) * 0.35));
      const { arrive } = standAt(i);
      current = i;
      over = false;
      play([
        ...(inAir || far ? [] : [{ ms: TAKE_OFF, pose: "crouch" } as Step]),
        fly(from, to, ms, far ? 30 : 70),
        { ms: LAND, pose: "crouch" },
        ...(arrive ? [{ ms: THINK, pose: arrive }] : []),
      ]);
    };

    const follow = () => {
      const top = window.scrollY;
      const down = top >= lastY;
      lastY = top;
      if (!ready) return;
      if (still.matches || !wide.matches) {
        if (current > 0) {
          cancelAnimationFrame(raf);
          raf = 0;
          steps = [];
          current = 0;
          over = false;
          rest();
        }
        return;
      }
      go(pickStand(current, spots.map(({ y }) => y), { top, height: window.innerHeight, pageHeight: document.documentElement.scrollHeight, down }));
    };
    const relayout = () => {
      measure();
      // During a hop, the end of the hop puts Novie on the new place.
      if (ready && !raf) rest();
      follow();
    };

    const enter = (event: PointerEvent) => {
      if (!ready || still.matches || raf || event.pointerType !== "mouse") return;
      over = true;
      rest();
    };
    const leave = () => {
      if (!over) return;
      over = false;
      if (!raf) rest();
    };
    const react = () => {
      if (!ready || still.matches || raf) return;
      const { click } = standAt(current);
      const here = { ...spots[current]! };
      spot = { ...here };
      play(
        click
          ? [{ ms: REACT, pose: click }]
          : [{ ms: TAKE_OFF, pose: "crouch" }, fly(here, here, 380, here.size * 0.4), { ms: LAND, pose: "crouch" }],
      );
    };

    const pets = [hit, card];
    for (const pet of pets) {
      pet.addEventListener("pointerenter", enter);
      pet.addEventListener("pointerleave", leave);
      pet.addEventListener("click", react);
    }
    let dead = false;
    let loading = false;
    let revealed = false;
    const load = () => {
      if (!revealed || loading || ready || still.matches) return;
      loading = true;
      // A file that fails leaves Novie in the card.
      loadPoses(novie, wide.matches ? ALL : CARD).then(
        () => {
          if (dead) return;
          ready = true;
          relayout();
        },
        () => {},
      );
    };
    const widen = () => {
      if (still.matches || !wide.matches) return follow();
      // From a narrow to a wide window, the other poses are not there yet.
      ready = false;
      loading = false;
      load();
    };
    const stopWaiting = onRevealEnd(() => {
      revealed = true;
      load();
    });
    const observer = new ResizeObserver(relayout);
    observer.observe(page);
    window.addEventListener("scroll", follow, { passive: true });
    wide.addEventListener("change", widen);
    still.addEventListener("change", widen);

    return () => {
      dead = true;
      stopWaiting();
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("scroll", follow);
      wide.removeEventListener("change", widen);
      still.removeEventListener("change", widen);
      for (const pet of pets) {
        pet.removeEventListener("pointerenter", enter);
        pet.removeEventListener("pointerleave", leave);
        pet.removeEventListener("click", react);
      }
      card.style.opacity = "";
    };
  }, []);

  return (
    <>
      <Novie ref={novieRef} poses={ALL} pose="proud" lazy data-slot="novie-guide" className="novie-guide" />
      <div ref={hitRef} aria-hidden="true" data-slot="novie-hit" className="novie-hit" />
    </>
  );
}
