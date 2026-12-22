"use client";

import Link from "next/link";
import { useState } from "react";
import { FileHasher } from "@/components/FileHasher";
import { RecordFacts } from "@/components/RecordFacts";
import type { ChainRecord } from "@/lib/chain";
import { formatWaktu } from "@/lib/format";
import type { Hex32 } from "@/lib/hash";
import { CATEGORIES } from "@/lib/works";
import { imageDHash } from "@/lib/similar";
import { T, useT } from "@/lib/i18n";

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
  const t = useT();
  const [state, setState] = useState<State>({ kind: "idle" });
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [tags, setTags] = useState("");
  const [collaborators, setCollaborators] = useState("");
  const [parentId, setParentId] = useState("");
  const [phash, setPhash] = useState<string | null>(null);
  const [similar, setSimilar] = useState<{ hash: string; blockTime: string; mine: boolean }[]>([]);

  // Untuk gambar: cari gambar mirip yang sudah tercatat, sebelum pengguna menekan "Record".
  async function checkSimilar(hash: Hex32, file: File) {
    setSimilar([]);
    const p = await imageDHash(file);
    setPhash(p);
    if (!p) return;
    const res = await fetch("/api/similar", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ hash, phash: p }),
    }).catch(() => null);
    if (res?.ok) setSimilar((await res.json()).matches ?? []);
  }

  async function submit(hash: Hex32) {
    setState({ kind: "sending" });
    try {
      const res = await fetch("/api/works", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ hash, title, description, category: category || null, tags, collaborators, parentId: parentId || null, phash }),
      });
      const body = await res.json();
      if (res.status === 201) setState({ kind: "queued" });
      else if (body.code === "ALREADY_ON_CHAIN") setState({ kind: "on-chain", record: body.record, mine: body.mine });
      else if (body.code === "ALREADY_QUEUED") setState({ kind: "already-queued" });
      else if (body.code === "QUOTA_FULL")
        setState({ kind: "error", message: t("Your account can record up to {quota} works, and you have used them all.", { quota: body.quota }) });
      else setState({ kind: "error", message: body.error ?? "Something went wrong. Try again." });
    } catch {
      setState({ kind: "error", message: "Could not reach the server. Try again." });
    }
  }

  return (
    <div className="stack">
      <FileHasher
        onHashed={(hash, file) => {
          setState({ kind: "ready", hash, fileName: file.name });
          checkSimilar(hash, file);
        }}
      />
      {state.kind === "ready" && (
        <div className="sheet stack">
          <div>
            <p className="sheet-title" style={{ marginBottom: 8 }}><T>{"Fingerprint (SHA-256)"}</T></p>
            <div className="hash-out">{state.hash}</div>
          </div>
          <div>
            <label htmlFor="title"><T>{"Title"}</T>{" "}<span className="muted" style={{ fontWeight: 400 }}><T>{"(optional)"}</T></span></label>
            <input id="title" aria-describedby="title-hint" type="text" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={state.fileName} />
            <span id="title-hint" className="hint"><T>{"Only saved to your list. It is not written to the blockchain."}</T></span>
          </div>
          <div>
            <label htmlFor="desc"><T>{"Description"}</T>{" "}<span className="muted" style={{ fontWeight: 400 }}><T>{"(optional)"}</T></span></label>
            <textarea id="desc" rows={3} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("What is this work? For example: final logo for a coffee shop, sent to the client.")} />
          </div>
          <div className="meta-grid">
            <div>
              <label htmlFor="cat"><T>{"Category"}</T></label>
              <select id="cat" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value=""><T>{"Choose…"}</T></option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{t(CATEGORY_LABEL[c])}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="tags"><T>{"Tags"}</T></label>
              <input id="tags" type="text" maxLength={320} value={tags} onChange={(e) => setTags(e.target.value)} placeholder={t("logo, client, final")} aria-describedby="tags-hint" />
              <span id="tags-hint" className="hint"><T>{"Separate with commas. Up to 10."}</T></span>
            </div>
          </div>
          <div className="meta-grid">
            <div>
              <label htmlFor="collab"><T>{"Made with"}</T>{" "}<span className="muted" style={{ fontWeight: 400 }}><T>{"(optional)"}</T></span></label>
              <input id="collab" type="text" maxLength={640} value={collaborators} onChange={(e) => setCollaborators(e.target.value)} placeholder="Ana Putri, Budi" aria-describedby="collab-hint" />
              <span id="collab-hint" className="hint"><T>{"Names of people who made it with you. Printed on the certificate."}</T></span>
            </div>
            {previous.length > 0 && (
              <div>
                <label htmlFor="parent"><T>{"New version of"}</T></label>
                <select id="parent" value={parentId} onChange={(e) => setParentId(e.target.value)} aria-describedby="parent-hint">
                  <option value=""><T>{"Not a new version"}</T></option>
                  {previous.map((p) => (
                    <option key={p.id} value={p.id}>{p.title ?? t("Untitled")}</option>
                  ))}
                </select>
                <span id="parent-hint" className="hint"><T>{"Links this file to an earlier work you recorded."}</T></span>
              </div>
            )}
          </div>
          <p className="hint"><T>{"Title, description, category, tags and names stay private in your list. Only the fingerprint goes on the blockchain."}</T></p>
          {similar.length > 0 && (
            <div className="result warn" role="status">
              <h3><T>{"A similar image is already recorded"}</T></h3>
              <p>
                {similar.some((m) => !m.mine)
                  ? t("This image looks like one that someone else recorded. It is not the same file, so you can still record yours. Check that your drafts and source files are safe.")
                  : t("This looks like a version of an image you recorded before. Consider linking it as a new version.")}
              </p>
              <ul className="similar-list">
                {similar.map((m) => (
                  <li key={m.hash}>
                    {t(m.mine ? "Yours, recorded {when}" : "Someone else, recorded {when}", { when: formatWaktu(Math.floor(new Date(m.blockTime).getTime() / 1000)).utc })}{" "}
                    · <Link href={`/w/${m.hash}`}><T>{"See the record"}</T></Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <button className="btn btn-seal btn-block" onClick={() => submit(state.hash)}>
            <T>{"Record this work"}</T>
          </button>
        </div>
      )}
      <div aria-live="polite">
        {state.kind === "sending" && <p className="status-line"><T>{"Sending…"}</T></p>}
        {state.kind === "queued" && (
          <div className="result ok">
            <h3><T>{"Queued"}</T></h3>
            <p>
              <T>{"Your work is sent to the blockchain in the next daily batch. Follow its status in"}</T>{" "}<Link href="/dashboard"><T>{"My works"}</T></Link>.
            </p>
          </div>
        )}
        {state.kind === "already-queued" && (
          <div className="result warn">
            <p>
              <T>{"You have already sent this file. See it in"}</T>{" "}<Link href="/dashboard"><T>{"My works"}</T></Link>.
            </p>
          </div>
        )}
        {state.kind === "on-chain" && (
          <div className={`result ${state.mine ? "ok" : "warn"}`}>
            <h3>{state.mine ? t("Already recorded by you") : t("Already recorded by someone else")}</h3>
            <p>
              {state.mine
                ? t("This file was already recorded through your account.")
                : t("The exact same file was recorded by someone else on {when}. The first record is the one that counts.", { when: formatWaktu(state.record.timestamp).utc })}
            </p>
            <RecordFacts record={state.record} />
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
