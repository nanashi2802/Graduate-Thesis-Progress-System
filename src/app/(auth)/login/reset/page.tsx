// `/login/reset`: the page a reset link opens (FR-ACC-08). The token comes from Neon Auth. R7d: the LOGIN shell.
import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/app/(auth)/_components/auth-shell";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Set a password · ThesIsko" };

async function Form({ searchParams }: { searchParams: PageProps<"/login/reset">["searchParams"] }) {
  const { token } = await searchParams;
  return <ResetForm token={typeof token === "string" ? token : ""} />;
}

export default function ResetPage({ searchParams }: PageProps<"/login/reset">) {
  return (
    <AuthShell>
      <h1 className="font-serif text-2xl font-semibold text-foreground">Set a password</h1>
      <div className="mt-8">
        <Suspense fallback={null}>
          <Form searchParams={searchParams} />
        </Suspense>
      </div>
    </AuthShell>
  );
}
