import Link from "next/link";
import { Suspense } from "react";
import { headers } from "next/headers";
import type { Metadata } from "next";
import { RecordFacts } from "@/components/RecordFacts";
import { lookupHash, type ChainRecord } from "@/lib/chain";
import { formatWaktu } from "@/lib/format";
import { normalizeHash, type Hex32 } from "@/lib/hash";
import { EmbedCode } from "./EmbedCode";
import { Labeled, T } from "@/lib/i18n";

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
    <Suspense fallback={<div className="container"><p className="status-line"><T>{"Reading the blockchain…"}</T></p></div>}>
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
        <span className="eyebrow"><T>{"Public record"}</T></span>
        <h1><T>{record ? "This work is recorded." : "No record found."}</T></h1>
        <p className="lead">
          {record
            ? <T vars={{ when: formatWaktu(record.timestamp).utc }}>{"A file with this fingerprint was recorded on a public blockchain on {when}."}</T>
            : !hash
              ? <T>{"This link does not contain a valid fingerprint."}</T>
              : failed
                ? <T>{"The blockchain cannot be reached right now. Try again in a moment."}</T>
                : <T>{"No file with this fingerprint has been recorded on Sphragis."}</T>}
        </p>
      </header>

      {record && hash && (
        <div className="split">
          <Labeled as="section" className="sheet stack" label="Public record">
            <RecordFacts record={record} />
            <p className="hint">
              <T>{"To check a copy of the file yourself, open it on the"}</T>{" "}
              <Link href={`/verify?hash=${hash}`}><T>{"Verify page"}</T></Link><T>{". The file never leaves your device."}</T>
            </p>
          </Labeled>
          <aside className="stack">
            <div className="sheet stack">
              <h2 className="sheet-title"><T>{"Show it on your portfolio"}</T></h2>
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
            <T>{"Record a work"}</T>
          </Link>
        </p>
      )}
    </div>
  );
}
