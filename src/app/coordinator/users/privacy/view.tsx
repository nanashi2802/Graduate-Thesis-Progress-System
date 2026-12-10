"use client";
// The markup of the privacy screen (C11, FR-PRV-01, FR-PRV-04, FR-PRV-06, BR-18). `page.tsx` loads the data and passes
// plain data and the two server actions here. This file composes patterns only and imports nothing from src/server.
// Regions: find a person, the people table with Block or Unblock (a blocked action shows its reason), the request
// side sheet, and the request log. Patterns come from C9 (users/view.tsx). Delete and Finish deletion come from issue #130.
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { EmptyState } from "@/components/patterns/empty-state";
import { FormFeedback, PendingButton, type FormFeedbackState } from "@/components/patterns/form-feedback";
import { FormField, control } from "@/components/patterns/form-field";
import { CompactBlocked, QueueTable, Tip, type QueueColumn } from "@/components/patterns/queue-table";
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
  /** What the Delete column offers: Delete for a blocked account, Finish for a deletion with an open step, or nothing. */
  deleteOffer: "delete" | "finish" | null;
  /** Why Delete is not open, or null (BR-18). */
  deleteReason: string | null;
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

type Kind = "block" | "unblock" | "delete";
type FormResult = { ok?: string; error?: string };
type Action = (prev: FormResult, form: FormData) => Promise<FormResult>;

export type PrivacyViewProps = {
  people: C11Person[];
  log: C11LogRow[];
  onBlock: Action;
  onUnblock: Action;
  onDelete: Action;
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
  onDelete,
  onClose,
}: {
  target: { kind: Kind; person: C11Person } | null;
  onBlock: Action;
  onUnblock: Action;
  onDelete: Action;
  onClose: () => void;
}) {
  const id = useId();
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [state, setState] = useState<FormFeedbackState>({ status: "idle" });
  const kind: Kind = target?.kind ?? "block";
  const finishing = kind === "delete" && target?.person.deleteOffer === "finish";
  const verb = kind === "block" ? "Block" : kind === "unblock" ? "Unblock" : finishing ? "Finish deletion" : "Delete";
  return (
    <SideSheet
      open={!!target}
      onOpenChange={(o) => {
        if (o) return;
        setState({ status: "idle" });
        onClose();
      }}
      title={target ? `${verb} ${target.person.fullName}` : "Privacy request"}
      footer={
        <>
          <PendingButton pending={pending} label={verb} pendingLabel="Saving…" form={`${id}-form`} />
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
              const res = await (kind === "block" ? onBlock : kind === "unblock" ? onUnblock : onDelete)({}, data);
              if (res.error) return setState({ status: "error", message: res.error });
              setState({ status: "idle" });
              onClose();
              toast.show({ label: res.ok ?? "Saved.", tone: "done" });
              router.refresh();
            });
          }}
        >
          <p className="text-sm text-muted-foreground">{kind === "block" ? C11_TEXT.blockedSheet : kind === "unblock" ? C11_TEXT.unblockedSheet : finishing ? C11_TEXT.finishSheet : C11_TEXT.deleteSheet}</p>
          {kind === "delete" && !finishing ? <p className="text-sm font-medium text-foreground">{C11_TEXT.noUndo}</p> : null}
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
          {kind === "delete" && !finishing ? (
            <FormField label={C11_TEXT.typeEmail} id={`${id}-typed`} hint={target.person.email} lines={2}>
              <input name="typedEmail" type="email" required autoComplete="off" className={control.input} />
            </FormField>
          ) : null}
          <FormFeedback state={state} id={id} lines={2} />
        </form>
      ) : null}
    </SideSheet>
  );
}

export function PrivacyView({ people, log, onBlock, onUnblock, onDelete }: PrivacyViewProps) {
  const [query, setQuery] = useState("");
  const [target, setTarget] = useState<{ kind: Kind; person: C11Person } | null>(null);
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
      render: (p) => {
        const pill = <StatusPill tone={STATE[p.state].tone} label={STATE[p.state].label} />;
        if (!p.blockedSince) return pill;
        // The block date shows in a tooltip on hover and focus. A screen reader gets it as hidden text.
        const since = `Since ${formatPhtDate(new Date(p.blockedSince))}`;
        return (
          <Tip tip={since} className="inline-flex w-fit rounded-full">
            {pill}
            <span className="sr-only">. {since}</span>
          </Tip>
        );
      },
    },
    {
      key: "delete",
      label: "Delete allowed from",
      width: "180px",
      mono: true,
      text: (p) => (p.deleteAllowedFrom ? formatPhtDate(new Date(p.deleteAllowedFrom)) : "–"),
    },
    {
      key: "deleteAction",
      label: "Delete",
      width: "200px",
      render: (p) => {
        if (!p.deleteOffer) return null;
        const label = p.deleteOffer === "finish" ? "Finish deletion" : "Delete";
        // Compact row (R3-i): the reason shows in a tooltip, the same as the row action, so the row keeps its height.
        if (p.deleteReason) return <CompactBlocked a={{ label, reason: p.deleteReason }} look="button" />;
        return (
          <Button type="button" variant="return" size="sm" className="h-(--row-action-h) w-(--row-action-w) justify-center" onClick={() => setTarget({ kind: "delete", person: p })}>
            {label}
          </Button>
        );
      },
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
      {/* The title "Users" and the tabs come from ../layout.tsx (C9 and C11 as tabs). */}
      <p className="max-w-prose text-sm text-muted-foreground">{C11_TEXT.intro}</p>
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
      <RequestSheet target={target} onBlock={onBlock} onUnblock={onUnblock} onDelete={onDelete} onClose={() => setTarget(null)} />
    </div>
  );
}
