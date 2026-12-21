"use client";

import { useState } from "react";

/** Tombol beli kuota. Hanya dirender kalau paket diatur di server (lib/payment.ts). */
export function BuyQuota({ works, price }: { works: number; price: number }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(price);

  async function buy() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/checkout", { method: "POST" });
    const body = await res.json().catch(() => ({}));
    if (res.ok && body.url) window.location.href = body.url;
    else {
      setError(body.error ?? "The payment page could not be opened.");
      setBusy(false);
    }
  }

  return (
    <div className="buy-quota">
      <button type="button" className="btn btn-sm" onClick={buy} disabled={busy}>
        {busy ? "Opening payment…" : `Add ${works} works · ${rupiah}`}
      </button>
      {error && <span className="hint err-text" role="alert">{error}</span>}
    </div>
  );
}
