"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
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
  pending: "Queued",
  submitting: "Queued",
  anchored: "Recorded",
  duplicate: "Recorded by someone else",
  failed: "Failed",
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

  const router = useRouter();
  const [preview, setPreview] = useState<{ work: WorkView; pdfUrl: string | null } | null>(null);
  const [toDelete, setToDelete] = useState<WorkView | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const certificateBytes = (w: WorkView) =>
    buildCertificate({
        ownerName,
        title: w.title,
        hash: w.hash,
        blockTime: Math.floor(new Date(w.block_time!).getTime() / 1000),
        blockNumber: w.block_number !== null ? BigInt(w.block_number) : null,
        txHash: w.tx_hash,
        chainName: chain.name,
        contractAddress: KARYA_REGISTRY.address,
      verifyUrl: `${window.location.origin}/verify?hash=${w.hash}`,
    });

  async function certificate(w: WorkView) {
    setBusy(w.id);
    try {
      downloadPdf(await certificateBytes(w), `certificate-${w.hash.slice(2, 10)}.pdf`);
    } finally {
      setBusy(null);
    }
  }

  async function openPreview(w: WorkView) {
    if (w.status !== "anchored") return setPreview({ work: w, pdfUrl: null });
    setBusy(w.id);
    try {
      const bytes = await certificateBytes(w);
      const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
      setPreview({ work: w, pdfUrl: url });
    } finally {
      setBusy(null);
    }
  }

  function closePreview() {
    if (preview?.pdfUrl) URL.revokeObjectURL(preview.pdfUrl);
    setPreview(null);
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/works/${toDelete.id}`, { method: "DELETE" });
      if (!res.ok) {
        setDeleteError((await res.json().catch(() => null))?.error ?? "Could not delete this work.");
        return;
      }
      setToDelete(null);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  if (works.length === 0) {
    return (
      <div className="empty">
        <p>You have not recorded any works yet.</p>
        <Link href="/record" className="btn btn-seal">
          Record your first work
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="works-toolbar">
        <label htmlFor="certname">Name on certificates</label>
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
          Leave empty to use your masked email. Saved in this browser only.
        </span>
      </div>

      <ul className="works" aria-label="Your works">
        {works.map((w) => {
          const tx = w.tx_hash ? explorerTxUrl(w.tx_hash) : null;
          const status = w.status === "submitting" ? "pending" : w.status;
          return (
            <li key={w.id} className="work">
              <div>
                <h3 className="work-title">{w.title ?? <span className="untitled">Untitled</span>}</h3>
                <div className="work-meta">
                  <span>{w.block_time ? formatWaktu(new Date(w.block_time).getTime() / 1000).utc : sentLabel(w.created_at)}</span>
                  <button
                    type="button"
                    className="work-hash"
                    aria-label={copied === w.id ? "Hash copied" : `Copy hash ${w.hash}`}
                    onClick={() => {
                      navigator.clipboard.writeText(w.hash);
                      setCopied(w.id);
                    }}
                  >
                    {copied === w.id ? "Copied" : shortHash(w.hash)}
                  </button>
                </div>
              </div>
              <div className="work-status">
                <span className={`chip ${status}`}>{LABEL[w.status]}</span>
                {tx && (
                  <a href={tx} target="_blank" rel="noreferrer">
                    Transaction
                  </a>
                )}
                {w.status === "duplicate" && <Link href={`/verify?hash=${w.hash}`}>View record</Link>}
              </div>
              <div className="work-action">
                <button className="btn btn-ghost btn-sm" disabled={busy === w.id} onClick={() => openPreview(w)}>
                  {busy === w.id ? "Opening…" : "Preview"}
                </button>
                {w.status === "anchored" && (
                  <button className="btn btn-ghost btn-sm" disabled={busy === w.id} onClick={() => certificate(w)}>
                    {busy === w.id ? "Creating…" : "Download certificate"}
                  </button>
                )}
                <button
                  className="btn btn-ghost btn-sm btn-danger"
                  disabled={w.status === "submitting"}
                  title={w.status === "submitting" ? "Being recorded right now" : undefined}
                  onClick={() => {
                    setDeleteError(null);
                    setToDelete(w);
                  }}
                >
                  Delete
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      <Modal open={!!preview} onClose={closePreview} label="Work preview" wide={!!preview?.pdfUrl}>
        {preview && (
          <>
            <h2>{preview.work.title ?? "Untitled"}</h2>
            <dl className="preview-facts">
              <dt>Status</dt>
              <dd>{LABEL[preview.work.status]}</dd>
              <dt>{preview.work.block_time ? "Recorded" : "Sent"}</dt>
              <dd>
                {preview.work.block_time
                  ? formatWaktu(new Date(preview.work.block_time).getTime() / 1000).utc
                  : sentLabel(preview.work.created_at)}
              </dd>
              <dt>Fingerprint</dt>
              <dd className="mono">{preview.work.hash}</dd>
            </dl>
            {preview.pdfUrl ? (
              <iframe className="preview-pdf" src={preview.pdfUrl} title="Certificate preview" />
            ) : (
              <p className="hint">The certificate becomes available once the work is recorded on the blockchain.</p>
            )}
            <div className="modal-actions">
              <Link className="btn btn-ghost btn-sm" href={`/verify?hash=${preview.work.hash}`}>
                Verify
              </Link>
              {preview.pdfUrl && (
                <button className="btn btn-sm" onClick={() => certificate(preview.work)}>
                  Download certificate
                </button>
              )}
              <button className="btn btn-ghost btn-sm" onClick={closePreview}>
                Close
              </button>
            </div>
          </>
        )}
      </Modal>

      <Modal open={!!toDelete} onClose={() => !deleting && setToDelete(null)} label="Delete work">
        {toDelete && (
          <>
            <h2>Delete “{toDelete.title ?? "Untitled"}”?</h2>
            {toDelete.status === "pending" || toDelete.status === "failed" ? (
              <p>It has not been recorded yet, so it is removed completely and you get this work back in your quota.</p>
            ) : (
              <p>
                It stays on the blockchain forever and can still be verified. Deleting only removes it from this list,
                and it keeps counting toward your quota.
              </p>
            )}
            {deleteError && (
              <p className="result err" role="alert">
                {deleteError}
              </p>
            )}
            <div className="modal-actions">
              <button className="btn btn-ghost btn-sm" onClick={() => setToDelete(null)} disabled={deleting}>
                Cancel
              </button>
              <button className="btn btn-sm btn-danger-solid" onClick={confirmDelete} disabled={deleting}>
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}

function Modal({
  open,
  onClose,
  label,
  wide,
  children,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={`modal${wide ? " modal-wide" : ""}`}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-body">{children}</div>
    </dialog>
  );
}
