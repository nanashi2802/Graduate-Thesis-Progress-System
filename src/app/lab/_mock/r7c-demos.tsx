"use client";
// Lab-only wrappers of the R7c Panel Member views (Task R7c.1 to R7c.4). Each wrapper renders the real view with mock
// actions: a server lab page cannot pass a plain function into a client part. The actions wait 600 ms and change
// nothing. Mock data only, no server import (eslint rule for src/app/lab).
import type { ComponentProps } from "react";
import { AvailabilityView } from "@/app/_components/availability";
import { ReviewView } from "@/app/_components/review-view";
import { PanelDefenseView } from "@/app/panel/defense/[defenseId]/view";
import { LabPdf } from "./r5-demos";
import { wait } from "./r7-demos";

const saved = async () => {
  await wait();
  return { ok: true as const };
};

type P2Props = ComponentProps<typeof ReviewView>;

/** P2 with the R5 lab PDF and mock actions. The commit and page links keep the lab query (`base`). */
export function P2Demo(props: Omit<P2Props, "role" | "viewer" | "onGate1b" | "onGate2" | "onPost" | "onReply" | "onResolve" | "hrefFor" | "pageHref"> & { base: string; page?: number }) {
  const { base, page, ...rest } = props;
  const sep = base.includes("?") ? "&" : "?";
  return (
    <ReviewView
      role="panel_member"
      {...rest}
      hrefFor={(n) => `${base}${sep}commit=${n}`}
      pageHref={(pg, n) => `${base}${sep}commit=${n}&page=${pg}`}
      viewer={rest.commits.length > 0 ? <LabPdf page={page} locked={rest.locked ? "Locked at Gate 1b on Mon 18 Jan 2027. Unlocks when the defense closes." : undefined} nextFor="panel_member" /> : null}
      onGate1b={saved}
      onGate2={saved}
      onPost={saved}
      onReply={saved}
      onResolve={saved}
    />
  );
}

type P3Props = Extract<ComponentProps<typeof AvailabilityView>, { role: "panel_member" }>;

/** P3 with mock actions. */
export function P3Demo(props: Pick<P3Props, "slots">) {
  return <AvailabilityView role="panel_member" {...props} onWithdraw={saved} onPublish={{ defense: saved }} />;
}

type P4Props = ComponentProps<typeof PanelDefenseView>;

/** P4 with mock actions. */
export function P4Demo(props: Omit<P4Props, "onSave" | "onRecord" | "onMarkHeld">) {
  return <PanelDefenseView {...props} onSave={saved} onRecord={saved} onMarkHeld={saved} />;
}
