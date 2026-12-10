"use client";
// The markup of the user accounts screen (C9, design/screens/C9.md, FR-ACC-05, FR-ACC-06, BR-03, BR-18, UX-033,
// Task R7d.9). `page.tsx` loads `listUsers` and passes plain data and the 3 old server actions here. /lab renders this
// view with mock props. This file composes patterns only. It imports nothing from src/server except types.
// Regions: the user list (queue table, role chips ?r=), Add and Edit in the 480 px side sheet (R7b-c A). "Add faculty"
// is the one maroon action (G1). The one-role rule (BR-03) shows in the side sheet's role field only.
// Issue #91: the account rights block (BR-18), the failed-email flag (FR-NTF-07, BR-17), the question before an
// email change, and the server's own result message in the toast (FR-ACC-08).
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { BlockedAction } from "@/components/patterns/blocked-action";
import { ConfirmDialog, type ConfirmCopy } from "@/components/patterns/dialog";
import { EmptyState } from "@/components/patterns/empty-state";
import { FilterChips } from "@/components/patterns/filter-chips";
import { Flag } from "@/components/patterns/flag";
import { FormFeedback, PendingButton, type FormFeedbackState } from "@/components/patterns/form-feedback";
import { FormField, control } from "@/components/patterns/form-field";
import { QueueTable, type QueueColumn } from "@/components/patterns/queue-table";
import { SheetClose, SideSheet } from "@/components/patterns/side-sheet";
import { StatusPill } from "@/components/patterns/status";
import { useToast } from "@/components/patterns/toast";
import { Button } from "@/components/patterns/button";
import { withQuery } from "../_lib/student-filters";
import { emailChangeCopy, resetPasswordCopy } from "./copy";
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
  emailHint: "The system sends emails only to this address (FR-NTF-08).",
  privacy: {
    blocked: "This account is blocked after a privacy request. Unblock it on Privacy first.",
    deleted: "This account is deleted after a privacy request.",
  },
} as const;

// The Status column. A privacy state wins over Deactivated: it is the stronger stop (FR-PRV-04).
const statusOf = (u: C9User) => (u.privacy === "deleted" ? "Deleted" : u.privacy === "blocked" ? "Blocked" : u.isActive ? "Active" : "Deactivated");

export type C9User = {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  isActive: boolean;
  /** Blocked or deleted on C11 after a privacy request (FR-PRV-04, FR-PRV-05). C9 marks it; only C11 changes it. */
  privacy?: "blocked" | "deleted";
  /** The user has a Neon Auth sign-in, so an email change ends the old access. */
  hasSignIn: boolean;
  /** The line for a last email that did not send (`emailProblemLine`). */
  emailProblem?: string;
};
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
  /** D-32: the Coordinator sets the default password for a user who cannot reach their email. */
  onResetPassword: Action;
  /** Issue #91: why this Coordinator cannot add users or change sign-in addresses (`accountRights`, BR-18). */
  blockedReason?: string;
  /** Lab only: open a side sheet for a still shot. */
  sheet?: "add" | { edit: string };
};

const STAFF: Role[] = ["adviser", "panel_member", "coordinator"];

/** Why "Reset password" is blocked for one account, or null (BR-18). The data layer checks again. */
export function resetReason(u: C9User, selfId: string, blockedReason?: string): string | null {
  if (u.id === selfId) return "You cannot reset your own password here. Use Account settings.";
  if (!u.hasSignIn) return "This account has no sign-in to reset.";
  return blockedReason ?? null;
}

/** What the Edit sheet allows for one account, with the reason of each limit (BR-18). The data layer checks again. */
export function editLimits(u: C9User, selfId: string): { roles: Role[]; roleReason: string | null; activeReason: string | null } {
  const self = u.id === selfId;
  if (u.role === "student") return { roles: ["student"], roleReason: C9_TEXT.studentRole, activeReason: null };
  return { roles: self ? [u.role] : STAFF, roleReason: self ? C9_TEXT.ownRole : null, activeReason: self ? C9_TEXT.ownDeactivate : null };
}

/** The email field. With a reason it is read-only, and the reason is its hint (BR-18). */
export function EmailField({ id, defaultValue, blockedReason }: { id: string; defaultValue?: string; blockedReason?: string }) {
  return (
    <FormField label="Email address" id={id} hint={blockedReason ?? C9_TEXT.emailHint} lines={2}>
      <input name="email" type="email" required defaultValue={defaultValue} readOnly={blockedReason !== undefined} autoComplete="off" className={control.input} />
    </FormField>
  );
}

/** The question before a save that changes the address, or null. The server compares the same way (trim, lower case). */
export function emailChange(user: C9User, selfId: string, typed: string): ConfirmCopy | null {
  if (typed.trim().toLowerCase() === user.email) return null;
  return emailChangeCopy({ self: user.id === selfId, hasSignIn: user.hasSignIn });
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
      // The server's text can say more than "saved", for example that a link did not send (FR-ACC-08).
      done(res.ok ?? message);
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
        <EmailField id={`${id}-email`} />
        {/* C9.md: faculty only. Student accounts come from the Students page (FR-ACC-04). */}
        <RoleField id={`${id}-role`} roles={["adviser", "panel_member"]} defaultValue="adviser" />
        <FormFeedback state={state} id={id} lines={2} />
      </form>
    </SideSheet>
  );
}

