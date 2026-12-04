"use client";
// Source: own, on react-pdf (DESIGN.md §7.4 `pdf-viewer`, §8.6), PRD §11.3 rule 2, DFD T5, UX-009, UX-040, UX-D-01,
// BR-07, ADR-009, D-26, Task R5.5. Screens: S2, A2, P2, C4, SV. Moved from src/components/pdf-viewer.tsx (re-export there).
// The viewer loads only the pages in view by range requests. A thread page number (FR-REV-04, D-26) moves the viewer.
// A number past the end goes to the last page.
// react-pdf throws load errors to the nearest error boundary by default (suspense). That took down the whole
// workspace (UX-009). So suspense is off, and Document and Page show the error in place (Round H).
// R5.5: Page Up and Page Down move one page, Home and End go to the first and the last page, while the page region
// has focus. The locked banner sits across the top when the manuscript is locked (§8.6, BR-07). Before the page count
// is known, the count line says the PDF is opening: never "Page 1 of 0" (UX-040). The page fits the column width.
// No pin or highlight (ADR-009): the text and annotation layers stay off.
// UX-P-07a feedback (owner, 28 Nov 2026): the pages scroll in one region, because a manuscript can have 60 or more
// pages. Only the current page and 2 pages on each side render; a light placeholder of the same height holds the
// place of each other page, so the scroll bar is true. The keys move one page at a time. The count line follows the
// scroll. The page height comes from the first page and holds for every page (manuscripts use one page size).
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { Glyph } from "@/components/patterns/glyphs";
import { PdfLoadError } from "@/components/pdf-load-error";

pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

// No streaming and no background fetch: pdf.js asks only for the byte ranges it needs.
const options = { disableAutoFetch: true, disableStream: true, rangeChunkSize: 65536 };

// Before the PDF loads, `pages` is 0 and only the lower bound applies.
const clamp = (n: number, pages: number) => Math.min(Math.max(1, n), pages || n);

/** The page after a key in the page region, or null for any other key (and before the page count is known). */
export function pageAfterKey(key: string, page: number, pages: number): number | null {
  if (pages <= 0) return null;
  switch (key) {
    case "PageDown":
      return Math.min(page + 1, pages);
    case "PageUp":
      return Math.max(page - 1, 1);
    case "Home":
      return 1;
    case "End":
      return pages;
    default:
      return null;
  }
}

/** The count line. UX-040: no "Page 1 of 0" while the PDF opens. */
export const pageLabel = (page: number, pages: number) => (pages > 0 ? `Page ${page} of ${pages}` : "Opening the PDF…");

/** The scroll position where a page starts. */
export const scrollTopOf = (page: number, pageHeight: number, gap: number) => (page - 1) * (pageHeight + gap);

/** The current page at a scroll position: the page under a point half a page below the top of the region. */
export function pageAtScroll(scrollTop: number, pageHeight: number, gap: number, pages: number): number {
  if (pages <= 0 || pageHeight <= 0) return 1;
  return clamp(Math.floor((scrollTop + pageHeight / 2) / (pageHeight + gap)) + 1, pages);
}

/** The current page of a scroll region. At the bottom it is the last page: the last pages never reach the top. */
export function pageInRegion(el: { scrollTop: number; clientHeight: number; scrollHeight: number }, pageHeight: number, gap: number, pages: number): number {
  if (pages > 0 && el.scrollTop + el.clientHeight >= el.scrollHeight - 2) return pages;
  return pageAtScroll(el.scrollTop, pageHeight, gap, pages);
}

/** The pages that render: the current page and 2 on each side. The other pages are placeholders. */
export function pagesToRender(current: number, pages: number, buffer = 2): number[] {
  const out: number[] = [];
  for (let n = Math.max(1, current - buffer); n <= Math.min(pages, current + buffer); n++) out.push(n);
  return out;
}

const MAX_WIDTH = 800;
const START_WIDTH = 480;
const GAP = 16;
/** A4 height over width, until the first page gives its own ratio. */
const START_RATIO = 1.414;

/** The zoom steps of the scan bar, in percent of the fit width (R7d.12, design/screens/C4.md). */
export const ZOOM_STEPS = [50, 75, 100, 125, 150, 200] as const;
export function nextZoom(zoom: number, dir: 1 | -1): number {
  const next = dir === 1 ? ZOOM_STEPS.find((z) => z > zoom) : [...ZOOM_STEPS].reverse().find((z) => z < zoom);
  return next ?? zoom;
}

const ZOOM_BUTTON =
  "flex size-11 items-center justify-center rounded-control border border-border bg-card text-base text-foreground outline-none hover:bg-muted focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-not-allowed aria-disabled:opacity-50 lg:size-8";

/** The bar of a scan: only the file name and zoom. An end button stays focusable, with `aria-disabled`. */
function ScanBar({ fileName, zoom, onZoom }: { fileName: string; zoom: number; onZoom: (dir: 1 | -1) => void }) {
  return (
    <div data-slot="scan-bar" className="flex items-center justify-between gap-3">
      <span title={fileName} className="min-w-0 truncate font-mono text-[0.8rem] text-text-secondary">
        {fileName}
      </span>
      <div className="flex shrink-0 items-center gap-2">
        <button type="button" aria-label="Zoom out" aria-disabled={zoom === ZOOM_STEPS[0] || undefined} onClick={() => onZoom(-1)} className={ZOOM_BUTTON}>
          −
        </button>
        <span aria-live="polite" className="w-12 text-center font-mono text-[0.8rem] tabular-nums text-foreground">
          {zoom}%
        </span>
        <button type="button" aria-label="Zoom in" aria-disabled={zoom === ZOOM_STEPS[ZOOM_STEPS.length - 1] || undefined} onClick={() => onZoom(1)} className={ZOOM_BUTTON}>
          +
        </button>
      </div>
    </div>
  );
}

