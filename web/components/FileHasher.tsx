"use client";

import { useRef, useState } from "react";
import { hashFile, type Hex32 } from "@/lib/hash";

type Props = {
  onHashed: (hash: Hex32, file: File) => void;
  hint?: string;
};

/** Area seret-lepas file. Hash dihitung di browser; file tidak pernah dikirim. */
export function FileHasher({ onHashed, hint }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [active, setActive] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [name, setName] = useState<string | null>(null);

  async function handle(file: File | undefined) {
    if (!file) return;
    setName(file.name);
    setProgress(0);
    const hash = await hashFile(file, setProgress);
    setProgress(null);
    onHashed(hash, file);
  }

  return (
    <div>
      <div
        className={`drop${active ? " active" : ""}`}
        role="button"
        tabIndex={0}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setActive(true);
        }}
        onDragLeave={() => setActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setActive(false);
          handle(e.dataTransfer.files[0]);
        }}
      >
        <strong>{name ?? "Seret file ke sini atau klik untuk memilih"}</strong>
        <span className="muted small">{hint ?? "File tidak di-upload. Sidik digitalnya dihitung di perangkatmu."}</span>
        <input ref={input} type="file" hidden onChange={(e) => handle(e.target.files?.[0])} />
      </div>
      {progress !== null && (
        <div style={{ marginTop: 12 }}>
          <div className="progress" aria-label="Menghitung hash">
            <span style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
          <span className="muted small">Menghitung sidik digital… {Math.round(progress * 100)}%</span>
        </div>
      )}
    </div>
  );
}
