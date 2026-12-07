"use client";
// The markup of the privacy screen (C11, FR-PRV-01, FR-PRV-04, FR-PRV-06, BR-18). `page.tsx` loads the data and passes
// plain data and the two server actions here. This file composes patterns only and imports nothing from src/server.
// Regions: find a person, the people table with Block or Unblock (a blocked action shows its reason), the request
// side sheet, and the request log. Patterns come from C9 (users/view.tsx). Delete comes with issue #130.
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { EmptyState } from "@/components/patterns/empty-state";
import { FormFeedback, PendingButton, type FormFeedbackState } from "@/components/patterns/form-feedback";
import { FormField, control } from "@/components/patterns/form-field";
import { QueueTable, type QueueColumn } from "@/components/patterns/queue-table";
import { SheetClose, SideSheet } from "@/components/patterns/side-sheet";
import { StatusPill } from "@/components/patterns/status";
import { useToast } from "@/components/patterns/toast";
import { Button } from "@/components/patterns/button";
import { formatPhtDate } from "@/lib/date";
import { C11_TEXT, IDENTITY_OPTIONS, KIND_LABEL, OUTCOME_LABEL } from "./copy";

type Role = "student" | "adviser" | "panel_member" | "coordinator";
const ROLE_LABEL: Record<Role, string> = { student: "Student", adviser: "Adviser", panel_member: "Panel Member", coordinator: "Coordinator" };

export type C11Person = {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  state: "active" | "deactivated" | "blocked" | "deleted";
  /** ISO time of the block, or null. */
  blockedSince: string | null;
  /** ISO time from which Delete is allowed, or null. */
  deleteAllowedFrom: string | null;
  /** Why Block is not open, or null (BR-18). */
  blockReason: string | null;
  unblockReason: string | null;
};

export type C11LogRow = {
  id: string;
  kind: string;
  subjectName: string;
  actorName: string;
  receivedOn: string;
  identityCheck: string;
  approvalRef: string;
  outcome: string;
  createdAt: string;
};

type FormResult = { ok?: string; error?: string };
type Action = (prev: FormResult, form: FormData) => Promise<FormResult>;

export type PrivacyViewProps = {
  people: C11Person[];
  log: C11LogRow[];
  onBlock: Action;
  onUnblock: Action;
};

const STATE: Record<C11Person["state"], { tone: "active" | "locked"; label: string }> = {
  active: { tone: "active", label: "Active" },
  deactivated: { tone: "locked", label: "Deactivated" },
  blocked: { tone: "locked", label: "Blocked" },
  deleted: { tone: "locked", label: "Deleted" },
};

const identityLabel = (code: string) => IDENTITY_OPTIONS.find((o) => o.value === code)?.label ?? code;

function RequestSheet({
  target,
  onBlock,
  onUnblock,
  onClose,
}: {
  target: { kind: "block" | "unblock"; person: C11Person } | null;
  onBlock: Action;
  onUnblock: Action;
  onClose: () => void;
}) {
  const id = useId();
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [state, setState] = useState<FormFeedbackState>({ status: "idle" });
  const kind = target?.kind ?? "block";
  return (
    <SideSheet
      open={!!target}
      onOpenChange={(o) => {
        if (o) return;
        setState({ status: "idle" });
        onClose();
      }}
      title={target ? `${kind === "block" ? "Block" : "Unblock"} ${target.person.fullName}` : "Privacy request"}
      footer={
        <>
          <PendingButton pending={pending} label={kind === "block" ? "Block" : "Unblock"} pendingLabel="Saving…" form={`${id}-form`} />
          <SheetClose render={<Button type="button" variant="ghost" />}>Cancel</SheetClose>
        </>
      }
    >
      {target ? (
        <form
          key={`${kind}-${target.person.id}`}
          id={`${id}-form`}
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            data.set("userId", target.person.id);
            start(async () => {
              setState({ status: "pending" });
              const res = await (kind === "block" ? onBlock : onUnblock)({}, data);
              if (res.error) return setState({ status: "error", message: res.error });
              setState({ status: "idle" });
              onClose();
              toast.show({ label: res.ok ?? "Saved.", tone: "done" });
              router.refresh();
            });
          }}
        >
          <p className="text-sm text-muted-foreground">{kind === "block" ? C11_TEXT.blockedSheet : C11_TEXT.unblockedSheet}</p>
          <FormField label={C11_TEXT.received} id={`${id}-received`} reserve={false}>
            <input name="receivedOn" type="date" required className={control.input} />
          </FormField>
          <FormField label={C11_TEXT.identity} id={`${id}-identity`} reserve={false}>
            <select name="identityCheck" required defaultValue="" className={control.select}>
              <option value="" disabled>
                Pick one
              </option>
              {IDENTITY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label={C11_TEXT.approval} id={`${id}-approval`} hint={C11_TEXT.approvalHint} lines={2}>
            <input name="approvalRef" required maxLength={40} autoComplete="off" className={control.input} />
          </FormField>
          <FormFeedback state={state} id={id} lines={2} />
        </form>
      ) : null}
    </SideSheet>
  );
}

