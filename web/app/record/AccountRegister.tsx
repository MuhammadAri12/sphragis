"use client";

import Link from "next/link";
import { useState } from "react";
import { FileHasher } from "@/components/FileHasher";
import { RecordFacts } from "@/components/RecordFacts";
import type { ChainRecord } from "@/lib/chain";
import { formatWaktu } from "@/lib/format";
import type { Hex32 } from "@/lib/hash";
import { CATEGORIES } from "@/lib/works";

export const CATEGORY_LABEL: Record<(typeof CATEGORIES)[number], string> = {
  design: "Design", writing: "Writing", code: "Code", photo: "Photo", music: "Music", video: "Video", other: "Other",
};

type State =
  | { kind: "idle" }
  | { kind: "ready"; hash: Hex32; fileName: string }
  | { kind: "sending" }
  | { kind: "queued" }
  | { kind: "on-chain"; record: ChainRecord; mine: boolean }
  | { kind: "already-queued" }
  | { kind: "error"; message: string };

/** Pencatatan lewat akun: hash dikirim ke antrean, gas dibayar situs. */
export function AccountRegister({ previous = [] }: { previous?: { id: string; title: string | null }[] }) {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [tags, setTags] = useState("");
  const [collaborators, setCollaborators] = useState("");
  const [parentId, setParentId] = useState("");

  async function submit(hash: Hex32) {
    setState({ kind: "sending" });
    try {
      const res = await fetch("/api/works", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ hash, title, description, category: category || null, tags, collaborators, parentId: parentId || null }),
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
          <div>
            <label htmlFor="desc">Description <span className="muted" style={{ fontWeight: 400 }}>(optional)</span></label>
            <textarea id="desc" rows={3} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What is this work? For example: final logo for a coffee shop, sent to the client." />
          </div>
          <div className="meta-grid">
            <div>
              <label htmlFor="cat">Category</label>
              <select id="cat" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">Choose…</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="tags">Tags</label>
              <input id="tags" type="text" maxLength={320} value={tags} onChange={(e) => setTags(e.target.value)} placeholder="logo, client, final" aria-describedby="tags-hint" />
              <span id="tags-hint" className="hint">Separate with commas. Up to 10.</span>
            </div>
          </div>
          <div className="meta-grid">
            <div>
              <label htmlFor="collab">Made with <span className="muted" style={{ fontWeight: 400 }}>(optional)</span></label>
              <input id="collab" type="text" maxLength={640} value={collaborators} onChange={(e) => setCollaborators(e.target.value)} placeholder="Ana Putri, Budi" aria-describedby="collab-hint" />
              <span id="collab-hint" className="hint">Names of people who made it with you. Printed on the certificate.</span>
            </div>
            {previous.length > 0 && (
              <div>
                <label htmlFor="parent">New version of</label>
                <select id="parent" value={parentId} onChange={(e) => setParentId(e.target.value)} aria-describedby="parent-hint">
                  <option value="">Not a new version</option>
                  {previous.map((p) => (
                    <option key={p.id} value={p.id}>{p.title ?? "Untitled"}</option>
                  ))}
                </select>
                <span id="parent-hint" className="hint">Links this file to an earlier work you recorded.</span>
              </div>
            )}
          </div>
          <p className="hint">Title, description, category, tags and names stay private in your list. Only the fingerprint goes on the blockchain.</p>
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
              Your work is sent to the blockchain in the next daily batch. Follow its status in <Link href="/dashboard">My works</Link>.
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
