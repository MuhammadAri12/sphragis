"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { buildCertificate, certificateOwnerName } from "@/lib/certificate";
import { chain, explorerTxUrl } from "@/lib/chain";
import { KARYA_REGISTRY } from "@/lib/contract.generated";
import { formatWaktu, sentLabel, shortHash } from "@/lib/format";
import type { Hex32 } from "@/lib/hash";
import type { WorkStatus } from "@/lib/works";
import { downloadPdf } from "@/lib/download";
import { worksCsv } from "@/lib/csv";
import { CATEGORIES, type Category } from "@/lib/works";
import { CATEGORY_LABEL } from "@/app/record/AccountRegister";
import { CertificateImage } from "./CertificateImage";

export type WorkView = {
  id: string;
  title: string | null;
  hash: Hex32;
  status: WorkStatus;
  tx_hash: Hex32 | null;
  block_number: number | null;
  block_time: string | null;
  created_at: string;
  description?: string | null;
  category?: Category | null;
  tags?: string[] | null;
  collaborators?: string[] | null;
  parent_id?: string | null;
  is_public?: boolean;
};

type Sort = "new" | "old" | "title";
const LANG_KEY = "sphragis:cert-lang";
const langListeners = new Set<() => void>();
const langStore = {
  subscribe: (fn: () => void) => (langListeners.add(fn), () => langListeners.delete(fn)),
  get: (): "en" | "id" => (localStorage.getItem(LANG_KEY) === "id" ? "id" : "en"),
  set: (v: "en" | "id") => {
    localStorage.setItem(LANG_KEY, v);
    langListeners.forEach((fn) => fn());
  },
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
  const [publicIds, setPublicIds] = useState(() => new Set(works.filter((w) => w.is_public).map((w) => w.id)));
  async function togglePublic(w: WorkView, on: boolean) {
    const res = await fetch(`/api/works/${w.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ isPublic: on }),
    });
    if (!res.ok) {
      alert((await res.json().catch(() => ({}))).error ?? "Could not update this work.");
      return;
    }
    setPublicIds((prev) => {
      const next = new Set(prev);
      if (on) next.add(w.id);
      else next.delete(w.id);
      return next;
    });
  }
  const [copied, setCopied] = useState<string | null>(null);

  const router = useRouter();
  const [preview, setPreview] = useState<{ work: WorkView; pdf: Uint8Array | null } | null>(null);
  const [toDelete, setToDelete] = useState<WorkView | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [fCat, setFCat] = useState("");
  const [sort, setSort] = useState<Sort>("new");
  const lang = useSyncExternalStore(langStore.subscribe, langStore.get, () => "en" as const);
  const setLang = langStore.set;

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = works.filter((w) => {
      const st = w.status === "submitting" ? "pending" : w.status;
      if (fStatus && st !== fStatus) return false;
      if (fCat && w.category !== fCat) return false;
      if (!needle) return true;
      return [w.title, w.description, w.hash, ...(w.tags ?? [])].some((v) => v?.toLowerCase().includes(needle));
    });
    const time = (w: WorkView) => new Date(w.block_time ?? w.created_at).getTime();
    return list.sort((a, b) =>
      sort === "title" ? (a.title ?? "").localeCompare(b.title ?? "") : sort === "old" ? time(a) - time(b) : time(b) - time(a)
    );
  }, [works, q, fStatus, fCat, sort]);

  function exportCsv() {
    const blob = new Blob([worksCsv(shown.map((w) => ({ ...w, category: w.category ?? null, tags: w.tags ?? [], description: w.description ?? null })))], {
      type: "text/csv;charset=utf-8",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `sphragis-works-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  const certificateBytes = (w: WorkView) =>
    buildCertificate({
        lang,
        ownerName,
        title: w.title,
        hash: w.hash,
        blockTime: Math.floor(new Date(w.block_time!).getTime() / 1000),
        blockNumber: w.block_number !== null ? BigInt(w.block_number) : null,
        txHash: w.tx_hash,
        chainName: chain.name,
        contractAddress: KARYA_REGISTRY.address,
        collaborators: w.collaborators ?? [],
        previousHash: works.find((p) => p.id === w.parent_id)?.hash ?? null,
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
    if (w.status !== "anchored") return setPreview({ work: w, pdf: null });
    setBusy(w.id);
    try {
      setPreview({ work: w, pdf: await certificateBytes(w) });
    } finally {
      setBusy(null);
    }
  }

  function closePreview() {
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
        <label htmlFor="certlang">Certificate language</label>
        <select id="certlang" value={lang} onChange={(e) => setLang(e.target.value as "en" | "id")}>
          <option value="en">English</option>
          <option value="id">Bahasa Indonesia</option>
        </select>
      </div>

      <div className="works-filters" role="search" aria-label="Filter your works">
        <div className="wf-search">
          <label htmlFor="wq">Search</label>
          <input id="wq" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Title, tag, description or hash" />
        </div>
        <div>
          <label htmlFor="wst">Status</label>
          <select id="wst" value={fStatus} onChange={(e) => setFStatus(e.target.value)}>
            <option value="">All</option>
            <option value="anchored">Recorded</option>
            <option value="pending">Queued</option>
            <option value="duplicate">Recorded by someone else</option>
            <option value="failed">Failed</option>
          </select>
        </div>
        <div>
          <label htmlFor="wcat">Category</label>
          <select id="wcat" value={fCat} onChange={(e) => setFCat(e.target.value)}>
            <option value="">All</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="wsort">Sort</label>
          <select id="wsort" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="new">Newest first</option>
            <option value="old">Oldest first</option>
            <option value="title">Title A–Z</option>
          </select>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={exportCsv} disabled={shown.length === 0}>
          Export CSV
        </button>
      </div>
      <p className="works-count" aria-live="polite">
        Showing {shown.length} of {works.length} {works.length === 1 ? "work" : "works"}
      </p>
      {shown.length === 0 && <p className="empty">No works match these filters.</p>}

      <ul className="works" aria-label="Your works">
        {shown.map((w) => {
          const tx = w.tx_hash ? explorerTxUrl(w.tx_hash) : null;
          const status = w.status === "submitting" ? "pending" : w.status;
          return (
            <li key={w.id} className="work">
              <div>
                {w.category && <span className="work-cat">{CATEGORY_LABEL[w.category]}</span>}
                <h3 className="work-title">{w.title ?? <span className="untitled">Untitled</span>}</h3>
                {w.description && <p className="work-desc">{w.description}</p>}
                {w.parent_id && (
                  <p className="work-desc">
                    New version of {works.find((p) => p.id === w.parent_id)?.title ?? "an earlier work"}
                  </p>
                )}
                {!!w.collaborators?.length && <p className="work-desc">Made with {w.collaborators.join(", ")}</p>}
                {!!w.tags?.length && (
                  <div className="work-tags">
                    {w.tags.map((t) => (
                      <span key={t} className="work-tag">#{t}</span>
                    ))}
                  </div>
                )}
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
                {w.status === "anchored" && <Link href={`/w/${w.hash}`}>Public link &amp; badge</Link>}
                {w.status === "anchored" && w.is_public !== undefined && (
                  <label className="public-toggle">
                    <input type="checkbox" checked={publicIds.has(w.id)} onChange={(e) => togglePublic(w, e.target.checked)} />
                    Show on my profile
                  </label>
                )}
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

      <Modal open={!!preview} onClose={closePreview} label="Work preview" wide={!!preview?.pdf}>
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
            {preview.pdf ? (
              <CertificateImage bytes={preview.pdf} alt={`Certificate for ${preview.work.title ?? "Untitled"}`} />
            ) : (
              <p className="hint">The certificate becomes available once the work is recorded on the blockchain.</p>
            )}
            <div className="modal-actions">
              {preview.pdf && (
                <button className="btn btn-sm modal-primary" onClick={() => certificate(preview.work)}>
                  Download certificate
                </button>
              )}
              <Link className="btn btn-ghost btn-sm" href={`/verify?hash=${preview.work.hash}`}>
                Verify
              </Link>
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
              <button className="btn btn-sm btn-danger-solid modal-primary" onClick={confirmDelete} disabled={deleting}>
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
