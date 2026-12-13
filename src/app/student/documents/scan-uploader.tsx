"use client";
// The browser makes the SHA-256 hash and sends the file straight to storage (NFR-02, NFR-12).
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormFeedback, PendingButton, type FormFeedbackState } from "@/components/patterns/form-feedback";
import { useToast } from "@/components/patterns/toast";
import type { AdvisingForm } from "@/server/data/documents";
import { confirmScan, requestAdvisingCopy, requestScan } from "./actions";

async function sha256Hex(file: File): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

// One target: a template item of the milestone, or an optional advising-form copy (FR-DOC-12, D-25).
// `subjectUserId`: the member of an NDA (TDW 05), which the Coordinator uploads on C3 (FR-CMT-04).
// `confirmPaper`: TDW 05, 06 and 11. The upload is the Verify, so it needs a confirmation (FR-DOC-06, issue #132).
type Target = { milestoneId: string; requiredItemId: string; subjectUserId?: string; confirmPaper?: boolean; advisingForm?: undefined } | { advisingForm: AdvisingForm; milestoneId?: undefined; requiredItemId?: undefined; subjectUserId?: undefined; confirmPaper?: undefined };

export function ScanUploader({ label, ...target }: Target & { label: string }) {
  const router = useRouter();
  const toast = useToast();
  const [state, setState] = useState<FormFeedbackState>({ status: "idle" });
  const busy = state.status === "pending";

  async function onFile(file: File) {
    setState({ status: "pending" });
    const fail = (message: string) => setState({ status: "error", message });
    const meta = { sha256: await sha256Hex(file), size: file.size, contentType: file.type };
    const req = target.advisingForm
      ? await requestAdvisingCopy({ ...meta, formCode: target.advisingForm })
      : await requestScan({ ...meta, milestoneId: target.milestoneId, requiredItemId: target.requiredItemId, subjectUserId: target.subjectUserId });
    if (!req.link || !req.documentId) return fail(req.error ?? "No upload link.");
    const put = await fetch(req.link.url, { method: "PUT", headers: req.link.headers, body: file }).catch(() => null);
    if (!put || !put.ok) return fail("Storage refused the upload. Try again.");
    const done = await confirmScan({ ...meta, documentId: req.documentId, key: req.link.key, matchesPaper: target.confirmPaper });
    if (!done.ok) return fail(done.error ?? "The file check failed.");
    // R3.10 (UX-D-04): an advising-form copy is a small confirmation with no workflow step, so a toast confirms it.
    // A required scan starts the Coordinator's check: its result stays on the screen.
    if (target.advisingForm) {
      setState({ status: "idle" });
      toast.show({ label: "File uploaded.", tone: "done", glyph: "received" });
    } else setState({ status: "done", message: target.confirmPaper ? "Scan saved and verified." : "Scan saved. It is now locked as submitted." });
    router.refresh();
  }

  const inputId = `scan-${target.requiredItemId ?? target.advisingForm}${target.subjectUserId ? `-${target.subjectUserId}` : ""}`;
  // R7a.10 (UX-011, UX-D-16): the button opens the file picker through the form, so the upload uses the one
  // form-feedback contract: a pending button that keeps its width, and one fixed-height slot for the result.
  return (
    <form
      className="flex flex-col gap-1"
      onSubmit={(e) => {
        e.preventDefault();
        if (!busy) document.getElementById(inputId)?.click();
      }}
    >
      <input
        id={inputId}
        type="file"
        accept="application/pdf,image/jpeg,image/png"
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
      {target.confirmPaper ? (
        // The browser checks `required` before the submit, so the file picker opens only after the confirmation.
        <label className="flex items-center gap-2 text-sm text-foreground">
          <input type="checkbox" required disabled={busy} className="size-4 accent-primary" />
          The scan matches the signed paper.
        </label>
      ) : null}
      <PendingButton pending={busy} label={`Upload ${label}`} pendingLabel="Uploading…" variant="outline" size="sm" className="h-(--row-action-h)">
        {/* The advising rows all show "Upload copy". The form code tells them apart for a screen reader. */}
        {target.advisingForm ? <span className="sr-only">{target.advisingForm.replace("_", " ")}: </span> : null}
      </PendingButton>
      <FormFeedback state={state} id={inputId} lines={2} />
    </form>
  );
}
