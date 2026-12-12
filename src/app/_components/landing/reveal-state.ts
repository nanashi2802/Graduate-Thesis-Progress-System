/*
 * The logo reveal holds the hero with `data-reveal` on <html>: "wait" until React loads,
 * "load" until the images are ready, then "run".
 * While it is there, the hero animations are paused at their first frame (landing.css). When it goes, they play.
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

/** Calls back when the hero may play: now, or when the reveal ends. */
export function onHeroStart(start: () => void): () => void {
  const root = document.documentElement;
  if (!root.dataset.reveal) {
    start();
    return () => {};
  }
  const observer = new MutationObserver(() => {
    if (root.dataset.reveal) return;
    observer.disconnect();
    start();
  });
  observer.observe(root, { attributeFilter: ["data-reveal"] });
  return () => observer.disconnect();
}
