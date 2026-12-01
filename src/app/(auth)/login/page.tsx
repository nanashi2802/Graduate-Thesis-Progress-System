// `/login` (SITEMAP §3, FR-ACC-01, D-23). R7d (issue #89): the split brand panel; #88 adds the new messages.
import type { Metadata } from "next";
import { Suspense } from "react";
import { loginErrorMessage } from "./errors";
import { LoginView } from "./view";

export const metadata: Metadata = { title: "Sign in · ThesIsko" };

async function Login({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { error } = await searchParams;
  return <LoginView redirectError={loginErrorMessage(error)} />;
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <Suspense fallback={<LoginView redirectError={null} />}>
      <Login searchParams={searchParams} />
    </Suspense>
  );
}
