"use client";
// The markup of the user accounts screen (C9, design/screens/C9.md, FR-ACC-05, FR-ACC-06, BR-03, BR-18, UX-033,
// Task R7d.9). `page.tsx` loads `listUsers` and passes plain data and the 3 old server actions here. /lab renders this
// view with mock props. This file composes patterns only. It imports nothing from src/server except types.
// Regions: the user list (queue table, role chips ?r=), Add and Edit in the 480 px side sheet (R7b-c A). "Add faculty"
// is the one maroon action (G1). The one-role rule (BR-03) shows in the side sheet's role field only.
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { BlockedAction } from "@/components/patterns/blocked-action";
import { ConfirmDialog } from "@/components/patterns/dialog";
import { EmptyState } from "@/components/patterns/empty-state";
import { FilterChips } from "@/components/patterns/filter-chips";
import { FormFeedback, PendingButton, type FormFeedbackState } from "@/components/patterns/form-feedback";
import { FormField, control } from "@/components/patterns/form-field";
import { QueueTable, type QueueColumn } from "@/components/patterns/queue-table";
import { SheetClose, SideSheet } from "@/components/patterns/side-sheet";
import { StatusPill } from "@/components/patterns/status";
import { useToast } from "@/components/patterns/toast";
import { Button } from "@/components/ui/button";
import { withQuery } from "../_lib/student-filters";
import { ROLE_FILTERS, type RoleFilter } from "./filters";

type Role = "student" | "adviser" | "panel_member" | "coordinator";

export const ROLE_LABEL: Record<Role, string> = { student: "Student", adviser: "Adviser", panel_member: "Panel Member", coordinator: "Coordinator" };
const CHIP_LABEL: Record<RoleFilter, string> = { all: "All", adviser: "Advisers", panel_member: "Panel Members", coordinator: "Coordinators", student: "Students" };

export const C9_TEXT = {
  none: { title: "No faculty yet.", body: "Add Advisers and Panel Members before you create Student accounts." },
  noMatch: "No users match this filter.",
  oneRole: "One role for each account (BR-03). A role cannot change after the account acts in it.",
  ownRole: "You cannot change your own role.",
  ownDeactivate: "You cannot deactivate your own account.",
  studentRole: "A Student account keeps the Student role. Student accounts come from the Students page.",
  added: "Account made. The user gets the sign-in email.",
  saved: "Saved.",
} as const;

export type C9User = { id: string; fullName: string; email: string; role: Role; isActive: boolean };
type FormResult = { ok?: string; error?: string };
type Action = (prev: FormResult, form: FormData) => Promise<FormResult>;

export type UsersViewProps = {
  users: C9User[];
  /** The signed-in Coordinator: the data layer refuses a change of their own role and their own deactivation. */
  selfId: string;
  filter: RoleFilter;
  base: string;
  onAdd: Action;
  onUpdate: Action;
  onSetActive: Action;
  /** Lab only: open a side sheet for a still shot. */
  sheet?: "add" | { edit: string };
};

const STAFF: Role[] = ["adviser", "panel_member", "coordinator"];

/** What the Edit sheet allows for one account, with the reason of each limit (BR-18). The data layer checks again. */
export function editLimits(u: C9User, selfId: string): { roles: Role[]; roleReason: string | null; activeReason: string | null } {
  const self = u.id === selfId;
  if (u.role === "student") return { roles: ["student"], roleReason: C9_TEXT.studentRole, activeReason: null };
  return { roles: self ? [u.role] : STAFF, roleReason: self ? C9_TEXT.ownRole : null, activeReason: self ? C9_TEXT.ownDeactivate : null };
}

/** The role field with the one-role rule as its hint (BR-03). Only the side sheets show it. */
export function RoleField({ id, roles, defaultValue, reason }: { id: string; roles: Role[]; defaultValue: Role; reason?: string | null }) {
  return (
    <FormField label="Role" id={id} hint={reason ?? C9_TEXT.oneRole} lines={2}>
      <select name="role" defaultValue={defaultValue} disabled={roles.length === 1} className={control.select}>
        {roles.map((r) => (
          <option key={r} value={r}>
            {ROLE_LABEL[r]}
          </option>
        ))}
      </select>
    </FormField>
  );
}

