import Link from "next/link";
import { Suspense } from "react";
import { headers } from "next/headers";
import type { Metadata } from "next";
import { RecordFacts } from "@/components/RecordFacts";
import { lookupHash, type ChainRecord } from "@/lib/chain";
import { formatWaktu } from "@/lib/format";
import { normalizeHash, type Hex32 } from "@/lib/hash";
import { EmbedCode } from "./EmbedCode";

// Halaman per hash selalu dibaca saat diminta, tidak di-prerender.
export const instant = false;

export const metadata: Metadata = {
  title: "Recorded work — Sphragis",
  description: "Public proof-of-time record of a file fingerprint on Sphragis.",
  robots: { index: false },
};

/** Halaman publik satu karya. Hanya data dari blockchain: tanpa judul, email, atau isi file. */
export default function WorkPage(props: PageProps<"/w/[hash]">) {
  return (
    <Suspense fallback={<div className="container"><p className="status-line">Reading the blockchain…</p></div>}>
      <Record params={props.params} />
    </Suspense>
  );
}

async function Record({ params }: Pick<PageProps<"/w/[hash]">, "params">) {
  const { hash: raw } = await params;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "sphragis.ariwzz.site";
  const origin = `${h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")}://${host}`;
  let hash: Hex32 | null = null;
  let record: ChainRecord | null = null;
  let failed = false;
  try {
    hash = normalizeHash(raw);
    record = await lookupHash(hash);
  } catch {
    failed = hash !== null;
  }

  return (
    <div className="container">
      <header className="page-head">
        <span className="eyebrow">Public record</span>
        <h1>{record ? "This work is recorded." : "No record found."}</h1>
        <p className="lead">
          {record
            ? `A file with this fingerprint was recorded on a public blockchain on ${formatWaktu(record.timestamp).utc}.`
            : !hash
              ? "This link does not contain a valid fingerprint."
              : failed
                ? "The blockchain cannot be reached right now. Try again in a moment."
                : "No file with this fingerprint has been recorded on Sphragis."}
        </p>
      </header>

      {record && hash && (
        <div className="split">
          <section className="sheet stack" aria-label="Record">
            <RecordFacts record={record} />
            <p className="hint">
              To check a copy of the file yourself, open it on the{" "}
              <Link href={`/verify?hash=${hash}`}>Verify page</Link>. The file never leaves your device.
            </p>
          </section>
          <aside className="stack">
            <div className="sheet stack">
              <h2 className="sheet-title">Show it on your portfolio</h2>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/badge/${hash}`} alt="Recorded on Sphragis badge" height={36} className="badge-preview" />
              <EmbedCode hash={hash} origin={origin} />
            </div>
          </aside>
        </div>
      )}
      {!record && (
        <p>
          <Link className="btn btn-seal" href="/record">
            Record a work
          </Link>
        </p>
      )}
    </div>
  );
}
