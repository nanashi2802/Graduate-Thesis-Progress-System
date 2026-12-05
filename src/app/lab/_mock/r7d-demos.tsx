"use client";
// Lab-only wrappers of the R7d views (Task R7d.6 on). Each wrapper renders the real view with mock actions: a server
// lab page cannot pass a plain function into a client part. The actions wait 600 ms and change nothing.
// Mock data only, no server import (eslint rule for src/app/lab).
import type { ComponentProps } from "react";
import { LoginView, ResetView, type AuthFormState } from "@/app/(auth)/login/view";
import { auditCsv } from "@/app/coordinator/audit/csv";
import { AuditView } from "@/app/coordinator/audit/view";
import { StudentsView } from "@/app/coordinator/students/view";
import { UsersView } from "@/app/coordinator/users/view";
import { wait } from "./r7-demos";

const WRONG = "The email address or the password is not correct.";
const SENT = "If this address has an account, an email with a reset link is on its way.";

/** LOGIN with mock actions: "Sign in" answers with the wrong-password error, "Send reset link" with the sent message. */
export function LoginDemo({ urlError, forgotOpen }: { urlError: string | null; forgotOpen?: boolean }) {
  return (
    <LoginView
      embedded
      className="min-h-[760px] rounded-card"
      urlError={urlError}
      forgotOpen={forgotOpen}
      signIn={async (): Promise<AuthFormState> => {
        await wait();
        return { error: WRONG };
      }}
      requestReset={async (): Promise<AuthFormState> => {
        await wait();
        return { message: SENT };
      }}
      onGoogle={() => {}}
    />
  );
}

/** `/login/reset` with a mock action that answers with the expired-link error. */
export function ResetDemo({ token }: { token: string }) {
  return (
    <ResetView
      embedded
      className="min-h-[600px] rounded-card"
      token={token}
      setPassword={async (): Promise<AuthFormState> => {
        await wait();
        return { error: "This reset link is not valid or has expired. Ask for a new one." };
      }}
    />
  );
}

/** C2 with a mock create action: an email with "taken" answers with the duplicate error, else the account is made. */
export function C2Demo(props: Omit<ComponentProps<typeof StudentsView>, "onCreate" | "onTitle">) {
  return (
    <StudentsView
      {...props}
      onTitle={async () => {
        await wait();
        return { ok: "Title saved." };
      }}
      onCreate={async (_prev, form) => {
        await wait();
        return String(form.get("email") ?? "").includes("taken") ? { error: "An account with this email address already exists." } : { ok: "made" };
      }}
    />
  );
}

/** C9 with mock actions: an email with "taken" gets the duplicate error; every other change "saves". */
export function C9Demo(props: Omit<ComponentProps<typeof UsersView>, "onAdd" | "onUpdate" | "onSetActive">) {
  const save = async (_prev: { ok?: string; error?: string }, form: FormData) => {
    await wait();
    return String(form.get("email") ?? "").includes("taken") ? { error: "An account with this email address already exists." } : { ok: "Saved." };
  };
  return (
    <UsersView
      {...props}
      onAdd={save}
      onUpdate={save}
      onSetActive={async (_prev, form) => {
        await wait();
        return { ok: form.get("active") === "true" ? "Account reactivated." : "Account deactivated. The user can no longer sign in to the portal." };
      }}
    />
  );
}

/** C10 with a mock export: the CSV of the rows on the page. */
export function C10Demo(props: Omit<ComponentProps<typeof AuditView>, "onExport">) {
  return (
    <AuditView
      {...props}
      onExport={async () => {
        await wait();
        return { csv: auditCsv(props.rows) };
      }}
    />
  );
}
