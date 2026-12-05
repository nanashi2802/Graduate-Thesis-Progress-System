"use client";
// The scan viewer of C4, C6 and C7 (D-18, design/screens/C4.md "Scan", FR-DOC-06). It asks for a signed read link, then
// shows a PDF in the page viewer, or a JPEG or PNG in an <img>, under the same bar: the file name and zoom only.
// A load error stays inside the viewer. "Try again" asks for a new signed link (as `pdf-pane.tsx`).
// `load` is the server action (`scanUrlAction`). /lab passes a mock.
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { ScanLink } from "@/app/_lib/scan-actions";
import { nextZoom, ScanBar } from "@/components/patterns/pdf-viewer/scan-bar";
import { PdfErrorBoundary, PdfLoadError, SCAN_LOAD_ERROR } from "@/components/pdf-load-error";
import type { ScanTarget } from "@/server/data/documents";

const PdfViewer = dynamic(() => import("@/components/patterns/pdf-viewer"), {
  ssr: false,
  loading: () => <p className="text-sm text-muted-foreground">Loading the viewer…</p>,
});

const NEXT_STEP = "If it still does not load, ask for a new upload of the scan.";

type ContentProps = { url: string; mimeType: string; fileName: string; onRetry: () => void; /** A "Try again" already ran. */ retried: boolean };

function ScanImage({ url, fileName, onRetry, retried }: Omit<ContentProps, "mimeType">) {
  const [zoom, setZoom] = useState(100);
  const [failed, setFailed] = useState(false);
  if (failed) return <PdfLoadError title={SCAN_LOAD_ERROR} onRetry={onRetry} nextStep={NEXT_STEP} retried={retried} />;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <ScanBar fileName={fileName} zoom={zoom} onZoom={(dir) => setZoom((z) => nextZoom(z, dir))} />
      <div
        tabIndex={0}
        aria-label="Scan page"
        className="h-[min(80vh,1000px)] min-w-0 overflow-auto rounded-control bg-muted p-2 outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {/* A signed link of 300 s: next/image cannot cache it. UX-D-01: the paper stays light in the dark theme. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={fileName} style={{ width: `${zoom}%` }} className="mx-auto max-w-none bg-white shadow-[var(--shadow-popover)]" onError={() => setFailed(true)} />
      </div>
    </div>
  );
}

export function ScanContent({ url, mimeType, ...rest }: ContentProps) {
  // A new link remounts the viewer, so a retry clears an earlier failure.
  if (mimeType.startsWith("image/")) return <ScanImage key={url} url={url} {...rest} />;
  return (
    <PdfErrorBoundary key={url} title={SCAN_LOAD_ERROR} onRetry={rest.onRetry} nextStep={NEXT_STEP} retried={rest.retried}>
      <PdfViewer url={url} fileName={rest.fileName} onRetry={rest.onRetry} nextStep={NEXT_STEP} retried={rest.retried} />
    </PdfErrorBoundary>
  );
}

export function ScanPane({ target, fileName, load }: { target: ScanTarget; fileName: string; load: (target: ScanTarget) => Promise<ScanLink> }) {
  const [attempt, setAttempt] = useState(0);
  const key = "documentFileId" in target ? target.documentFileId : target.evaluationEntryId;
  const [state, setState] = useState<(ScanLink & { key: string; attempt: number }) | null>(null);
  useEffect(() => {
    let live = true;
    const id = "documentFileId" in target ? { documentFileId: key } : { evaluationEntryId: key };
    void load(id).then((res) => {
      if (live) setState({ key, attempt, ...res });
    });
    return () => {
      live = false;
    };
    // `target` is a new object on each render, and a server action prop can be a new function after a refresh: only the
    // id and the attempt say when to ask again, so a refresh does not reload the scan.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);
  const retry = () => setAttempt((n) => n + 1);
  if (!state || state.key !== key || state.attempt !== attempt) return <p className="text-sm text-muted-foreground">Opening the file…</p>;
  if (!state.url || !state.mimeType)
    return <PdfLoadError title={state.error ?? SCAN_LOAD_ERROR} onRetry={retry} nextStep={NEXT_STEP} retried={attempt > 0} />;
  return <ScanContent url={state.url} mimeType={state.mimeType} fileName={fileName} onRetry={retry} retried={attempt > 0} />;
}
