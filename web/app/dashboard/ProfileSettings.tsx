"use client";

import Link from "next/link";
import { useState } from "react";
import type { Profile } from "@/lib/profile";
import { T, useT } from "@/lib/i18n";

/** Profil publik opsional. Tanpa profil, tidak ada halaman publik sama sekali. */
export function ProfileSettings({ initial }: { initial: Profile | null }) {
  const t = useT();
  const [profile, setProfile] = useState(initial);
  const [open, setOpen] = useState(false);
  const [handle, setHandle] = useState(initial?.handle ?? "");
  const [name, setName] = useState(initial?.display_name ?? "");
  const [bio, setBio] = useState(initial?.bio ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setMsg(null);
    const res = await fetch("/api/profile", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ handle, displayName: name, bio }),
    });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) {
      setProfile(body.profile);
      setMsg({ ok: true, text: t("Profile saved.") });
    } else setMsg({ ok: false, text: t(body.error ?? "Could not save your profile.") });
  }

  async function remove() {
    if (!confirm(t("Remove your public profile? Your works stay recorded; they are only hidden from the profile page."))) return;
    setBusy(true);
    const res = await fetch("/api/profile", { method: "DELETE" });
    setBusy(false);
    if (res.ok) {
      setProfile(null);
      setHandle("");
      setName("");
      setBio("");
      setMsg({ ok: true, text: t("Profile removed.") });
    }
  }

  return (
    <section className="sheet stack profile-settings" aria-labelledby="profile-h">
      <div className="profile-head">
        <h2 id="profile-h" className="sheet-title"><T>{"Public profile"}</T></h2>
        {profile ? (
          <Link href={`/u/${profile.handle}`}>/u/{profile.handle}</Link>
        ) : (
          <span className="muted small"><T>{"Off. No one can see your works."}</T></span>
        )}
        <button type="button" className="btn btn-ghost btn-sm" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? t("Close") : profile ? t("Edit") : t("Create a profile")}
        </button>
      </div>
      {open && (
        <div className="stack">
          <p className="hint" style={{ margin: 0 }}>
            <T>{"A page that shows only the works you choose, with your name and a short bio. Your email is never shown."}</T>
          </p>
          <div className="meta-grid">
            <div>
              <label htmlFor="p-handle"><T>{"Profile address"}</T></label>
              <input id="p-handle" type="text" maxLength={30} value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="ari-design" aria-describedby="p-handle-hint" />
              <span id="p-handle-hint" className="hint">sphragis.ariwzz.site/u/{handle.trim().toLowerCase() || "…"}</span>
            </div>
            <div>
              <label htmlFor="p-name"><T>{"Name"}</T></label>
              <input id="p-name" type="text" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
            </div>
          </div>
          <div>
            <label htmlFor="p-bio"><T>{"Bio"}</T></label>
            <textarea id="p-bio" rows={2} maxLength={280} value={bio} onChange={(e) => setBio(e.target.value)} />
          </div>
          <div className="row-actions">
            <button type="button" className="btn btn-sm" onClick={save} disabled={busy}><T>{"Save profile"}</T></button>
            {profile && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={remove} disabled={busy}><T>{"Remove profile"}</T></button>
            )}
          </div>
        </div>
      )}
      {msg && <p className={`hint ${msg.ok ? "" : "err-text"}`} role="status">{msg.text}</p>}
    </section>
  );
}
