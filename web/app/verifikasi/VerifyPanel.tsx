"use client";

import { useEffect, useState } from "react";
import { FileHasher } from "@/components/FileHasher";
import { RecordFacts } from "@/components/RecordFacts";
import { lookupHash, type ChainRecord } from "@/lib/chain";
import { normalizeHash, type Hex32 } from "@/lib/hash";

type State =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "found"; record: ChainRecord }
  | { kind: "missing"; hash: Hex32 }
  | { kind: "error"; message: string };

export function VerifyPanel({ initialHash }: { initialHash?: string }) {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [pasted, setPasted] = useState(initialHash ?? "");

  async function check(hash: Hex32) {
    setState({ kind: "checking" });
    try {
      const record = await lookupHash(hash);
      setState(record ? { kind: "found", record } : { kind: "missing", hash });
    } catch {
      setState({ kind: "error", message: "Tidak bisa terhubung ke blockchain. Coba lagi sebentar lagi." });
    }
  }

  function checkPasted() {
    try {
      check(normalizeHash(pasted));
    } catch (e) {
      setState({ kind: "error", message: (e as Error).message });
    }
  }

  useEffect(() => {
    if (initialHash) checkPasted();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="stack">
      <FileHasher onHashed={(h) => check(h)} hint="File tidak di-upload. Kami hanya mencocokkan sidik digitalnya." />
      <div>
        <label htmlFor="hash">…atau tempel hash SHA-256</label>
        <div style={{ display: "flex", gap: 8 }}>
          <input id="hash" type="text" className="mono" value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder="0x…" />
          <button className="btn" onClick={checkPasted} disabled={!pasted.trim()}>
            Periksa
          </button>
        </div>
      </div>

      <div aria-live="polite">
        {state.kind === "checking" && <p className="muted">Memeriksa langsung ke blockchain…</p>}
        {state.kind === "found" && (
          <div className="result ok">
            <h3>Tercatat</h3>
            <p className="small">File ini sudah tercatat di blockchain sejak waktu di bawah.</p>
            <RecordFacts record={state.record} />
          </div>
        )}
        {state.kind === "missing" && (
          <div className="result warn">
            <h3>Belum pernah tercatat</h3>
            <p className="small">
              Tidak ada catatan untuk hash <span className="mono">{state.hash}</span>. Pastikan file-nya persis sama
              (perubahan sekecil apa pun menghasilkan hash berbeda).
            </p>
          </div>
        )}
        {state.kind === "error" && (
          <div className="result err">
            <p style={{ margin: 0 }}>{state.message}</p>
          </div>
        )}
      </div>
    </div>
  );
}
