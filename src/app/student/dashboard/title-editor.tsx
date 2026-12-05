"use client";
// S1: the "Edit title" control (FR-ACC-09, D-24, BR-07). R7a.1 (issue #83 item 1, UX-011, UX-D-16): the form is on the
// form-feedback contract, and the action comes as a prop, so /lab can render the real control with a mock.
// R7a-d A (UX-P-07a): while the manuscript is locked the button stays, blocked with its reason (BR-18, G10). The server checks the lock again.
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { BlockedAction } from "@/components/patterns/blocked-action";
import { FormFeedback, PendingButton, type FormFeedbackState } from "@/components/patterns/form-feedback";
import { FormField, control } from "@/components/patterns/form-field";
import { Reveal } from "@/components/patterns/reveal";
import { Button } from "@/components/ui/button";

/** The reason on the blocked button while the manuscript is locked (R7a-d A, title lock option A). The same words as `students.ts`. */
export const TITLE_LOCKED = "The title is locked while the manuscript is locked. It opens when the defense closes.";

export type TitleEditorProps = {
  title: string;
  /** False while the manuscript is locked (from Gate 1b until the defense closes): the button shows `TITLE_LOCKED`. */
  editable: boolean;
  action: (title: string) => Promise<{ ok?: true; error?: string }>;
};

export function TitleEditor({ title, editable, action }: TitleEditorProps) {
  const router = useRouter();
  const id = useId();
  const opener = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(title);
  const [state, setState] = useState<FormFeedbackState>({ status: "idle" });
  const [pending, start] = useTransition();

  const close = () => {
    setValue(title);
    setState({ status: "idle" });
    setOpen(false);
    requestAnimationFrame(() => opener.current?.focus());
  };

  if (!editable) {
    return (
      <BlockedAction type="button" variant="secondary" size="compact" reason={TITLE_LOCKED}>
        Edit title
      </BlockedAction>
    );
  }
  // A disclosure button (UX-P-07a feedback): it stays, and the form grows into place under it (`reveal`).
  return (
    <div className="flex flex-col gap-2">
      <Button ref={opener} type="button" variant="outline" size="sm" className="self-start" aria-expanded={open} aria-controls={`${id}-form`} onClick={() => (open ? close() : setOpen(true))}>
        Edit title
      </Button>
      <Reveal open={open}>
        <form
          id={`${id}-form`}
          aria-label="Edit the working title"
          className="flex max-w-[72ch] flex-col gap-2"
          onKeyDown={(e) => {
            if (e.key === "Escape" && !pending) close();
          }}
          onSubmit={(e) => {
            e.preventDefault();
            if (pending) return;
            start(async () => {
              setState({ status: "pending" });
              const res = await action(value);
              if (res.error) {
                setState({ status: "error", message: res.error });
                return;
              }
              setState({ status: "idle" });
              setOpen(false);
              router.refresh();
            });
          }}
        >
          <FormField label="Working thesis title" id={`${id}-title`} hint="You can edit the title until Gate 1b. It opens again when the defense closes.">
            <input className={control.input} value={value} maxLength={300} required autoFocus onChange={(e) => setValue(e.target.value)} />
          </FormField>
          <div className="flex gap-2">
            <PendingButton pending={pending} label="Save title" pendingLabel="Saving…" size="sm" />
            <Button type="button" variant="outline" size="sm" disabled={pending} onClick={close}>
              Cancel
            </Button>
          </div>
          <FormFeedback state={state} id={id} lines={2} />
        </form>
      </Reveal>
    </div>
  );
}