/** Runs one action, shows its error in the form slot, and on success closes, toasts and refreshes. */
function useSubmit(done: (message: string) => void) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [state, setState] = useState<FormFeedbackState>({ status: "idle" });
  const submit = (action: Action, data: FormData, message: string) =>
    start(async () => {
      setState({ status: "pending" });
      const res = await action({}, data);
      if (res.error) return setState({ status: "error", message: res.error });
      setState({ status: "idle" });
      done(message);
      router.refresh();
    });
  return { pending, state, setState, submit };
}

function AddFaculty({ onAdd, defaultOpen }: { onAdd: Action; defaultOpen: boolean }) {
  const id = useId();
  const toast = useToast();
  const [open, setOpen] = useState(defaultOpen);
  const { pending, state, setState, submit } = useSubmit((m) => {
    setOpen(false);
    toast.show({ label: m, tone: "done" });
  });
  return (
    <SideSheet
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setState({ status: "idle" });
      }}
      title="Add faculty"
      trigger={<Button type="button">Add faculty</Button>}
      footer={
        <>
          <PendingButton pending={pending} label="Add user" pendingLabel="Adding…" form={`${id}-form`} />
          <SheetClose render={<Button type="button" variant="ghost" />}>Cancel</SheetClose>
        </>
      }
    >
      <form
        id={`${id}-form`}
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit(onAdd, new FormData(e.currentTarget), C9_TEXT.added);
        }}
      >
        <FormField label="Full name" id={`${id}-name`} reserve={false}>
          <input name="fullName" required autoComplete="off" className={control.input} />
        </FormField>
        <FormField label="Email address" id={`${id}-email`} hint="The system sends emails only to this address (FR-NTF-08).">
          <input name="email" type="email" required autoComplete="off" className={control.input} />
        </FormField>
        {/* C9.md: faculty only. Student accounts come from the Students page (FR-ACC-04). */}
        <RoleField id={`${id}-role`} roles={["adviser", "panel_member"]} defaultValue="adviser" />
        <FormFeedback state={state} id={id} lines={2} />
      </form>
    </SideSheet>
  );
}

// The Edit sheet stays mounted and opens from closed, as "Add faculty" does. Mounted already open, the Base UI focus
// loop let Tab leave the sheet after Cancel (keyboard walk R7d.10, 4 Dec 2026).
function EditUser({ user, open, selfId, onUpdate, onSetActive, onClose }: { user: C9User | null; open: boolean; selfId: string; onUpdate: Action; onSetActive: Action; onClose: () => void }) {
  const id = useId();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const { pending, state, setState, submit } = useSubmit((m) => {
    onClose();
    toast.show({ label: m, tone: "done" });
  });
  const limits = user ? editLimits(user, selfId) : null;
  const flip = user?.isActive ? "Deactivate account" : "Reactivate account";
  return (
    <SideSheet
      open={open && !!user}
      onOpenChange={(o) => {
        if (o) return;
        setState({ status: "idle" });
        onClose();
      }}
      title={user ? `Edit ${user.fullName}` : "Edit"}
      footer={
        <>
          <PendingButton pending={pending} label="Save" pendingLabel="Saving…" form={`${id}-form`} />
          <SheetClose render={<Button type="button" variant="ghost" />}>Cancel</SheetClose>
        </>
      }
    >
      {user && limits ? (
        <div key={user.id}>
          <form
            id={`${id}-form`}
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              data.set("userId", user.id);
              // A disabled select sends nothing: keep the current role.
              if (!data.get("role")) data.set("role", user.role);
              submit(onUpdate, data, C9_TEXT.saved);
            }}
          >
            <FormField label="Full name" id={`${id}-name`} reserve={false}>
              <input name="fullName" required defaultValue={user.fullName} autoComplete="off" className={control.input} />
            </FormField>
            <FormField label="Email address" id={`${id}-email`} hint="The system sends emails only to this address (FR-NTF-08).">
              <input name="email" type="email" required defaultValue={user.email} autoComplete="off" className={control.input} />
            </FormField>
            <RoleField id={`${id}-role`} roles={limits.roles} defaultValue={user.role} reason={limits.roleReason} />
            <FormFeedback state={state} id={id} lines={2} />
          </form>
          <section aria-label="Account status" className="mt-6 flex flex-col items-start gap-2 border-t border-border pt-4">
            <p className="text-sm text-muted-foreground">{user.isActive ? "A deactivated account cannot sign in." : "This account is deactivated."}</p>
            {limits.activeReason ? (
              <BlockedAction variant="secondary" reason={limits.activeReason}>
                {flip}
              </BlockedAction>
            ) : (
              <Button type="button" variant={user.isActive ? "return" : "outline"} onClick={() => setConfirm(true)}>
                {flip}
              </Button>
            )}
          </section>
          <ConfirmDialog
            open={confirm}
            onOpenChange={setConfirm}
            title={user.isActive ? `Deactivate ${user.fullName}?` : `Reactivate ${user.fullName}?`}
            body={user.isActive ? "The user can no longer sign in. The records stay." : "The user can sign in again with the same role."}
            confirmLabel={user.isActive ? "Deactivate" : "Reactivate"}
            onConfirm={async () => {
              const data = new FormData();
              data.set("userId", user.id);
              data.set("active", user.isActive ? "false" : "true");
              const res = await onSetActive({}, data);
              if (res.error) return { error: res.error };
              setConfirm(false);
              onClose();
              toast.show({ label: res.ok ?? C9_TEXT.saved, tone: "done" });
            }}
          />
        </div>
      ) : null}
    </SideSheet>
  );
}

