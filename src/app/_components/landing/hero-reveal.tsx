"use client";

/*
 * Logo reveal on the first visit of a session and on each refresh (owner, 12 Dec 2026; DESIGN.md §5.7, F1). Novie hops along the Page
 * Curve, the book of the logo opens, the gold dot of Clearance lands as its head, and the logo moves to the header.
 * Then the hero plays its own animations (`onHeroStart`), and Novie leaps into the thesis journey card.
 * Where the curve is below the fold (phones, short windows), the hops are left out and Novie drops into the card.
 * Each hop has a crouch on the dot and a jump in the air. At Clearance, Novie has the idea while the book opens.
 * A scroll, click, key press or resize ends it at once. Novie only hops and scales: no tilt, stretch or recolor.
 */
import { useEffect, useRef } from "react";
import { BRAND_LOGO_REVERSED } from "@/components/patterns/brand-mark";
import { FEET, loadPoses, Novie, showPose, type Pose } from "./novie";
import { curveY, DOTS } from "./page-curve";
import { drawBook, mix } from "./reveal-book";
import { markRevealSeen } from "./reveal-state";

/** Novie fills 64% of the width of the box. */
const HALF_WIDTH = 0.32;
const OUT = "cubic-bezier(0.2, 0, 0, 1)";
/** The jump, and the crouch between two jumps. Shorter, and the two poses look like one. */
const HOP = 400;
const REST = 240;
const FIRST = 150;
const land = (i: number) => FIRST + (i + 1) * HOP + i * REST;

// The steps, in ms.
const TILE = land(3) - 130;
const OPEN = TILE + 280;
const TURN = OPEN + 300;
const FLY = TURN + 520;
const HIT = FLY + 520;
const NAME = HIT + 80;
const SETTLE = NAME + 950;
const HERO = SETTLE + 600; // the hero plays from here
const LEAP = HERO + 780;
const IN_CARD = LEAP + 480;
const END = IN_CARD + 120;

function poseAt(t: number): Pose {
  for (let i = 0; i < 4; i++) {
    if (t < land(i)) return "jump";
    if (t < land(i) + REST) return "crouch";
  }
  if (t < LEAP - REST) return "think2";
  if (t < LEAP) return "crouch";
  return t < IN_CARD ? "jump" : "crouch";
}

const SKIP_EVENTS = ["wheel", "touchmove", "pointerdown", "keydown", "resize"] as const;
const MODIFIERS = ["Control", "Shift", "Alt", "Meta"];
/** How long the images may take before the hero plays without the reveal. */
const LOAD_LIMIT = 4000;
/** The longest step of the clock in one frame. After a stutter, the reveal goes on from where it was. */
const MAX_STEP = 50;

