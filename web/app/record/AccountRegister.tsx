"use client";

import Link from "next/link";
import { useState } from "react";
import { FileHasher } from "@/components/FileHasher";
import { RecordFacts } from "@/components/RecordFacts";
import type { ChainRecord } from "@/lib/chain";
import { formatWaktu } from "@/lib/format";
import type { Hex32 } from "@/lib/hash";

type State =
  | { kind: "idle" }
  | { kind: "ready"; hash: Hex32; fileName: string }
  | { kind: "sending" }
  | { kind: "queued" }
  | { kind: "on-chain"; record: ChainRecord; mine: boolean }
  | { kind: "already-queued" }
  | { kind: "error"; message: string };

/** Pencatatan lewat akun: hash dikirim ke antrean, gas dibayar situs. */
export function AccountRegister() {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [title, setTitle] = useState("");

  async function submit(hash: Hex32) {
    setState({ kind: "sending" });
    try {
      const res = await fetch("/api/works", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ hash, title }),
      });
      const body = await res.json();
      if (res.status === 201) setState({ kind: "queued" });
      else if (body.code === "ALREADY_ON_CHAIN") setState({ kind: "on-chain", record: body.record, mine: body.mine });
      else if (body.code === "ALREADY_QUEUED") setState({ kind: "already-queued" });
      else setState({ kind: "error", message: body.error ?? "Something went wrong. Try again." });
    } catch {
      setState({ kind: "error", message: "Could not reach the server. Try again." });
    }
  }

  return (
    <div className="stack">
      <FileHasher onHashed={(hash, file) => setState({ kind: "ready", hash, fileName: file.name })} />
      {state.kind === "ready" && (
        <div className="sheet stack">
          <div>
            <p className="sheet-title" style={{ marginBottom: 8 }}>Fingerprint (SHA-256)</p>
            <div className="hash-out">{state.hash}</div>
          </div>
          <div>
            <label htmlFor="title">Title <span className="muted" style={{ fontWeight: 400 }}>(optional)</span></label>
            <input id="title" aria-describedby="title-hint" type="text" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={state.fileName} />
            <span id="title-hint" className="hint">Only saved to your list. It is not written to the blockchain.</span>
          </div>
          <button className="btn btn-seal btn-block" onClick={() => submit(state.hash)}>
            Record this work
          </button>
        </div>
      )}
      <div aria-live="polite">
        {state.kind === "sending" && <p className="status-line">Sending…</p>}
        {state.kind === "queued" && (
          <div className="result ok">
            <h3>Queued</h3>
            <p>
              Your work will be recorded on the blockchain within a few minutes. Follow its status in <Link href="/dashboard">My works</Link>.
            </p>
          </div>
        )}
        {state.kind === "already-queued" && (
          <div className="result warn">
            <p>
              You have already sent this file. See it in <Link href="/dashboard">My works</Link>.
            </p>
          </div>
        )}
        {state.kind === "on-chain" && (
          <div className={`result ${state.mine ? "ok" : "warn"}`}>
            <h3>{state.mine ? "Already recorded by you" : "Already recorded by someone else"}</h3>
            <p>
              {state.mine
                ? "This file was already recorded through your account."
                : `The exact same file was recorded by someone else on ${formatWaktu(state.record.timestamp).utc}. The first record is the one that counts.`}
            </p>
            <RecordFacts record={state.record} />
          </div>
        )}
        {state.kind === "error" && (
          <div className="result err">
            <p>{state.message}</p>
          </div>
        )}
      </div>
    </div>
  );
}
