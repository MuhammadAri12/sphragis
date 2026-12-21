"use client";

import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

export function LoginForm({ next, failed }: { next: string; failed: boolean }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">(failed ? "error" : "idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const redirect = new URL("/auth/callback", window.location.origin);
    redirect.searchParams.set("next", next);
    const { error } = await supabaseBrowser().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirect.toString() },
    });
    setState(error ? "error" : "sent");
  }

  if (state === "sent") {
    return (
      <div className="result ok">
        <h3>Check your email</h3>
        <p>
          We sent a sign-in link to <strong>{email}</strong>. Open that link on this device.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="stack">
      <div>
        <label htmlFor="email">Email</label>
        <input id="email" type="email" inputMode="email" required autoComplete="email" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <button className="btn btn-seal btn-block" disabled={state === "sending"}>
        {state === "sending" ? "Sending…" : "Send sign-in link"}
      </button>
      {state === "error" && (
        <div className="result err" role="alert">
          <p>Sign-in failed. Send the link again.</p>
        </div>
      )}
    </form>
  );
}
