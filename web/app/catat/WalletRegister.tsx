"use client";

import { useState } from "react";
import { FileHasher } from "@/components/FileHasher";
import { RecordFacts } from "@/components/RecordFacts";
import { buildCertificate } from "@/lib/certificate";
import { chain, lookupHash, publicClient, type ChainRecord } from "@/lib/chain";
import { KARYA_REGISTRY } from "@/lib/contract.generated";
import { formatWaktu } from "@/lib/format";
import type { Hex32 } from "@/lib/hash";
import { registerWithWallet, walletErrorMessage } from "@/lib/wallet";
import { downloadPdf } from "@/lib/download";

type State =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "ready"; hash: Hex32; fileName: string }
  | { kind: "signing" }
  | { kind: "done"; record: ChainRecord; txHash: Hex32; blockNumber: bigint; title: string | null }
  | { kind: "exists"; record: ChainRecord }
  | { kind: "error"; message: string };

/** Pencatatan langsung dari wallet: tanpa akun, pengguna membayar biaya jaringan sendiri. */
export function WalletRegister() {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [title, setTitle] = useState("");

  async function onHashed(hash: Hex32, file: File) {
    setState({ kind: "checking" });
    try {
      const rec = await lookupHash(hash);
      setState(rec ? { kind: "exists", record: rec } : { kind: "ready", hash, fileName: file.name });
    } catch {
      setState({ kind: "error", message: "Tidak bisa terhubung ke blockchain. Coba lagi." });
    }
  }

  async function submit(hash: Hex32) {
    setState({ kind: "signing" });
    try {
      const txHash = await registerWithWallet(hash);
      const [rec, receipt] = await Promise.all([lookupHash(hash), publicClient.getTransactionReceipt({ hash: txHash })]);
      setState({ kind: "done", record: rec!, txHash, blockNumber: receipt.blockNumber, title: title.trim() || null });
    } catch (e) {
      setState({ kind: "error", message: walletErrorMessage(e) });
    }
  }

  async function certificate(s: Extract<State, { kind: "done" }>) {
    const bytes = await buildCertificate({
      ownerName: s.record.registrant,
      title: s.title,
      hash: s.record.hash,
      blockTime: s.record.timestamp,
      blockNumber: s.blockNumber,
      txHash: s.txHash,
      chainName: chain.name,
      contractAddress: KARYA_REGISTRY.address,
      verifyUrl: `${window.location.origin}/verifikasi?hash=${s.record.hash}`,
    });
    downloadPdf(bytes, `sertifikat-${s.record.hash.slice(2, 10)}.pdf`);
  }

  return (
    <div className="stack">
      <p className="muted small" style={{ margin: 0 }}>
        Tanpa akun. Kamu menandatangani transaksi sendiri dan membayar biaya jaringan dari wallet ({chain.name}). Pencatatnya
        adalah alamat wallet-mu.
      </p>
      <FileHasher onHashed={onHashed} />
      {state.kind === "ready" && (
        <div className="sheet stack">
          <div>
            <p className="sheet-title" style={{ marginBottom: 8 }}>Sidik digital (SHA-256)</p>
            <div className="hash-out">{state.hash}</div>
          </div>
          <div>
            <label htmlFor="wtitle">Judul untuk sertifikat <span className="muted" style={{ fontWeight: 400 }}>(opsional)</span></label>
            <input id="wtitle" aria-describedby="wtitle-hint" type="text" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={state.fileName} />
            <span id="wtitle-hint" className="hint">Hanya dicetak di sertifikat, tidak ditulis ke blockchain.</span>
          </div>
          <button className="btn btn-seal btn-block" onClick={() => submit(state.hash)}>
            Catat dengan wallet
          </button>
        </div>
      )}
      <div aria-live="polite">
        {state.kind === "checking" && <p className="status-line">Memeriksa blockchain…</p>}
        {state.kind === "signing" && <p className="status-line">Konfirmasi transaksi di wallet-mu, lalu tunggu sebentar…</p>}
        {state.kind === "exists" && (
          <div className="result warn">
            <h3>Sudah tercatat</h3>
            <p>File yang persis sama sudah tercatat sejak {formatWaktu(state.record.timestamp).wib}. Pencatatan pertama yang berlaku.</p>
            <RecordFacts record={state.record} />
          </div>
        )}
        {state.kind === "done" && (
          <div className="result ok">
            <h3>Tercatat</h3>
            <RecordFacts record={state.record} txHash={state.txHash} />
            <button className="btn" style={{ marginTop: 20 }} onClick={() => certificate(state)}>
              Unduh sertifikat
            </button>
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
