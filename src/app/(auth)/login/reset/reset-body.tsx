// The body of `/login/reset` (FR-ACC-08). Neon Auth checks the link when the user clicks it. A used or
// expired link arrives with `error=INVALID_TOKEN` and no token, so the page says so at once (issue #91).
import Link from "next/link";
import { ResetForm } from "./reset-form";

export async function ResetBody({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { token, error } = await searchParams;
  if (typeof token === "string" && token && !error) return <ResetForm token={token} />;
  return (
    <div className="flex flex-col gap-3 text-sm">
      <p role="alert" className="text-destructive">
        This reset link is not valid or has expired.
      </p>
      <p>
        Use <strong>Forgot password</strong> on the sign-in page to get a new link.
      </p>
      <Link href="/login" className="underline">
        Go to sign in
      </Link>
    </div>
  );
}
