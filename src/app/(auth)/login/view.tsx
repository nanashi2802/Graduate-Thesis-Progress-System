// `/login` view (R7d, spec §5.2): patterns only. page.tsx maps `?error=` to the message.
import { AuthShell } from "@/app/(auth)/_components/auth-shell";
import { LoginForm } from "./login-form";
import { LOGIN_TEXT } from "./messages";

export function LoginView({ redirectError }: { redirectError: string | null }) {
  return (
    <AuthShell>
      <h1 className="font-serif text-2xl font-semibold text-foreground">{LOGIN_TEXT.title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{LOGIN_TEXT.subtitle}</p>
      <div className="mt-8">
        <LoginForm redirectError={redirectError} />
      </div>
    </AuthShell>
  );
}
