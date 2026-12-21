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
      else setState({ kind: "error", message: body.error ?? "Terjadi kesalahan. Coba lagi." });
    } catch {
      setState({ kind: "error", message: "Tidak bisa terhubung ke server. Coba lagi." });
    }
  }

  return (
    <div className="stack">
      <FileHasher onHashed={(hash, file) => setState({ kind: "ready", hash, fileName: file.name })} />
      {state.kind === "ready" && (
        <div className="sheet stack">
          <div>
            <p className="sheet-title" style={{ marginBottom: 8 }}>Sidik digital (SHA-256)</p>
            <div className="hash-out">{state.hash}</div>
          </div>
          <div>
            <label htmlFor="title">Judul karya <span className="muted" style={{ fontWeight: 400 }}>(opsional)</span></label>
            <input id="title" aria-describedby="title-hint" type="text" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={state.fileName} />
            <span id="title-hint" className="hint">Hanya disimpan untuk daftarmu, tidak ditulis ke blockchain.</span>
          </div>
          <button className="btn btn-seal btn-block" onClick={() => submit(state.hash)}>
            Catat karya ini
          </button>
        </div>
      )}
      <div aria-live="polite">
        {state.kind === "sending" && <p className="status-line">Mengirim…</p>}
        {state.kind === "queued" && (
          <div className="result ok">
            <h3>Masuk antrean</h3>
            <p>
              Karyamu akan tercatat di blockchain dalam beberapa menit. Pantau statusnya di <Link href="/dashboard">Karyaku</Link>.
            </p>
          </div>
        )}
        {state.kind === "already-queued" && (
          <div className="result warn">
            <p>
              Kamu sudah pernah mengirim file ini. Lihat di <Link href="/dashboard">Karyaku</Link>.
            </p>
          </div>
        )}
        {state.kind === "on-chain" && (
          <div className={`result ${state.mine ? "ok" : "warn"}`}>
            <h3>{state.mine ? "Sudah tercatat atas namamu" : "Sudah tercatat oleh pihak lain"}</h3>
            <p>
              {state.mine
                ? "File ini sudah tercatat sebelumnya lewat akunmu."
                : `File yang persis sama sudah tercatat sejak ${formatWaktu(state.record.timestamp).wib} oleh pihak lain. Pencatatan pertama yang berlaku.`}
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
