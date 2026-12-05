"use client";
// S4: the request form of one open slot (FR-SCH-02, FR-SCH-04, Task R7a.5). The row shows "Request this slot"; the
// button opens the agenda and the links to open threads under it, with the same field names that
// `requestBookingAction` reads (`agenda`, `threadIds`). The action comes as a prop, so /lab can pass a mock.
import { useId, useRef, useState } from "react";
import { ActionForm } from "@/app/_components/action-form";
import { FormField, control } from "@/components/patterns/form-field";
import { Reveal } from "@/components/patterns/reveal";
import { Button } from "@/components/ui/button";

export type RequestSlotProps = {
  action: (form: FormData) => Promise<{ ok?: true; error?: string }>;
  /** The open threads the Student can link (FR-SCH-04). */
  threads: { id: string; label: string }[];
  /** The slot time, for the accessible name of the form. */
  when: string;
};

export function RequestSlot({ action, threads, when }: RequestSlotProps) {
  const id = useId();
  const opener = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  // Escape and Cancel close the form and return focus to "Request this slot".
  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => opener.current?.focus());
  };
  return (
    <div data-open={open} className="flex w-full flex-col items-end gap-2">
      {/* A disclosure button (UX-P-07a feedback): it stays, and the form grows into place under it (`reveal`). */}
      <Button ref={opener} type="button" variant="outline" size="sm" aria-expanded={open} aria-controls={`${id}-form`} onClick={() => setOpen((v) => !v)}>
        Request this slot
      </Button>
      <Reveal open={open} className="w-full max-w-[640px] self-start">
        <div
          id={`${id}-form`}
          role="group"
          aria-label={`Request the slot ${when}`}
          className="flex flex-col gap-3"
          onKeyDown={(e) => {
            if (e.key === "Escape") close();
          }}
        >
          <ActionForm action={action} submitLabel="Request consultation" successToast="Slot requested.">
            <FormField label="Agenda (optional)" id={`${id}-agenda`} reserve={false}>
              <textarea name="agenda" className={control.textarea} rows={3} autoFocus />
            </FormField>
            {threads.length > 0 ? (
              <fieldset className="flex flex-col gap-1">
                <legend className="mb-1 text-sm font-medium text-foreground">Link open threads (optional)</legend>
                {threads.map((t) => (
                  <label key={t.id} className="flex min-h-11 min-w-0 items-center gap-2 text-sm text-foreground lg:min-h-8">
                    <input type="checkbox" name="threadIds" value={t.id} className="size-4 shrink-0 accent-primary" />
                    <span className="min-w-0 truncate">{t.label}</span>
                  </label>
                ))}
              </fieldset>
            ) : null}
          </ActionForm>
          <Button type="button" variant="link" size="sm" className="self-start px-0" onClick={close}>
            Cancel
          </Button>
        </div>
      </Reveal>
    </div>
  );
}
