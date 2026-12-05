"use client";
// Lab-only wrappers of the R7a Student views (Task R7a.1 to R7a.7). Each wrapper renders the real `view.tsx` with
// mock actions: a server lab page cannot pass a plain function into a client part. The actions wait 600 ms and
// change nothing. Mock data only, no server import (eslint rule for src/app/lab).
import type { ComponentProps, ReactNode } from "react";
import { DashboardView } from "@/app/student/dashboard/view";
import { StudentWorkspaceView } from "@/app/student/pr/[prId]/view";
import { ScheduleView } from "@/app/student/schedule/view";
import { BlockedAction } from "@/components/patterns/blocked-action";
import { Button } from "@/components/ui/button";
import { LabPdf, UploadDemo } from "./r5-demos";

export const wait = (ms = 600) => new Promise((r) => setTimeout(r, ms));
const saved = async () => {
  await wait();
  return { ok: true as const };
};

type S1Props = Extract<ComponentProps<typeof DashboardView>, { record: true }>;

export function S1Demo(props: Omit<S1Props, "onRename" | "record">) {
  return <DashboardView record {...props} onRename={saved} />;
}

type S4Props = ComponentProps<typeof ScheduleView>;

export function S4Demo(props: Omit<S4Props, "onRequest" | "onTopic" | "onPropose">) {
  return <ScheduleView {...props} onRequest={saved} onTopic={saved} onPropose={saved} />;
}

type S2Props = ComponentProps<typeof StudentWorkspaceView>;

/** S2 with mock slots: the R5 lab PDF, the R5 upload mock and a plain Mark Ready button (or its blocked reason). */
export function S2Demo(props: Omit<S2Props, "ready" | "viewer" | "upload" | "onReply" | "onResolve"> & { readyBlock?: string; canUpload: boolean; pdf: "file" | "error"; page?: number }) {
  const { readyBlock, canUpload, pdf, page, ...rest } = props;
  const ready: ReactNode = readyBlock ? (
    <BlockedAction type="button" reason={readyBlock}>
      Mark Ready
    </BlockedAction>
  ) : (
    <Button type="button">Mark Ready</Button>
  );
  const open = rest.threads.filter((t) => t.state === "OPEN");
  return (
    <StudentWorkspaceView
      {...rest}
      ready={ready}
      viewer={rest.commits.length > 0 ? <LabPdf mode={pdf} page={page} locked={rest.locked ? "Locked at Gate 1b on Mon 4 Jan 2027. Unlocks when the defense closes." : undefined} nextFor="student" /> : null}
      upload={canUpload ? <UploadDemo openThreads={open} /> : null}
      onReply={async () => {
        await wait();
      }}
      onResolve={async () => {
        await wait();
      }}
    />
  );
}