export function HeroReveal() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    const root = rootRef.current;
    const hero = root?.parentElement;
    const brand = document.querySelector<HTMLElement>('.landing > header [data-slot="brand-mark"]');
    const curve = hero?.querySelector<HTMLElement>(".page-curve");
    const slot = hero?.querySelector<HTMLElement>('[data-slot="landing-milestone-mascot"]');
    if (!html.dataset.reveal || !root || !hero) return;
    if (!brand || !curve || !slot || window.scrollY > 40) {
      delete html.dataset.reveal;
      return;
    }

    const part = <T extends Element = HTMLElement>(name: string) => root.querySelector<T>(`[data-part="${name}"]`)!;
    const novie = part("novie");
    const book = part<SVGSVGElement>("book");
    // All parts run on one clock (`tick`): the animations stay paused and take their time from it. So a slow
    // frame cannot pull the logo, Novie and the book apart.
    const animations: { animation: Animation; from: number }[] = [];
    const width = window.innerWidth;
    let clock = 0;
    let raf = 0;
    let limit = 0;
    let dead = false;

    const add = (el: Element, frames: Keyframe[], delay: number, duration: number, easing = "linear", fill: FillMode = "both") => {
      const animation = el.animate(frames, { delay, duration, easing, fill });
      animation.pause();
      animation.currentTime = 0;
      animations.push({ animation, from: clock });
    };

    const finish = () => {
      if (dead) return;
      dead = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(limit);
      animations.forEach(({ animation }) => animation.cancel());
      root.style.display = "";
      slot.style.opacity = "";
      SKIP_EVENTS.forEach((name) => window.removeEventListener(name, skip));
      delete html.dataset.reveal;
      delete html.dataset.revealNovie;
    };

    const skip = (event: Event) => {
      // A key that is still down from a page refresh, and the address bar of a phone, must not end it.
      if (event instanceof KeyboardEvent && (event.repeat || MODIFIERS.includes(event.key))) return;
      if (event.type === "resize" && window.innerWidth === width) return;
      // The reader has seen enough: no reveal on the next visit of the session.
      markRevealSeen();
      finish();
    };

    const box = (el: Element) => {
      const a = el.getBoundingClientRect();
      const b = hero.getBoundingClientRect();
      return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
    };

    const run = () => {
      if (dead) return;
      // The reader is already below the hero (the scroll bar sends no event of the list).
      if (window.scrollY > 40) return finish();
      window.clearTimeout(limit);
      html.dataset.reveal = "run";
      html.dataset.revealNovie = "";
      markRevealSeen();
      root.style.display = "block";
      slot.style.opacity = "0";
      curve.dataset.drawn = "";

      const W = hero.clientWidth;
      const line = box(curve.querySelector("svg")!);
      const hops = W >= 1024 && line.y + line.h <= window.innerHeight;
      const offset = hops ? 0 : TILE - 60;
      const at = (ms: number) => ms - offset;
      const nw = novie.offsetWidth;
      const nh = novie.offsetHeight;
      const onCurve = (x: number) => line.y + (curveY((x / W) * 2400) / 840) * line.h;
      const feet = (x: number, y: number, scale = 1) => `translate(${x - (nw / 2) * scale}px, ${y - nh * FEET * scale}px) scale(${scale})`;

      // 1. The curve and the hops
      let stand: [number, number] = [0, 0];
      const dots = DOTS.map(([left, top]): [number, number] => [(left / 100) * W, line.y + (top / 100) * line.h]);
      if (hops) {
        add(curve.querySelector(".page-curve-line")!, [{ clipPath: "inset(-20px 100% -20px 0)" }, { clipPath: "inset(-20px 0 -20px 0)" }], 0, land(3));
        curve.querySelectorAll(".page-curve-dot").forEach((dot, i) => {
          add(dot, [{ scale: 0.25, opacity: 0 }, { scale: 1, opacity: 1 }], land(i) - HOP, 250, OUT);
          add(dot, [{ boxShadow: "0 0 0 0 rgb(244 180 26 / 0.8)" }, { boxShadow: "0 0 0 18px rgb(244 180 26 / 0)" }], land(i), 500, "ease-out");
        });
        curve.querySelectorAll(".page-curve-label").forEach((label, i) => add(label, [{ opacity: 0 }, { opacity: 1 }], land(i), 300, OUT));

        const stops: [number, number][] = [
          [-nw, onCurve(0) - 8],
          ...dots.map(([x, y], i): [number, number] => {
            const inside = Math.min(x, W - nw * HALF_WIDTH - 8);
            return [inside, Math.min(onCurve(inside), y + 6) - (i === 3 ? 14 : 10)];
          }),
        ];
        const frames: Keyframe[] = [{ offset: 0, transform: feet(...stops[0]!) }];
        for (let i = 0; i < 4; i++) {
          const [ax, ay] = stops[i]!;
          const [bx, by] = stops[i + 1]!;
          for (let j = 0; j <= 14; j++) {
            const u = j / 14;
            frames.push({
              offset: Math.min(1, (land(i) - HOP + u * HOP) / land(3)),
              transform: feet(mix(ax, bx, u), mix(ay, by, u) - 4 * nh * 0.5 * u * (1 - u)),
            });
          }
        }
        add(novie, frames, 0, land(3));
        add(novie, [{ translate: "0 0" }, { translate: "0 -16px", offset: 0.4 }, { translate: "0 0" }], HIT, 380, "ease-in-out");
        stand = stops[4]!;
      } else {
        novie.style.opacity = "0";
      }

      // 2. The logo: the tile and the book large, then the whole logo, then the header
      const logo = part("logo");
      const L = logo.offsetWidth;
      const LH = logo.offsetHeight;
      const target = box(brand);
      const middle = hops ? (target.y + target.h + line.y) / 2 + 8 : Math.min(window.innerHeight * 0.44, 340);
      const size = Math.min(250, W * 0.56, (middle - target.y - target.h) * 2 - 24);
      const zoom = size / (LH * 0.862);
      const zx = W / 2 - ((L * 232) / 1604) * zoom;
      const zy = middle - (LH / 2) * zoom;
      const centre = `translate(${(W - L) / 2}px, ${middle - LH / 2}px) scale(1)`;
      add(logo, [{ transform: `translate(${zx}px, ${zy}px) scale(${zoom})` }, { transform: centre }], at(NAME), 450, OUT);
      add(logo, [{ transform: centre }, { transform: `translate(${target.x}px, ${target.y}px) scale(${target.w / L})` }], at(SETTLE), 600, OUT, "forwards");
      add(part("dim"), [{ opacity: hops ? 0.2 : 0.6 }, { opacity: 0.76 }], at(TILE), 400, "ease-out");
      add(part("dim"), [{ opacity: 0.76 }, { opacity: 0 }], at(SETTLE), 600, "ease-out", "forwards");
      add(part("tile"), [{ opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1 }], at(TILE), 350, OUT);
      add(book, [{ opacity: 0 }, { opacity: 1 }], at(TILE + 120), 300, OUT);
      add(part("name"), [{ opacity: 0 }, { opacity: 1 }], at(NAME + 120), 300, "ease-out");
      add(part("full"), [{ opacity: 0 }, { opacity: 1 }], at(NAME + 500), 1);

      // 3. The gold dot: from Clearance (or from above) to the head of the logo
      const fly = part("fly");
      const [fx, fy] = hops ? dots[3]! : [W * 0.8, -20];
      const tx = zx + ((L * 232) / 1604) * zoom;
      const ty = zy + ((LH * 140) / 464) * zoom;
      const grow = (((L * 80) / 1604) * zoom) / 32;
      add(
        fly,
        Array.from({ length: 25 }, (_, j) => {
          const r = j / 24;
          const u = r * r * (3 - 2 * r);
          return { transform: `translate(${mix(fx, tx, u)}px, ${mix(fy, ty, u) - 4 * Math.min(66, ty * 0.4) * u * (1 - u)}px) scale(${mix(1, grow, u)})` };
        }),
        at(FLY),
        HIT - FLY,
      );
      add(fly, [{ opacity: 1 }, { opacity: 1 }], at(FLY), HIT - FLY, "linear", "none");
      add(part("head"), [{ opacity: 0 }, { opacity: 1 }], at(HIT), 1);
      add(part("head"), [{ scale: 1 }, { scale: 1.22, offset: 0.35 }, { scale: 1 }], at(HIT), 320, "ease-out");

      // 4. The leap into the card. The card is measured late, when it is in its place.
      const leap = () => {
        const to = box(slot);
        const row = slot.closest(".hj-status");
        const rise = row ? new DOMMatrix(getComputedStyle(row).transform).m42 : 0;
        const end: [number, number] = [to.x + to.w / 2, to.y + to.h * FEET - rise];
        const scale = to.h / nh;
        const start: [number, number] = hops ? stand : [end[0] - 70, end[1] - 190];
        const height = hops ? 90 : 20;
        add(
          novie,
          Array.from({ length: 19 }, (_, j) => {
            const u = j / 18;
            return {
              opacity: hops ? 1 : Math.min(1, u * 4),
              transform: feet(mix(start[0], end[0], u), mix(start[1], end[1], u) - 4 * height * u * (1 - u), mix(1, scale, u)),
            };
          }),
          0,
          IN_CARD - LEAP,
        );
      };

      let last = performance.now();
      let released = false;
      let leapt = false;
      const tick = (now: number) => {
        clock += Math.min(MAX_STEP, Math.max(0, now - last));
        last = now;
        const t = clock + offset;
        showPose(novie, poseAt(t));
        if (t < NAME + 600) drawBook(book, t - OPEN, t - TURN);
        if (!released && t >= HERO) {
          released = true;
          part("logo").style.display = "none";
          delete html.dataset.reveal;
        }
        if (!leapt && t >= LEAP) {
          leapt = true;
          leap();
        }
        animations.forEach(({ animation, from }) => {
          animation.currentTime = clock - from;
        });
        if (t >= END) return finish();
        raf = requestAnimationFrame(tick);
      };
      drawBook(book, -1, -1);
      raf = requestAnimationFrame(tick);
    };

    html.dataset.reveal = "load";
    // From here, not from the start of the play: the reader can also skip while the images load.
    SKIP_EVENTS.forEach((name) => window.addEventListener(name, skip, { passive: true }));
    limit = window.setTimeout(finish, LOAD_LIMIT);
    Promise.all([loadPoses(novie), part<HTMLImageElement>("full").decode(), document.fonts.ready]).then(run, finish);

    return () => {
      // Strict mode mounts twice: keep the hold when nothing ran yet, so the second mount can start.
      window.clearTimeout(limit);
      if (html.dataset.reveal === "load") {
        dead = true;
        SKIP_EVENTS.forEach((name) => window.removeEventListener(name, skip));
      } else finish();
    };
  }, []);

  /* eslint-disable @next/next/no-img-element -- the same official logo file as the header, in parts. */
  return (
    <div ref={rootRef} aria-hidden="true" className="hero-reveal">
      <div data-part="dim" />
      <Novie data-part="novie" poses={["jump", "crouch", "think2"]} pose="jump" />
      <div data-part="logo">
        <div data-part="tile" />
        <svg data-part="book" viewBox="0 0 1604 464" />
        <div data-part="head" />
        <img data-part="name" src={BRAND_LOGO_REVERSED.src} alt="" />
        <img data-part="full" src={BRAND_LOGO_REVERSED.src} alt="" />
      </div>
      <div data-part="fly" />
    </div>
  );
  /* eslint-enable @next/next/no-img-element */
}
