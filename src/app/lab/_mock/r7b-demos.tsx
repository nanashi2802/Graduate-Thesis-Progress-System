"use client";
// Lab-only wrappers of the R7b Adviser views (Task R7b.1 to R7b.5). Each wrapper renders the real `view.tsx` with
// mock actions: a server lab page cannot pass a plain function into a client part. The actions wait 600 ms and
// change nothing. Mock data only, no server import (eslint rule for src/app/lab).
import { useId, useState, type ComponentProps } from "react";
import { FormFeedback, PendingButton, type FormFeedbackState } from "@/components/patterns/form-feedback";
import { AdviserDashboardView } from "@/app/adviser/dashboard/view";
import { ReviewView } from "@/app/_components/review-view";
import { ConsultationsView } from "@/app/adviser/consultations/view";
import { AvailabilityView } from "@/app/_components/availability";
import { AdviserDefenseView } from "@/app/adviser/defense/[defenseId]/view";
import { LabPdf } from "./r5-demos";
import { wait } from "./r7-demos";

const saved = async () => {
  await wait();
  return { ok: true as const };
};

type A1Props = ComponentProps<typeof AdviserDashboardView>;

export function A1Demo(props: Omit<A1Props, "onApprove">) {
  return <AdviserDashboardView {...props} onApprove={saved} />;
}

/** A mock of the TDW 03 `ScanUploader` (R7a.10 look): one outline button and its 2-line message slot. */
export function MockScanUpload({ label = "Upload scan" }: { label?: string }) {
  const [state, setState] = useState<FormFeedbackState>({ status: "idle" });
  const id = useId();
  return (
    <form
      className="flex flex-col gap-1"
      onSubmit={async (e) => {
        e.preventDefault();
        setState({ status: "pending" });
        await wait();
        setState({ status: "done", message: "Mock only. No file was uploaded." });
      }}
    >
      <PendingButton pending={state.status === "pending"} label={label} pendingLabel="Uploading…" variant="outline" size="sm" />
      <FormFeedback state={state} id={id} lines={2} />
    </form>
  );
}

type A2Props = ComponentProps<typeof ReviewView>;

/** A2 with the R5 lab PDF and mock actions. The commit and page links keep the lab query (`base`). */
export function A2Demo(props: Omit<A2Props, "role" | "viewer" | "onGate1a" | "onGate1b" | "onReturn" | "onPost" | "onReply" | "onResolve" | "hrefFor" | "pageHref"> & { base: string; page?: number }) {
  const { base, page, ...rest } = props;
  const sep = base.includes("?") ? "&" : "?";
  const done = async () => {
    await wait();
    return { ok: true as const };
  };
  return (
    <ReviewView
      role="adviser"
      {...rest}
      hrefFor={(n) => `${base}${sep}commit=${n}`}
      pageHref={(pg, n) => `${base}${sep}commit=${n}&page=${pg}`}
      viewer={rest.commits.length > 0 ? <LabPdf page={page} locked={rest.locked ? "Locked at Gate 1b on Mon 18 Jan 2027. Unlocks when the defense closes." : undefined} nextFor="adviser" /> : null}
      onGate1a={done}
      onGate1b={done}
      onReturn={done}
      onPost={done}
      onReply={done}
      onResolve={done}
    />
  );
}

type A3Props = ComponentProps<typeof ConsultationsView>;

/** A3 with mock actions and the mock TDW 03 uploader. */
export function A3Demo(props: Omit<A3Props, "onDraft" | "onConfirm" | "renderUpload">) {
  return <ConsultationsView {...props} onDraft={saved} onConfirm={saved} renderUpload={() => <MockScanUpload />} />;
}

type A4Props = Extract<ComponentProps<typeof AvailabilityView>, { role: "adviser" }>;

/** A4 with mock actions. */
export function A4Demo(props: Omit<A4Props, "role" | "onDecide" | "onWithdraw" | "onPublish">) {
  return <AvailabilityView role="adviser" {...props} onDecide={saved} onWithdraw={saved} onPublish={{ consultation: saved, defense: saved }} />;
}

type A5Props = ComponentProps<typeof AdviserDefenseView>;

/** A5 with a mock save. */
export function A5Demo(props: Omit<A5Props, "onSave">) {
  return <AdviserDefenseView {...props} onSave={saved} />;
}
