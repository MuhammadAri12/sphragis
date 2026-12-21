"use client";

import { useRef, useState } from "react";
import { bundleManifest } from "@/lib/bundle";
import { hashFile, type Hex32 } from "@/lib/hash";
import { T, useT } from "@/lib/i18n";

type Props = {
  onHashed: (hash: Hex32, file: File) => void;
  hint?: string;
};

/** Area seret-lepas file. Hash dihitung di browser; file tidak pernah dikirim. */
export function FileHasher({ onHashed, hint }: Props) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<{ url: string; name: string } | null>(null);
  const [manifest, setManifest] = useState<{ url: string; count: number } | null>(null);
  const [active, setActive] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [name, setName] = useState<string | null>(null);

  async function handle(list: FileList | File[] | null | undefined) {
    const files = Array.from(list ?? []);
    if (files.length === 0) return;
    if (manifest) URL.revokeObjectURL(manifest.url);
    setManifest(null);
    if (files.length === 1) {
      setName(files[0].name);
      setProgress(0);
      const hash = await hashFile(files[0], setProgress);
      setProgress(null);
      onHashed(hash, files[0]);
      return;
    }
    // Beberapa file: hash masing-masing, lalu hash manifest-nya. Manifest itulah yang dicatat.
    setName(t("{n} files", { n: files.length }));
    setProgress(0);
    const total = files.reduce((n, f) => n + f.size, 0) || 1;
    let done = 0;
    const rows = [];
    for (const f of files) {
      const hash = await hashFile(f, (x) => setProgress((done + x * f.size) / total));
      done += f.size;
      rows.push({ name: f.name, hash });
    }
    const text = bundleManifest(rows);
    const file = new File([text], "sphragis-bundle.txt", { type: "text/plain" });
    const hash = await hashFile(file);
    setProgress(null);
    setManifest({ url: URL.createObjectURL(file), count: files.length });
    onHashed(hash, file);
  }

  const pct = progress === null ? null : Math.round(progress * 100);

  return (
    <div>
      <div
        className={`drop${active ? " active" : ""}`}
        role="button"
        tabIndex={0}
        aria-describedby="drop-hint"
        onClick={() => input.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            input.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setActive(true);
        }}
        onDragLeave={() => setActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setActive(false);
          handle(e.dataTransfer.files);
        }}
      >
        <svg className="drop-icon" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="square" aria-hidden>
          <path d="M14 3H6v18h12V7z" />
          <path d="M14 3v4h4" />
          <path d="M12 17v-6M9.5 13.5 12 11l2.5 2.5" />
        </svg>
        <strong>{name ?? t("Choose files or drop them here")}</strong>
        <span id="drop-hint" className="hint">
          {hint ?? t("Files are not uploaded. Fingerprints are calculated on your device. Several files are recorded together as one bundle.")}
        </span>
        <input
          ref={input}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            setPhoto(null);
            handle(e.target.files);
          }}
        />
      </div>
      <button type="button" className="btn btn-ghost btn-sm camera-btn" onClick={() => camera.current?.click()}>
        <T>{"Take a photo"}</T>
      </button>
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => {
          const f = e.target.files?.[0];
          if (photo) URL.revokeObjectURL(photo.url);
          setPhoto(f ? { url: URL.createObjectURL(f), name: f.name || "photo.jpg" } : null);
          handle(e.target.files);
        }}
      />
      {photo && (
        <p className="hint" role="status">
          <T>{"Your phone may not keep this photo."}</T>{" "}<a href={photo.url} download={photo.name}><T>{"Save the exact photo"}</T></a><T>{": only this file matches the fingerprint."}</T>
        </p>
      )}
      {manifest && (
        <p className="hint" role="status">
          {t("{n} files are fingerprinted together as one bundle.", { n: manifest.count })}{" "}
          <a href={manifest.url} download="sphragis-bundle.txt"><T>{"Download the bundle list"}</T></a>{" "}<T>{"and keep it with the files: it shows which files belong to this record. To check them later, choose the same files again."}</T>
        </p>
      )}
      {pct !== null && (
        <div aria-live="polite">
          <div className="progress" role="progressbar" aria-label={t("Calculating fingerprint")} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${pct}%` }} />
          </div>
          <span className="hint">{t("Calculating fingerprint… {pct}%", { pct })}</span>
        </div>
      )}
    </div>
  );
}
