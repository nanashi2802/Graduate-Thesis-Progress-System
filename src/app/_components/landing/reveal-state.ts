/*
 * The logo reveal holds the hero with `data-reveal` on <html>: "wait" until React loads,
 * "load" until the images are ready, then "run".
 * `data-reveal-novie` is there while Novie plays in it, until Novie is in the hero card.
 * While `data-reveal` is there, the hero animations are paused at their first frame (landing.css). When it goes, they play.
 */
const KEY = "thesisko-reveal";

/** Runs before the first paint. On the first visit of a session and on each refresh, at the top of
 * the page, and never with reduced motion. The limit
 * is only for a page whose script never loads; hero-reveal.tsx has its own limit for slow images. */
export const REVEAL_SCRIPT = `(function(){try{
var d=document.documentElement;
var n=performance.getEntriesByType("navigation")[0];
if((sessionStorage.getItem("${KEY}")&&!(n&&n.type==="reload"))||location.hash||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
d.dataset.reveal="wait";
setTimeout(function(){if(d.dataset.reveal==="wait")delete d.dataset.reveal},8000);
}catch(e){}})()`;

export function markRevealSeen() {
  try {
    sessionStorage.setItem(KEY, "1");
  } catch {}
}

/** Calls back when the hero may play: now, or when the reveal lets it. */
export function onHeroStart(start: () => void): () => void {
  return onceGone(start, ["data-reveal"]);
}

/** Calls back when Novie is free: now, or when Novie is in the hero card. */
export function onRevealEnd(start: () => void): () => void {
  return onceGone(start, ["data-reveal", "data-reveal-novie"]);
}

function onceGone(start: () => void, names: string[]): () => void {
  const root = document.documentElement;
  const waits = () => names.some((name) => root.hasAttribute(name));
  if (!waits()) {
    start();
    return () => {};
  }
  const observer = new MutationObserver(() => {
    if (waits()) return;
    observer.disconnect();
    start();
  });
  observer.observe(root, { attributeFilter: names });
  return () => observer.disconnect();
}