export type PdfViewerProps = {
  /** A scan (R7d.12): show the bar with this file name and zoom. Leave it out for a manuscript. */
  fileName?: string;
  url: string;
  page?: number;
  onRetry: () => void;
  /** The locked banner text (§8.6): "Locked at Gate 1b on Mon 4 Jan 2027. Unlocks when the defense closes." */
  locked?: string;
  /** UX-P-05 (approved): the role's next step, shown under the error after a failed "Try again" (`pdfNextStep`). */
  nextStep?: string;
  /** A "Try again" already ran for this file. */
  retried?: boolean;
};

export default function PdfViewer({ url, page: target, onRetry, locked, nextStep, retried = false, fileName }: PdfViewerProps) {
  const error = <PdfLoadError onRetry={onRetry} nextStep={nextStep} retried={retried} />;
  const [pages, setPages] = useState(0);
  const [page, setPage] = useState(target ? clamp(target, 0) : 1);
  const [fitWidth, setWidth] = useState(START_WIDTH);
  const [zoom, setZoom] = useState(100);
  const width = Math.round((fitWidth * zoom) / 100);
  const [ratio, setRatio] = useState(START_RATIO);
  // A file that did not load shows only the error with "Try again": no count line under it.
  const [failed, setFailed] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const height = Math.round(width * ratio);

  // The page to scroll to: set by a key or by a new target page, applied to the scroll region after the render.
  const [jump, setJump] = useState<{ page: number } | null>(target ? { page: clamp(target, 0) } : null);
  const scrollTo = (n: number) => {
    setPage(n);
    setJump({ page: n });
  };
  // Follow a new target page ("p. 14", D-26), and again when the page count and the page height are known.
  const [seen, setSeen] = useState({ target, pages, height });
  if (seen.target !== target || seen.pages !== pages || seen.height !== height) {
    setSeen({ target, pages, height });
    if (target && pages > 0) scrollTo(clamp(target, pages));
  }
  useEffect(() => {
    const el = frame.current;
    if (el && jump) el.scrollTop = scrollTopOf(jump.page, height, GAP);
  }, [jump, height]);
  // The pages fit the column, up to 800 px.
  useLayoutEffect(() => {
    const el = frame.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.floor(entry?.contentRect.width ?? START_WIDTH);
      if (w > 0) setWidth(Math.min(w, MAX_WIDTH));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const next = pageAfterKey(e.key, page, pages);
    if (next === null) return;
    e.preventDefault();
    scrollTo(next);
  };
  const shown = new Set(pagesToRender(page, pages));
  return (
    <div data-slot="pdf-viewer" className="flex min-w-0 flex-col gap-3">
      {locked ? (
        <div data-slot="locked-banner" role="note" className="flex items-start gap-2 rounded-control border border-tone-locked-line bg-tone-locked-bg px-3 py-2 text-sm text-tone-locked-fg">
          <Glyph name="lock" size={16} className="mt-0.5 shrink-0" />
          <span>{locked}</span>
        </div>
      ) : null}
      {fileName ? <ScanBar fileName={fileName} zoom={zoom} onZoom={(dir) => setZoom((z) => nextZoom(z, dir))} /> : null}
      <div
        ref={frame}
        data-slot="pdf-page"
        tabIndex={0}
        aria-label={fileName ? "Scan page" : "Manuscript page"}
        aria-keyshortcuts="PageUp PageDown Home End"
        onKeyDown={onKey}
        onScroll={(e) => setPage(pageInRegion(e.currentTarget, height, GAP, pages))}
        className="h-[min(80vh,1000px)] min-w-0 overflow-y-auto rounded-control bg-muted p-2 outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <Document file={url} options={options} suspense={false} error={error} loading={<p className="text-sm text-muted-foreground">{pageLabel(1, 0)}</p>} onLoadError={() => setFailed(true)} onLoadSuccess={(pdf) => setPages(pdf.numPages)}>
          <div className="mx-auto flex w-fit min-w-full flex-col items-center" style={{ gap: GAP }}>
            {Array.from({ length: pages || 1 }, (_, i) => i + 1).map((n) =>
              pages === 0 || shown.has(n) ? (
                // A later page range can fail too, for example after the signed link expires (300 s).
                // UX-D-01: the PDF page stays light in the dark theme. `bg-white` is the one allowed exception.
                <Page
                  key={n}
                  className="w-fit bg-white shadow-[var(--shadow-popover)]"
                  pageNumber={pages === 0 ? page : n}
                  width={width}
                  suspense={false}
                  error={error}
                  renderTextLayer={false}
                  renderAnnotationLayer={false}
                  onLoadSuccess={n === 1 ? (p: { originalWidth: number; originalHeight: number }) => p.originalWidth > 0 && setRatio(p.originalHeight / p.originalWidth) : undefined}
                />
              ) : (
                <div key={n} aria-hidden="true" data-slot="pdf-placeholder" className="bg-white shadow-[var(--shadow-popover)]" style={{ width, height }} />
              ),
            )}
          </div>
        </Document>
      </div>
      {/* The count line shows once the page count is known: no "Page 1 of 0" (UX-040), none under a load error. */}
      <p hidden={failed || pages === 0 || undefined} data-testid="page-count" aria-live="polite" className="font-mono text-sm text-foreground tabular-nums">
        {pageLabel(page, pages)}
      </p>
    </div>
  );
}
