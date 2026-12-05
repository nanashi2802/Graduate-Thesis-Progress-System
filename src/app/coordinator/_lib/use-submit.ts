"use client";
// One form or button action on the one form-feedback contract (UX-011): pending, then the error in the slot, or the
// caller's `done` and a refresh. C3 and C8 use it (Tasks R7d.17, R7d.18).
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { FormFeedbackState } from "@/components/patterns/form-feedback";

export type FormResult = { ok?: string; error?: string };
export type Action = (prev: FormResult, form: FormData) => Promise<FormResult>;

export function formData(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.set(k, v);
  return data;
}

export function useSubmit(done: (message: string) => void) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [state, setState] = useState<FormFeedbackState>({ status: "idle" });
  const submit = (action: Action, data: FormData) =>
    start(async () => {
      setState({ status: "pending" });
      const res = await action({}, data);
      if (res.error) return setState({ status: "error", message: res.error });
      setState({ status: "idle" });
      done(res.ok ?? "Saved.");
      router.refresh();
    });
  return { pending, state, setState, submit };
}
