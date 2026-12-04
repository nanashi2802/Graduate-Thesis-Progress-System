"use client";
// Source: own (R7d.12, design/screens/C4.md): the bar of a scan, with the file name and zoom only. It is apart from the
// page viewer, so the image path of the scan viewer (D-18) does not load pdf.js, which cannot run on the server.

/** The zoom steps of the scan bar, in percent of the fit width (R7d.12, design/screens/C4.md). */
export const ZOOM_STEPS = [50, 75, 100, 125, 150, 200] as const;
export function nextZoom(zoom: number, dir: 1 | -1): number {
  const next = dir === 1 ? ZOOM_STEPS.find((z) => z > zoom) : [...ZOOM_STEPS].reverse().find((z) => z < zoom);
  return next ?? zoom;
}

const ZOOM_BUTTON =
  "flex size-11 items-center justify-center rounded-control border border-border bg-card text-base text-foreground outline-none hover:bg-muted focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-not-allowed aria-disabled:opacity-50 lg:size-8";

/** The bar of a scan: only the file name and zoom. An end button stays focusable, with `aria-disabled`. */
export function ScanBar({ fileName, zoom, onZoom }: { fileName: string; zoom: number; onZoom: (dir: 1 | -1) => void }) {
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