export function PrivacyView({ people, log, onBlock, onUnblock }: PrivacyViewProps) {
  const [query, setQuery] = useState("");
  const [target, setTarget] = useState<{ kind: "block" | "unblock"; person: C11Person } | null>(null);
  const q = query.trim().toLowerCase();
  const rows = people.filter((p) => !q || p.fullName.toLowerCase().includes(q) || p.email.toLowerCase().includes(q));
  const columns: QueueColumn<C11Person>[] = [
    { key: "name", label: "Name", width: "240px", text: (p) => p.fullName, render: (p) => <span className="truncate font-medium">{p.fullName}</span> },
    { key: "role", label: "Role", width: "140px", text: (p) => ROLE_LABEL[p.role] },
    { key: "email", label: "Email address", long: true, text: (p) => p.email, hideBelowLaptop: true },
    {
      key: "state",
      label: "State",
      width: "200px",
      render: (p) => (
        <span className="flex flex-col gap-1">
          <StatusPill tone={STATE[p.state].tone} label={STATE[p.state].label} />
          {p.blockedSince ? <span className="text-xs text-muted-foreground">Since {formatPhtDate(new Date(p.blockedSince))}</span> : null}
        </span>
      ),
    },
    {
      key: "delete",
      label: "Delete allowed from",
      width: "180px",
      mono: true,
      text: (p) => (p.deleteAllowedFrom ? formatPhtDate(new Date(p.deleteAllowedFrom)) : "–"),
    },
  ];
  const logColumns: QueueColumn<C11LogRow>[] = [
    { key: "received", label: "Request arrived", width: "150px", mono: true, text: (r) => r.receivedOn },
    { key: "kind", label: "Action", width: "110px", text: (r) => KIND_LABEL[r.kind] ?? r.kind },
    { key: "person", label: "Person", width: "220px", text: (r) => r.subjectName },
    { key: "identity", label: "Identity check", long: true, text: (r) => identityLabel(r.identityCheck), hideBelowLaptop: true },
    { key: "ref", label: "Approval reference", width: "180px", mono: true, text: (r) => r.approvalRef },
    { key: "outcome", label: "Outcome", width: "140px", text: (r) => OUTCOME_LABEL[r.outcome] ?? r.outcome },
    { key: "by", label: "Done by", width: "200px", text: (r) => `${r.actorName}, ${formatPhtDate(new Date(r.createdAt))}`, hideBelowLaptop: true },
  ];
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-foreground">{C11_TEXT.title}</h1>
        <p className="max-w-prose text-sm text-muted-foreground">{C11_TEXT.intro}</p>
      </div>
      <section aria-label="People" className="flex flex-col gap-4">
        <FormField label={C11_TEXT.search} id="c11-search" reserve={false}>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" className={control.input} />
        </FormField>
        <QueueTable
          caption="People"
          columns={columns}
          rows={rows}
          rowKey={(p) => p.id}
          density="compact"
          action={(p) => {
            const unblock = p.state === "blocked" || p.state === "deleted";
            const reason = (unblock ? p.unblockReason : p.blockReason) ?? undefined;
            return { label: unblock ? "Unblock" : "Block", reason, onClick: () => setTarget({ kind: unblock ? "unblock" : "block", person: p }) };
          }}
          actionLabel="Privacy action"
          empty={<EmptyState title={C11_TEXT.noMatch} />}
        />
      </section>
      <section aria-label="Request log" className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold text-foreground">Request log</h2>
        <QueueTable
          caption="Request log"
          columns={logColumns}
          rows={log}
          rowKey={(r) => r.id}
          density="compact"
          empty={<EmptyState title={C11_TEXT.noLog.title} body={C11_TEXT.noLog.body} />}
        />
      </section>
      <RequestSheet target={target} onBlock={onBlock} onUnblock={onUnblock} onClose={() => setTarget(null)} />
    </div>
  );
}
