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
        <h3>Cek emailmu</h3>
        <p>
          Kami mengirim tautan masuk ke <strong>{email}</strong>. Buka tautan itu di perangkat ini.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="stack">
      <div>
        <label htmlFor="email">Email</label>
        <input id="email" type="email" inputMode="email" required autoComplete="email" placeholder="nama@contoh.id" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <button className="btn btn-seal btn-block" disabled={state === "sending"}>
        {state === "sending" ? "Mengirim…" : "Kirim tautan masuk"}
      </button>
      {state === "error" && (
        <div className="result err" role="alert">
          <p>Gagal masuk. Coba kirim ulang tautannya.</p>
        </div>
      )}
    </form>
  );
}
