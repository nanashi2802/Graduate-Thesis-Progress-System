/*
 * The book of the logo reveal, drawn frame by frame. The open book is traced from the official reversed logo
 * (1604 x 464), and the official file replaces it when the name fades in. The last page turns with its reading
 * lines on it, and the right page under it has its own.
 */
type Point = [number, number];
type Leaf = (p: number, v: number) => Point;

const PAGES = 3;
const MAROON = [128, 0, 0];
const PAPER = [250, 232, 232];
const LINES: [Point, Point, Point][] = [0, 32].map((y) => [
  [136, 240 + y],
  [175, 230 + y],
  [204, 246 + y],
]);

export const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const ease = (value: number) => {
  const u = Math.max(0, Math.min(1, value));
  return u * u * u * (u * (6 * u - 15) + 10);
};
const rgb = (a: number[], b: number[], u: number) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i]!, u))).join(" ")})`;
const pathOf = (points: Point[]) => `M${points.map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L")}`;

/** A leaf hangs on the spine: turn 0 lies on the right, 1 on the left. `open` bends the flat closed book into pages. */
function leaf(turn: number, open: number, pad = 0): Leaf {
  const f = Math.cos(turn * Math.PI);
  const k = Math.sin(turn * Math.PI);
  return (p, v) => {
    const q = 1 - p;
    const x = 2 * q * p * 48 + p * p * (118 + pad);
    const top = mix(206 - pad, q * q * 220 + 2 * q * p * 189 + p * p * 206 - pad, open) - k * (34 * p + 30 * q * p);
    const bottom = mix(326 + pad, q * q * 340 + 2 * q * p * 303 + p * p * 324 + pad, open) + k * (16 * p - 30 * q * p);
    return [232 + 6 * f + x * f, mix(top, bottom, v)];
  };
}

function outline(at: Leaf, p0 = 0, p1 = 1, v0 = 0, v1 = 1) {
  const points: Point[] = [];
  for (let i = 0; i <= 12; i++) points.push(at(mix(p0, p1, i / 12), v0));
  for (let i = 12; i >= 0; i--) points.push(at(mix(p0, p1, i / 12), v1));
  return `${pathOf(points)}Z`;
}

/** The reading lines of the left page as [p, v] on its leaf, so they bend with the page. */
const FLAT = leaf(1, 1);
const ON_PAGE: Point[][] = LINES.map(([a, b, c]) =>
  Array.from({ length: 9 }, (_, i) => {
    const u = i / 8;
    const [x, y] = [0, 1].map((n) => (1 - u) ** 2 * a[n]! + 2 * u * (1 - u) * b[n]! + u * u * c[n]!) as Point;
    const p = (-96 + Math.sqrt(9216 + 88 * (226 - x))) / 44;
    const top = FLAT(p, 0)[1];
    return [p, (y - top) / (FLAT(p, 1)[1] - top)];
  }),
);

/** `sinceOpen` and `sinceTurn`: ms since the cover starts to open and since the first page starts to turn. */
export function drawBook(svg: SVGSVGElement, sinceOpen: number, sinceTurn: number) {
  const open = ease(sinceOpen / 520);
  const turns = Array.from({ length: PAGES }, (_, i) => ease((sinceTurn - i * 120) / 540));
  const parts: string[] = [];
  const line = (d: string) => parts.push(`<path d="${d}" fill="none" stroke="#9c3838" stroke-width="9" stroke-linecap="round"/>`);

  parts.push(`<path d="${outline(leaf(0, open))}" fill="#800000"/>`);
  if (open === 1) {
    for (const [a, b, c] of LINES) line(`M${464 - a[0]} ${a[1]}Q${464 - b[0]} ${b[1]} ${464 - c[0]} ${c[1]}`);
  }
  // On the right, the next leaf to turn lies on top. On the left, the last one that turned does.
  [open, ...turns]
    .map((turn, i) => ({ turn, cover: i === 0, z: turn < 0.5 ? -i : i }))
    .sort((a, b) => a.z - b.z)
    .forEach(({ turn, cover }) => {
      const k = Math.sin(turn * Math.PI);
      const at = leaf(turn, open, cover ? 7 * (1 - open) : 0);
      const fill = cover ? rgb([86, 0, 0], [120, 20, 20], k) : rgb(MAROON, PAPER, Math.min(1, k * 1.15));
      parts.push(
        `<path d="${outline(at)}" fill="${fill}" stroke="${cover ? "#560000" : "#800000"}" stroke-width="${((cover ? 9 : 4) * k).toFixed(2)}"/>`,
      );
      if (cover && turn < 0.5) parts.push(`<path d="${outline(at, 0.2, 0.86, 0.12, 0.88)}" fill="none" stroke="#f4b41a" stroke-width="4"/>`);
    });
  const last = turns[PAGES - 1]!;
  if (last > 0.5) {
    const at = leaf(last, 1);
    for (const points of ON_PAGE) line(pathOf(points.map(([p, v]) => at(p, v))));
  }
  // The closed book sits in the middle of the tile. It moves over as the cover opens.
  svg.innerHTML = `<g transform="translate(${(-65 * (1 - open)).toFixed(1)} 0)">${parts.join("")}</g>`;
}
