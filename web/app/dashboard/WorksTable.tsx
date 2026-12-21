"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { buildCertificate, certificateOwnerName } from "@/lib/certificate";
import { chain, explorerTxUrl } from "@/lib/chain";
import { KARYA_REGISTRY } from "@/lib/contract.generated";
import { formatWaktu, sentLabel, shortHash } from "@/lib/format";
import type { Hex32 } from "@/lib/hash";
import type { WorkStatus } from "@/lib/works";
import { downloadPdf } from "@/lib/download";

export type WorkView = {
  id: string;
  title: string | null;
  hash: Hex32;
  status: WorkStatus;
  tx_hash: Hex32 | null;
  block_number: number | null;
  block_time: string | null;
  created_at: string;
};

const LABEL: Record<WorkStatus, string> = {
  pending: "Menunggu",
  submitting: "Menunggu",
  anchored: "Tercatat",
  duplicate: "Sudah dicatat pihak lain",
  failed: "Gagal",
};

const NAME_KEY = "notaris-karya:nama-sertifikat";
const nameListeners = new Set<() => void>();
const nameStore = {
  subscribe: (fn: () => void) => (nameListeners.add(fn), () => nameListeners.delete(fn)),
  get: () => localStorage.getItem(NAME_KEY) ?? "",
  set: (v: string) => {
    localStorage.setItem(NAME_KEY, v);
    nameListeners.forEach((fn) => fn());
  },
};

export function WorksTable({ works, email }: { works: WorkView[]; email: string | null }) {
  const displayName = useSyncExternalStore(nameStore.subscribe, nameStore.get, () => "");
  const ownerName = certificateOwnerName(displayName, email);
  const [busy, setBusy] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  async function certificate(w: WorkView) {
    setBusy(w.id);
    try {
      const bytes = await buildCertificate({
        ownerName,
        title: w.title,
        hash: w.hash,
        blockTime: Math.floor(new Date(w.block_time!).getTime() / 1000),
        blockNumber: w.block_number !== null ? BigInt(w.block_number) : null,
        txHash: w.tx_hash,
        chainName: chain.name,
        contractAddress: KARYA_REGISTRY.address,
        verifyUrl: `${window.location.origin}/verifikasi?hash=${w.hash}`,
      });
      downloadPdf(bytes, `sertifikat-${w.hash.slice(2, 10)}.pdf`);
    } finally {
      setBusy(null);
    }
  }

  if (works.length === 0) {
    return (
      <div className="empty">
        <p>Belum ada karya yang kamu catat.</p>
        <Link href="/catat" className="btn btn-seal">
          Catat karya pertamamu
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="works-toolbar">
        <label htmlFor="certname">Nama di sertifikat</label>
        <input
          id="certname"
          type="text"
          maxLength={120}
          autoComplete="name"
          aria-describedby="certname-hint"
          value={displayName}
          onChange={(e) => nameStore.set(e.target.value)}
          placeholder={ownerName}
        />
        <span id="certname-hint" className="hint">
          Kosongkan untuk memakai email yang disamarkan. Disimpan di browser ini saja.
        </span>
      </div>

      <ul className="works" aria-label="Daftar karya">
        {works.map((w) => {
          const tx = w.tx_hash ? explorerTxUrl(w.tx_hash) : null;
          const status = w.status === "submitting" ? "pending" : w.status;
          return (
            <li key={w.id} className="work">
              <div>
                <h3 className="work-title">{w.title ?? <span className="untitled">Tanpa judul</span>}</h3>
                <div className="work-meta">
                  <span>{w.block_time ? formatWaktu(new Date(w.block_time).getTime() / 1000).wib : sentLabel(w.created_at)}</span>
                  <button
                    type="button"
                    className="work-hash"
                    aria-label={copied === w.id ? "Hash tersalin" : `Salin hash ${w.hash}`}
                    onClick={() => {
                      navigator.clipboard.writeText(w.hash);
                      setCopied(w.id);
                    }}
                  >
                    {copied === w.id ? "Tersalin" : shortHash(w.hash)}
                  </button>
                </div>
              </div>
              <div className="work-status">
                <span className={`chip ${status}`}>{LABEL[w.status]}</span>
                {tx && (
                  <a href={tx} target="_blank" rel="noreferrer">
                    Transaksi
                  </a>
                )}
                {w.status === "duplicate" && <Link href={`/verifikasi?hash=${w.hash}`}>Lihat catatan</Link>}
              </div>
              <div className="work-action">
                {w.status === "anchored" && (
                  <button className="btn btn-ghost btn-sm" disabled={busy === w.id} onClick={() => certificate(w)}>
                    {busy === w.id ? "Membuat…" : "Unduh sertifikat"}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
