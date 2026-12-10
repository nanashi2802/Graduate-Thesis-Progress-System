"use client";
// The upload of one signed sheet scan (C6, FR-DEF-08). The browser hashes the file and sends it straight to storage
// (NFR-02, NFR-12). The page passes the 2 server actions, so /lab can pass mocks.
import { Popover } from "@base-ui/react/popover";
import { X } from "lucide-react";
import { useRef, useState } from "react";
import { FormFeedback, PendingButton, type FormFeedbackState } from "@/components/patterns/form-feedback";
import { EXT } from "@/server/files/rules";
import type { UploadLink } from "@/server/files/storage";

export type ScanMeta = { sha256: string; size: number; contentType: string };
export type RequestScan = (input: ScanMeta & { entryId: string }) => Promise<{ link?: UploadLink; error?: string }>;
export type ConfirmScan = (input: ScanMeta & { entryId: string; key: string }) => Promise<{ ok?: true; error?: string }>;

// Some browsers give no type for a Word file (Windows with no Office). The extension names it then.
const TYPE_OF = Object.fromEntries(Object.entries(EXT).map(([type, ext]) => [ext, type]));
const typeOf = (file: File) => file.type || TYPE_OF[file.name.split(".").pop()?.toLowerCase() ?? ""] || "";

async function sha256Hex(file: File): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

// Also the C8 Blank forms tab (issue #139): it passes Word types in `accept` and its own labels. `overlay` keeps the
// table rows still: the result shows in a popover under the button, in a portal, so the cell does not clip it. A saved
// result closes after 4 s. Escape or a click outside closes it. Focus stays on the button. A screen reader reads the
// result from a live region that is always in the page, because a region added with its text is often not read.
export function SheetUpload({
  entryId,
  name,
  replace,
  onRequest,
  onConfirm,
  onUploaded,
  accept = "application/pdf,image/jpeg,image/png",
  labels = ["Upload scan", "Replace scan", "Scan saved."],
  overlay = false,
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
  overlay?: boolean;
}) {
  const [state, setState] = useState<FormFeedbackState>({ status: "idle" });
  const input = useRef<HTMLInputElement>(null);
  const anchor = useRef<HTMLSpanElement>(null);
  const busy = state.status === "pending";

  async function onFile(file: File) {
    setState({ status: "pending" });
    const fail = (message: string) => setState({ status: "error", message });
    const meta = { sha256: await sha256Hex(file), size: file.size, contentType: typeOf(file) };
    const req = await onRequest({ ...meta, entryId });
    if (!req.link) return fail(req.error ?? "No upload link.");
    const put = await fetch(req.link.url, { method: "PUT", headers: req.link.headers, body: file }).catch(() => null);
    if (!put || !put.ok) return fail("Storage refused the upload. Try again.");
    const done = await onConfirm({ ...meta, entryId, key: req.link.key });
    if (!done.ok) return fail(done.error ?? "The file check failed.");
    setState({ status: "done", message: labels[2] });
    if (overlay) setTimeout(() => setState((s) => (s.status === "done" ? { status: "idle" } : s)), 4000);
    onUploaded();
  }

  return (
    <form
      className={overlay ? "py-1" : "flex flex-col items-start gap-1 py-1"}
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
      <span ref={anchor} className="inline-flex">
        <PendingButton pending={busy} label={replace ? labels[1] : labels[0]} pendingLabel="Uploading…" variant="outline" size="sm" />
      </span>
      <span className="sr-only">for {name}</span>
      {overlay && (
        <span role="status" className="sr-only">
          {state.status === "error" || state.status === "done" ? state.message : ""}
        </span>
      )}
      {overlay ? (
        <Popover.Root open={state.status === "error" || state.status === "done"} onOpenChange={(open) => !open && setState({ status: "idle" })}>
          <Popover.Portal>
            <Popover.Positioner anchor={anchor} side="bottom" align="end" sideOffset={6} collisionPadding={16} className="z-50">
              <Popover.Popup
                initialFocus={false}
                finalFocus={false}
                className="flex w-72 items-start gap-2 rounded-card border border-border bg-popover p-3 text-popover-foreground shadow-[var(--shadow-popover)] transition-[opacity,transform] duration-(--motion-overlay) data-[ending-style]:translate-y-1 data-[ending-style]:opacity-0 data-[starting-style]:translate-y-1 data-[starting-style]:opacity-0 motion-reduce:transition-none"
              >
                <div className="min-w-0 flex-1" aria-hidden="true">
                  <FormFeedback state={state} id={`sheet-${entryId}`} lines={2} />
                </div>
                <Popover.Close aria-label="Close" className="grid size-8 shrink-0 place-items-center rounded-control text-muted-foreground hover:bg-muted hover:text-foreground">
                  <X aria-hidden="true" strokeWidth={1.75} className="size-4" />
                </Popover.Close>
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      ) : (
        <div className={state.status === "idle" ? "sr-only" : undefined}>
          <FormFeedback state={state} id={`sheet-${entryId}`} lines={2} />
        </div>
      )}
    </form>
  );
}
