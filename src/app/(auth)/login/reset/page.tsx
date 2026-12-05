// `/login/reset`: the page a reset link opens (FR-ACC-08, R7d-g A). The token comes from Neon Auth.
// The R7d view (gate 1 approved 4 Dec 2026, R7d.11). With no token: the reason and "Back to sign in" (BR-18).
import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetView } from "../view";
import { setNewPassword } from "../actions";

export const metadata: Metadata = { title: "Set a password · ThesIsko" };

async function Reset({ searchParams }: { searchParams: PageProps<"/login/reset">["searchParams"] }) {
  const { token } = await searchParams;
  return <ResetView token={typeof token === "string" ? token : ""} setPassword={setNewPassword} />;
}

export default function ResetPage({ searchParams }: PageProps<"/login/reset">) {
  return (
    <Suspense fallback={null}>
      <Reset searchParams={searchParams} />
    </Suspense>
  );
}
