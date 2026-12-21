"use client";

import { useState, useSyncExternalStore } from "react";
import { safeNextPath } from "@/lib/redirect";
import { supabaseBrowser } from "@/lib/supabase/client";
import { T, useT } from "@/lib/i18n";

const noSubscribe = () => () => {};
// Tombol Google baru tampil setelah provider Google diaktifkan di Supabase (lihat docs/SETUP-PHASE3.md).
const GOOGLE = process.env.NEXT_PUBLIC_GOOGLE_LOGIN === "1";

export function LoginForm() {
  const t = useT();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  // ?failed=1 datang dari /auth/callback ketika tautan login tidak berlaku. Dibaca di browser; di server selalu false.
  const linkFailed = useSyncExternalStore(
    noSubscribe,
    () => new URLSearchParams(window.location.search).get("failed") === "1",
    () => false,
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const redirect = new URL("/auth/callback", window.location.origin);
    redirect.searchParams.set("next", safeNextPath(new URLSearchParams(window.location.search).get("next")));
    const { error } = await supabaseBrowser().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirect.toString() },
    });
    setState(error ? "error" : "sent");
  }

  async function google() {
    setState("sending");
    const redirect = new URL("/auth/callback", window.location.origin);
    redirect.searchParams.set("next", safeNextPath(new URLSearchParams(window.location.search).get("next")));
    const { error } = await supabaseBrowser().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: redirect.toString() },
    });
    if (error) setState("error");
  }

  if (state === "sent") {
    return (
      <div className="result ok">
        <h3><T>{"Check your email"}</T></h3>
        <p>
          <T>{"We sent a sign-in link to"}</T>{" "}<strong>{email}</strong><T>{". Open that link on this device."}</T>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="stack">
      {GOOGLE && (
        <>
          <button type="button" className="btn btn-block btn-google" onClick={google} disabled={state === "sending"}>
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
              <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.8 6C12.4 13.6 17.7 9.5 24 9.5z" />
              <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.4 5.7c4.3-4 6.9-9.9 6.9-17.2z" />
              <path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.8-6z" />
              <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.8 6C6.6 42.6 14.6 48 24 48z" />
            </svg>
            {t("Continue with Google")}
          </button>
          <p className="or-line"><span><T>{"or use your email"}</T></span></p>
        </>
      )}
      <div>
        <label htmlFor="email"><T>{"Email"}</T></label>
        <input id="email" type="email" inputMode="email" required autoComplete="email" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <button className="btn btn-seal btn-block" disabled={state === "sending"}>
        {state === "sending" ? t("Sending…") : t("Send sign-in link")}
      </button>
      {(state === "error" || (state === "idle" && linkFailed)) && (
        <div className="result err" role="alert">
          <p><T>{"Sign-in failed. Send the link again."}</T></p>
        </div>
      )}
    </form>
  );
}
