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
          handle(e.dataTransfer.files[0]);
        }}
      >
        <svg className="drop-icon" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="square" aria-hidden>
          <path d="M14 3H6v18h12V7z" />
          <path d="M14 3v4h4" />
          <path d="M12 17v-6M9.5 13.5 12 11l2.5 2.5" />
        </svg>
        <strong>{name ?? "Choose a file or drop it here"}</strong>
        <span id="drop-hint" className="hint">
          {hint ?? "Your file is not uploaded. Its fingerprint is calculated on your device."}
        </span>
        <input ref={input} type="file" hidden onChange={(e) => handle(e.target.files?.[0])} />
      </div>
      {pct !== null && (
        <div aria-live="polite">
          <div className="progress" role="progressbar" aria-label="Calculating fingerprint" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${pct}%` }} />
          </div>
          <span className="hint">Calculating fingerprint… {pct}%</span>
        </div>
      )}
    </div>
  );
}
