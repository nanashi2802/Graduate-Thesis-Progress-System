// `/login` (SITEMAP §3, FR-ACC-01, D-23, design/screens/LOGIN.md). The R7d view (gate 1 approved 4 Dec 2026, R7d.11).
// A static page: the client part reads `?error=` and `?next=`.
import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in · ThesIsko" };

export default function LoginPage() {
  return <LoginForm />;
}