export function UsersView({ users, selfId, filter, base, onAdd, onUpdate, onSetActive, sheet }: UsersViewProps) {
  const router = useRouter();
  // `editing` keeps the last user while the sheet slides out; `open` drives the sheet.
  const [editing, setEditing] = useState<string | null>(typeof sheet === "object" ? sheet.edit : null);
  const [open, setOpen] = useState(typeof sheet === "object");
  const faculty = users.some((u) => u.role === "adviser" || u.role === "panel_member");
  const rows = users.filter((u) => filter === "all" || u.role === filter);
  const current = users.find((u) => u.id === editing) ?? null;
  const add = <AddFaculty onAdd={onAdd} defaultOpen={sheet === "add"} />;
  const columns: QueueColumn<C9User>[] = [
    { key: "name", label: "Name", width: "240px", text: (u) => u.fullName, render: (u) => <span className="font-medium">{u.fullName}</span> },
    { key: "role", label: "Role", width: "140px", text: (u) => ROLE_LABEL[u.role] },
    { key: "email", label: "Email address", long: true, text: (u) => u.email },
    { key: "status", label: "Status", width: "160px", render: (u) => (u.isActive ? <StatusPill tone="active" label="Active" /> : <StatusPill tone="locked" label="Deactivated" />) },
  ];
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-foreground">Users</h1>
        {faculty ? add : null}
      </div>
      {faculty ? null : (
        <div className="rounded-card border border-border bg-card px-(--cell-pad-x)">
          <EmptyState title={C9_TEXT.none.title} body={C9_TEXT.none.body} action={add} />
        </div>
      )}
      <div className="flex flex-col gap-4">
        <FilterChips
          label="Filter by role"
          chips={ROLE_FILTERS.map((f) => ({ label: CHIP_LABEL[f], href: withQuery(base, "r", f), current: f === filter, count: users.filter((u) => f === "all" || u.role === f).length }))}
        />
        <QueueTable
          caption="Users"
          columns={columns}
          rows={rows}
          rowKey={(u) => u.id}
          density="compact"
          action={(u) => ({
            label: "Edit",
            onClick: () => {
              setEditing(u.id);
              setOpen(true);
            },
          })}
          actionLabel="Edit"
          empty={<EmptyState title={C9_TEXT.noMatch} />}
        />
      </div>
      <EditUser
        user={current}
        open={open}
        selfId={selfId}
        onUpdate={onUpdate}
        onSetActive={onSetActive}
        onClose={() => {
          setOpen(false);
          router.refresh();
        }}
      />
    </div>
  );
}
