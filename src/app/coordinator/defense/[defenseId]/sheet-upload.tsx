"use client";
// The upload of one signed sheet scan (C6, FR-DEF-08). The browser hashes the file and sends it straight to storage
// (NFR-02, NFR-12). The page passes the 2 server actions, so /lab can pass mocks.
import { useRef, useState } from "react";
import { FormFeedback, PendingButton, type FormFeedbackState } from "@/components/patterns/form-feedback";
import type { UploadLink } from "@/server/files/storage";

export type ScanMeta = { sha256: string; size: number; contentType: string };
export type RequestScan = (input: ScanMeta & { entryId: string }) => Promise<{ link?: UploadLink; error?: string }>;
export type ConfirmScan = (input: ScanMeta & { entryId: string; key: string }) => Promise<{ ok?: true; error?: string }>;

async function sha256Hex(file: File): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

// Also the C8 Blank forms tab (issue #139): it passes Word types in `accept` and its own labels.
export function SheetUpload({
  entryId,
  name,
  replace,
  onRequest,
  onConfirm,
  onUploaded,
  accept = "application/pdf,image/jpeg,image/png",
  labels = ["Upload scan", "Replace scan", "Scan saved."],
}: {
  entryId: string;
  name: string;
  replace: boolean;
  onRequest: RequestScan;
  onConfirm: ConfirmScan;
  onUploaded: () => void;
  accept?: string;
  /** [upload, replace, saved] */
  labels?: readonly [string, string, string];
}) {
  const [state, setState] = useState<FormFeedbackState>({ status: "idle" });
  const input = useRef<HTMLInputElement>(null);
  const busy = state.status === "pending";

  async function onFile(file: File) {
    setState({ status: "pending" });
    const fail = (message: string) => setState({ status: "error", message });
    const meta = { sha256: await sha256Hex(file), size: file.size, contentType: file.type };
    const req = await onRequest({ ...meta, entryId });
    if (!req.link) return fail(req.error ?? "No upload link.");
    const put = await fetch(req.link.url, { method: "PUT", headers: req.link.headers, body: file }).catch(() => null);
    if (!put || !put.ok) return fail("Storage refused the upload. Try again.");
    const done = await onConfirm({ ...meta, entryId, key: req.link.key });
    if (!done.ok) return fail(done.error ?? "The file check failed.");
    setState({ status: "done", message: labels[2] });
    onUploaded();
  }

  return (
    <form
      className="flex flex-col items-start gap-1 py-1"
      onSubmit={(e) => {
        e.preventDefault();
        if (!busy) input.current?.click();
      }}
    >
      <input
        ref={input}
        type="file"
        accept={accept}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        disabled={busy}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void onFile(file);
        }}
      />
      <PendingButton pending={busy} label={replace ? labels[1] : labels[0]} pendingLabel="Uploading…" variant="outline" size="sm" />
      <span className="sr-only">for {name}</span>
      <div className={state.status === "idle" ? "sr-only" : undefined}>
        <FormFeedback state={state} id={`sheet-${entryId}`} lines={2} />
      </div>
    </form>
  );
}
