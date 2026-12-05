"use client";
// The live LOGIN (R7d.11, gate 1 approved 4 Dec 2026): `LoginView` with the real actions and Neon Auth for Google
// (FR-ACC-01, D-23). The page stays static: `?error=` (issue #88) and `?next=` (issue #93) are read in the browser.
// The server snapshot is null, so the first render matches the static page; the message fills the fixed feedback slot.
import { createAuthClient } from "@neon/auth/next";
import { useSyncExternalStore } from "react";
import { requestReset, signInWithEmail } from "./actions";
import { loginErrorMessage } from "./errors";
import { LoginView } from "./view";

const authClient = createAuthClient();
// The address does not change while the page is open.
const noSubscribe = () => () => {};

export function LoginForm() {
  const urlError = useSyncExternalStore(noSubscribe, () => loginErrorMessage(new URLSearchParams(window.location.search).get("error") ?? undefined), () => null);
  return (
    <LoginView
      urlError={urlError}
      signIn={signInWithEmail}
      requestReset={requestReset}
      onGoogle={(callbackURL) => authClient.signIn.social({ provider: "google", callbackURL })}
    />
  );
}
