"use client";
// Lab-only wrappers of the R7d views (Task R7d.6 on). Each wrapper renders the real view with mock actions: a server
// lab page cannot pass a plain function into a client part. The actions wait 600 ms and change nothing.
// Mock data only, no server import (eslint rule for src/app/lab).
import type { ComponentProps } from "react";
import { LoginView, ResetView, type AuthFormState, type PhotoTreatment } from "@/app/(auth)/login/view";
import { auditCsv } from "@/app/coordinator/audit/csv";
import { ClearanceView } from "@/app/coordinator/clearance/view";
import { CommitteesView } from "@/app/coordinator/committees/view";
import { TemplatesView } from "@/app/coordinator/templates/view";
import { SubmissionRecord, type SubmissionRecordProps } from "@/app/_components/submission/view";
import { DefenseView } from "@/app/coordinator/defense/[defenseId]/view";
import { DocumentsView } from "@/app/coordinator/documents/view";
import { ScheduleView } from "@/app/coordinator/schedule/view";
import { AuditView } from "@/app/coordinator/audit/view";
import { StudentsView } from "@/app/coordinator/students/view";
import { RESET_DONE } from "@/app/coordinator/users/copy";
import { UsersView } from "@/app/coordinator/users/view";
import { LabPdf, useFakePdf } from "./r5-demos";
import { wait } from "./r7-demos";

const WRONG = "The email address or the password is not correct.";
const SENT = "If this address has an account, an email with a reset link is on its way.";

/** LOGIN with mock actions: "Sign in" answers with the wrong-password error, "Send reset link" with the sent message. */
export function LoginDemo({ urlError, forgotOpen, photoTreatment }: { urlError: string | null; forgotOpen?: boolean; photoTreatment: PhotoTreatment }) {
  return (
    <LoginView
      embedded
      className="min-h-[760px] rounded-card"
      photoTreatment={photoTreatment}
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
export function ResetDemo({ token, photoTreatment }: { token: string; photoTreatment: PhotoTreatment }) {
  return (
    <ResetView
      embedded
      className="min-h-[600px] rounded-card"
      photoTreatment={photoTreatment}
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
export function C9Demo(props: Omit<ComponentProps<typeof UsersView>, "onAdd" | "onUpdate" | "onSetActive" | "onResetPassword">) {
  const save = async (_prev: { ok?: string; error?: string }, form: FormData) => {
    await wait();
    return String(form.get("email") ?? "").includes("taken") ? { error: "An account with this email address already exists." } : { ok: "Saved." };
  };
  return (
    <UsersView
      {...props}
      onAdd={save}
      onUpdate={save}
      onResetPassword={async () => {
        await wait();
        return { ok: RESET_DONE };
      }}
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

// A fake phone photo of a scan, for the image path of the scan viewer (D-18).
const FAKE_PHOTO =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1270" font-family="serif" font-size="34"><rect width="900" height="1270" fill="#fdfcf8"/><text x="80" y="140">FAKE SCAN (mock data)</text><text x="80" y="230">Proposal Defense Endorsement</text><text x="80" y="1100">Signature: ______________</text></svg>',
  );

/** C4 with mock actions. `scan`: a fake PDF, a fake photo, or a link that does not load. */
export function C4Demo({ scan = "pdf", ...props }: Omit<ComponentProps<typeof DocumentsView>, "onReview" | "onSetOutside" | "onScanUrl"> & { scan?: "pdf" | "image" | "broken" }) {
  const pdf = useFakePdf("file");
  if (!pdf) return <p className="text-sm text-muted-foreground">Opening the file…</p>;
  const link = { pdf: { url: pdf, mimeType: "application/pdf" }, image: { url: FAKE_PHOTO, mimeType: "image/png" }, broken: { url: "/lab/no-such-scan.png", mimeType: "image/png" } }[scan];
  return (
    <DocumentsView
      {...props}
      onReview={async () => {
        await wait();
        return { ok: "Saved." };
      }}
      onSetOutside={async () => {
        await wait();
        return { ok: true };
      }}
      onScanUrl={async () => link}
    />
  );
}

const saved = async () => {
  await wait();
  return { ok: "Saved." };
};

export function C5Demo(props: Omit<ComponentProps<typeof ScheduleView>, "onConfirm" | "onReturn" | "onRecordCopies" | "onCheckCopies">) {
  return <ScheduleView {...props} onConfirm={saved} onReturn={saved} onRecordCopies={saved} onCheckCopies={saved} />;
}

export function C6Demo(props: Omit<ComponentProps<typeof DefenseView>, "onVerifySheet" | "onMinutes" | "onClose" | "onCertify" | "onScanUrl" | "onRequestScan" | "onConfirmScan">) {
  const pdf = useFakePdf("file");
  if (!pdf) return <p className="text-sm text-muted-foreground">Opening the file…</p>;
  return (
    <DefenseView
      {...props}
      onVerifySheet={saved}
      onMinutes={saved}
      onClose={saved}
      onCertify={saved}
      onScanUrl={async () => ({ url: pdf, mimeType: "application/pdf" })}
      // The lab uploads nothing: the upload stops with a message.
      onRequestScan={async () => ({ error: "The lab does not upload files." })}
      onConfirmScan={async () => ({ ok: true as const })}
    />
  );
}

export function C7Demo(props: Omit<ComponentProps<typeof ClearanceView>, "onVerify" | "onReview" | "onSetOutside" | "onClose" | "onScanUrl">) {
  const pdf = useFakePdf("file");
  if (!pdf) return <p className="text-sm text-muted-foreground">Opening the file…</p>;
  return (
    <ClearanceView
      {...props}
      onVerify={saved}
      onReview={saved}
      onSetOutside={async () => {
        await wait();
        return { ok: true };
      }}
      onClose={saved}
      onScanUrl={async () => ({ url: pdf, mimeType: "application/pdf" })}
    />
  );
}

export function C3Demo(props: Omit<ComponentProps<typeof CommitteesView>, "onPropose" | "onAnswer" | "onRemove" | "onAppoint" | "onAdvance">) {
  return <CommitteesView {...props} onPropose={saved} onAnswer={saved} onRemove={saved} onAppoint={saved} onAdvance={saved} />;
}

export function C8Demo(props: Omit<ComponentProps<typeof TemplatesView>, "onSave" | "onTarget">) {
  return <TemplatesView {...props} onSave={saved} onTarget={saved} />;
}

/** SV with the fake PDF in place of the signed link of the locked commit. */
export function SVDemo(props: Omit<SubmissionRecordProps, "manuscript">) {
  return <SubmissionRecord {...props} manuscript={props.lockedOrdinal === null ? undefined : <LabPdf />} />;
}