// The Edit sheet stays mounted and opens from closed, as "Add faculty" does. Mounted already open, the Base UI focus
// loop let Tab leave the sheet after Cancel (keyboard walk R7d.10, 4 Dec 2026).
type EditUserProps = { user: C9User | null; open: boolean; selfId: string; blockedReason?: string; onUpdate: Action; onSetActive: Action; onResetPassword: Action; onClose: () => void };

function EditUser({ user, open, selfId, blockedReason, onUpdate, onSetActive, onResetPassword, onClose }: EditUserProps) {
  const id = useId();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  /** A save that waits for the answer to the email-change question. */
  const [held, setHeld] = useState<{ data: FormData; copy: ConfirmCopy } | null>(null);
  const { pending, state, setState, submit } = useSubmit((m) => {
    onClose();
    toast.show({ label: m, tone: "done" });
  });
  const limits = user ? editLimits(user, selfId) : null;
  const why = user ? resetReason(user, selfId, blockedReason) : null;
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
          {user.emailProblem ? <Flag className="mb-4">{user.emailProblem}</Flag> : null}
          <form
            id={`${id}-form`}
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              data.set("userId", user.id);
              // A disabled select sends nothing: keep the current role.
              if (!data.get("role")) data.set("role", user.role);
              const copy = emailChange(user, selfId, String(data.get("email") ?? ""));
              if (copy) setHeld({ data, copy });
              else submit(onUpdate, data, C9_TEXT.saved);
            }}
          >
            <FormField label="Full name" id={`${id}-name`} reserve={false}>
              <input name="fullName" required defaultValue={user.fullName} autoComplete="off" className={control.input} />
            </FormField>
            <EmailField id={`${id}-email`} defaultValue={user.email} blockedReason={blockedReason} />
            <RoleField id={`${id}-role`} roles={limits.roles} defaultValue={user.role} reason={limits.roleReason} />
            <FormFeedback state={state} id={id} lines={2} />
          </form>
          <section aria-label="Password" className="mt-6 flex flex-col items-start gap-2 border-t border-border pt-4">
            <p className="text-sm text-muted-foreground">For a user who cannot reach their email. The password becomes the default password, and the user is signed out.</p>
            {why ? (
              <BlockedAction variant="secondary" reason={why}>
                Reset password
              </BlockedAction>
            ) : (
              <Button type="button" variant="outline" onClick={() => setResetOpen(true)}>
                Reset password
              </Button>
            )}
          </section>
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
            {...resetPasswordCopy(user.fullName)}
            open={resetOpen}
            onOpenChange={setResetOpen}
            onConfirm={async () => {
              const data = new FormData();
              data.set("userId", user.id);
              const res = await onResetPassword({}, data);
              if (res.error) return { error: res.error };
              setResetOpen(false);
              onClose();
              toast.show({ label: res.ok ?? C9_TEXT.saved, tone: "done" });
            }}
          />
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
          {held ? (
            <ConfirmDialog
              {...held.copy}
              open
              onOpenChange={(o) => !o && setHeld(null)}
              onConfirm={async () => {
                const res = await onUpdate({}, held.data);
                if (res.error) return { error: res.error };
                setHeld(null);
                onClose();
                toast.show({ label: res.ok ?? C9_TEXT.saved, tone: "done" });
              }}
            />
          ) : null}
        </div>
      ) : null}
    </SideSheet>
  );
}

export function UsersView({ users, selfId, filter, base, onAdd, onUpdate, onSetActive, onResetPassword, blockedReason, sheet }: UsersViewProps) {
  const router = useRouter();
  // `editing` keeps the last user while the sheet slides out; `open` drives the sheet.
  const [editing, setEditing] = useState<string | null>(typeof sheet === "object" ? sheet.edit : null);
  const [open, setOpen] = useState(typeof sheet === "object");
  const faculty = users.some((u) => u.role === "adviser" || u.role === "panel_member");
  const rows = users.filter((u) => filter === "all" || u.role === filter);
  const current = users.find((u) => u.id === editing) ?? null;
  const add = blockedReason ? <BlockedAction reason={blockedReason} wrapperClassName="sm:items-end">Add faculty</BlockedAction> : <AddFaculty onAdd={onAdd} defaultOpen={sheet === "add"} />;
  const columns: QueueColumn<C9User>[] = [
    {
      key: "name",
      label: "Name",
      width: "240px",
      text: (u) => u.fullName,
      render: (u) => (
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate font-medium">{u.fullName}</span>
          {u.emailProblem ? <Flag compact>{u.emailProblem}</Flag> : null}
        </span>
      ),
    },
    { key: "role", label: "Role", width: "140px", text: (u) => ROLE_LABEL[u.role] },
    { key: "email", label: "Email address", long: true, text: (u) => u.email },
    { key: "status", label: "Status", width: "160px", render: (u) => <StatusPill tone={statusOf(u) === "Active" ? "active" : "locked"} label={statusOf(u)} /> },
  ];
  return (
    <div className="flex flex-col gap-8">
      {/* The title "Users" and the tabs come from layout.tsx (C9 and C11 as tabs). */}
      {faculty ? <div className="flex justify-end">{add}</div> : null}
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
            reason: u.privacy ? C9_TEXT.privacy[u.privacy] : undefined,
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
        blockedReason={blockedReason}
        onUpdate={onUpdate}
        onSetActive={onSetActive}
        onResetPassword={onResetPassword}
        onClose={() => {
          setOpen(false);
          router.refresh();
        }}
      />
    </div>
  );
}
