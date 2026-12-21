"use client";

import { useEffect, useState } from "react";
import { FileHasher } from "@/components/FileHasher";
import { RecordFacts } from "@/components/RecordFacts";
import { lookupHash, type ChainRecord } from "@/lib/chain";
import { normalizeHash, type Hex32 } from "@/lib/hash";
import { T, useT } from "@/lib/i18n";

type State =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "found"; record: ChainRecord }
  | { kind: "missing"; hash: Hex32 }
  | { kind: "error"; message: string };

/** Baca chain lalu kembalikan status hasil (tanpa menyentuh state React). */
async function resolveHash(hash: Hex32): Promise<State> {
  try {
    const record = await lookupHash(hash);
    return record ? { kind: "found", record } : { kind: "missing", hash };
  } catch {
    return { kind: "error", message: "Could not reach the blockchain. Try again in a moment." };
  }
}

/** Hash dari URL: valid → langsung "checking", tidak valid → pesan error. */
function parseInitial(initialHash?: string): { state: State; hash: Hex32 | null } {
  if (!initialHash) return { state: { kind: "idle" }, hash: null };
  try {
    return { state: { kind: "checking" }, hash: normalizeHash(initialHash) };
  } catch (e) {
    return { state: { kind: "error", message: (e as Error).message }, hash: null };
  }
}

export function VerifyPanel({ initialHash }: { initialHash?: string }) {
  const t = useT();
  const [initial] = useState(() => parseInitial(initialHash));
  const [state, setState] = useState<State>(initial.state);
  const [pasted, setPasted] = useState(initialHash ?? "");

  async function check(hash: Hex32) {
    setState({ kind: "checking" });
    setState(await resolveHash(hash));
  }

  function checkPasted() {
    try {
      check(normalizeHash(pasted));
    } catch (e) {
      setState({ kind: "error", message: (e as Error).message });
    }
  }

  useEffect(() => {
    if (!initial.hash) return;
    let alive = true;
    resolveHash(initial.hash).then((s) => alive && setState(s));
    return () => {
      alive = false;
    };
  }, [initial.hash]);

  return (
    <div className="stack">
      <FileHasher onHashed={(h) => check(h)} hint={t("Your file is not uploaded. We only compare its fingerprint.")} />
      <div>
        <label htmlFor="hash"><T>{"Or paste a SHA-256 hash"}</T></label>
        <div className="input-row">
          <input id="hash" type="text" className="mono" value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder="0x…" autoComplete="off" spellCheck={false} />
          <button className="btn" onClick={checkPasted} disabled={!pasted.trim()}>
            <T>{"Check"}</T>
          </button>
        </div>
      </div>

      <div aria-live="polite">
        {state.kind === "checking" && <p className="status-line"><T>{"Checking the blockchain directly…"}</T></p>}
        {state.kind === "found" && (
          <div className="result ok">
            <h3><T>{"Recorded"}</T></h3>
            <p><T>{"This file has been recorded on the blockchain since the time below."}</T></p>
            <RecordFacts record={state.record} />
          </div>
        )}
        {state.kind === "missing" && (
          <div className="result warn">
            <h3><T>{"Not recorded yet"}</T></h3>
            <p>
              <T>{"There is no record for hash"}</T>{" "}<span className="mono">{state.hash}</span><T>{". Make sure the file is exactly the same (even the smallest change produces a different hash)."}</T>
            </p>
          </div>
        )}
        {state.kind === "error" && (
          <div className="result err">
            <p>{t(state.message)}</p>
          </div>
        )}
      </div>
    </div>
  );
}
