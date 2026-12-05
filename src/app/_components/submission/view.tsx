// The markup of the shared submission view (SV, design/screens/SV.md, FR-SUB-01 to FR-SUB-04, FR-DOC-10, UX-030,
// Task R7d.19): one read-only record of one milestone for all 4 roles. The loader gives plain data. /lab renders this
// view with mock props. This file composes patterns only and imports nothing from src/server except types.
// Regions: the identity line, the locked manuscript, the gate record, the documents (read only), the defense with the
// thread counts and the Minutes, then the dossier export for the Coordinator. It holds no gate or edit action.
import Link from "next/link";
import { useId, type ReactNode } from "react";
import { EmptyState } from "@/components/patterns/empty-state";
import { IdentityLine } from "@/components/patterns/identity-line";
import { StatusPill, type DocumentState, type Tone } from "@/components/patterns/status";
import { formLabel, gateLabel, gateResultLabel } from "@/components/patterns/status/labels";
import { RULED_HEADING, TaskList } from "@/components/patterns/task-list";
import { buttonVariants } from "@/components/patterns/button";

export type SvRole = "student" | "adviser" | "panel_member" | "coordinator";

export type SubmissionRecordProps = {
  role: SvRole;
  milestone: string;
  status: { label: string; tone: Tone };
  identity: { title: string | null; student: string; degreeLevel: "masters" | "doctoral"; committee: string[] };
  thesisId: string;
  /** The number of the commit that Gate 1b locked. */
  lockedOrdinal: number | null;
  /** The viewer of that commit. The loader passes it, so /lab can pass a mock. */
  manuscript?: ReactNode;
  /** The user's own workspace (FR-SUB-04). Null for the Coordinator. */
  workspaceHref: string | null;
  gates: { gate: string; result: string; actor: string; at: Date }[];
  documents: { id: string; form: string; label: string; state: DocumentState }[];
  defense: { when: Date | null; room: string | null } | null;
  threads: { open: number; resolved: number };
  documentComments: number;
  /** Null until the stage closes (FR-SUB-03). */
  minutes: { body: string; issuedAt: Date } | null;
};

const pht = (d: Date) => d.toLocaleString("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" });
const LINK = "rounded-stamp text-sm font-medium text-link underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";

function Region({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col">
      <h2 id={id} className={RULED_HEADING}>
        {title}
      </h2>
      {children}
    </section>
  );
}

export function SubmissionClosed({ milestone, reason }: { milestone: string; reason: string }) {
  return (
    <div className="mx-auto max-w-[960px] rounded-card border border-border bg-card px-(--cell-pad-x)">
      <EmptyState title={`The ${milestone} record is not open yet.`} body={reason} />
    </div>
  );
}

export function SubmissionRecord(p: SubmissionRecordProps) {
  const { identity, defense } = p;
  return (
    <div className="mx-auto flex max-w-[960px] flex-col gap-8">
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold text-foreground">{p.milestone}: submission record</h1>
          <StatusPill tone={p.status.tone} label={p.status.label} />
        </div>
        <IdentityLine title={identity.title ?? "No title yet"} degreeLevel={identity.degreeLevel} student={identity.student} committee={identity.committee} />
      </header>

      <Region title="Locked manuscript">
        <div className="flex flex-col gap-3 pt-3">
        <p className="text-sm text-muted-foreground">{p.lockedOrdinal === null ? "No locked commit is on record." : `Commit v${p.lockedOrdinal} is the commit that Gate 1b locked.`}</p>
        {p.manuscript}
        {p.workspaceHref ? (
          <Link href={p.workspaceHref as never} className={`${LINK} w-fit`}>
            Open your workspace
          </Link>
        ) : null}
        </div>
      </Region>

      <Region title="Gate record">
        {p.gates.length === 0 ? (
          <p className="py-3 text-sm text-muted-foreground">No step is on record.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border border-b border-border">
            {p.gates.map((g, i) => (
              <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3 text-sm">
                <span className="font-medium text-foreground">
                  {gateLabel(g.gate)}: {gateResultLabel(g.result)}
                </span>
                <span className="text-muted-foreground">
                  {g.actor} · <time dateTime={g.at.toISOString()}>{pht(g.at)} PHT</time>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Region>

      <TaskList
        ruled
        groups={[
          {
            label: "Documents",
            empty: <p className="py-3 text-sm text-muted-foreground">This milestone needs no document.</p>,
            items: p.documents.map((d) => ({ id: d.id, stamp: { kind: "document" as const, form: formLabel(d.form), state: d.state }, label: d.label })),
          },
        ]}
      />

      <Region title="Defense">
        <ul className="flex flex-col divide-y divide-border border-b border-border text-sm text-foreground">
          <li className="py-3">
            {defense?.when ? (
              <>
                <time dateTime={defense.when.toISOString()}>{pht(defense.when)} PHT</time> · <span className="break-all">{defense.room ?? "Room or link not set"}</span>
              </>
            ) : (
              <span className="text-muted-foreground">No defense date is confirmed yet.</span>
            )}
          </li>
          <li className="py-3">
            {p.threads.open} open and {p.threads.resolved} resolved threads. {p.documentComments} document comments.
          </li>
        </ul>
        <h3 className="border-b border-border pt-6 pb-2 text-sm font-semibold text-foreground">Minutes</h3>
        {p.minutes ? (
          <p className="max-w-[72ch] pt-3 text-base whitespace-pre-wrap text-foreground">{p.minutes.body}</p>
        ) : (
          <p className="pt-3 text-sm text-muted-foreground">The Minutes show after the stage closes.</p>
        )}
      </Region>

      {p.role === "coordinator" ? (
        <div className="flex flex-col gap-1 border-t border-border pt-6">
          <a href={`/coordinator/dossier/${p.thesisId}`} download className={`${buttonVariants({ variant: "outline" })} w-fit`}>
            Export dossier
          </a>
          <p className="text-[0.8rem] text-muted-foreground">One JSON file with an index of the Student records.</p>
        </div>
      ) : null}
    </div>
  );
}
