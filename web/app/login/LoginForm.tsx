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
        <p className="small" style={{ margin: 0 }}>
          Kami mengirim tautan masuk ke <strong>{email}</strong>. Buka tautan itu di perangkat ini.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="stack">
      <div>
        <label htmlFor="email">Email</label>
        <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <button className="btn" disabled={state === "sending"}>
        {state === "sending" ? "Mengirim…" : "Kirim tautan masuk"}
      </button>
      {state === "error" && <p className="small" style={{ color: "var(--seal)" }}>Gagal masuk. Coba kirim ulang tautannya.</p>}
    </form>
  );
}
