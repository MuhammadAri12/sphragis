"use client";

import Link from "next/link";
import { useState } from "react";
import { buildCertificate } from "@/lib/certificate";
import { chain, explorerTxUrl } from "@/lib/chain";
import { KARYA_REGISTRY } from "@/lib/contract.generated";
import { formatWaktu, shortHash } from "@/lib/format";
import type { Hex32 } from "@/lib/hash";
import type { WorkStatus } from "@/lib/works";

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

export function downloadPdf(bytes: Uint8Array, name: string) {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function WorksTable({ works, ownerName }: { works: WorkView[]; ownerName: string }) {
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
      <div className="card">
        <p style={{ margin: 0 }}>
          Belum ada karya. <Link href="/catat">Catat karya pertamamu</Link>.
        </p>
      </div>
    );
  }

  return (
    <table className="works">
      <thead>
        <tr>
          <th>Karya</th>
          <th className="hide-sm">Sidik digital</th>
          <th>Status</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {works.map((w) => {
          const tx = w.tx_hash ? explorerTxUrl(w.tx_hash) : null;
          return (
            <tr key={w.id}>
              <td>
                {w.title ?? <span className="muted">Tanpa judul</span>}
                <div className="muted small">
                  {w.block_time ? formatWaktu(new Date(w.block_time).getTime() / 1000).wib : "Dikirim " + new Date(w.created_at).toLocaleString("id-ID")}
                </div>
              </td>
              <td className="hide-sm">
                <button
                  className="mono small"
                  style={{ background: "none", border: 0, padding: 0, cursor: "pointer", color: "inherit" }}
                  title="Salin hash"
                  onClick={() => {
                    navigator.clipboard.writeText(w.hash);
                    setCopied(w.id);
                  }}
                >
                  {copied === w.id ? "Tersalin" : shortHash(w.hash)}
                </button>
              </td>
              <td>
                <span className={`badge ${w.status === "submitting" ? "pending" : w.status}`}>{LABEL[w.status]}</span>
                {tx && (
                  <div className="small">
                    <a href={tx} target="_blank" rel="noreferrer">
                      Lihat transaksi
                    </a>
                  </div>
                )}
                {w.status === "duplicate" && (
                  <div className="small">
                    <Link href={`/verifikasi?hash=${w.hash}`}>Lihat catatan</Link>
                  </div>
                )}
              </td>
              <td style={{ textAlign: "right" }}>
                {w.status === "anchored" && (
                  <button className="btn btn-ghost" style={{ padding: "8px 14px" }} disabled={busy === w.id} onClick={() => certificate(w)}>
                    {busy === w.id ? "Membuat…" : "Unduh sertifikat"}
                  </button>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
