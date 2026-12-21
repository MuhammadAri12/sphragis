import { Suspense } from "react";
import type { Metadata } from "next";
import { Limitations } from "@/components/Limitations";
import { VerifyPanel } from "./VerifyPanel";

export const metadata: Metadata = { title: "Verifikasi karya — Sphragis" };

async function Panel({ searchParams }: Pick<PageProps<"/verifikasi">, "searchParams">) {
  const { hash } = await searchParams;
  return <VerifyPanel initialHash={typeof hash === "string" ? hash : undefined} />;
}

export default function VerifikasiPage(props: PageProps<"/verifikasi">) {
  return (
    <div className="container">
      <header className="page-head">
        <p className="eyebrow">Verifikasi</p>
        <h1>Verifikasi karya</h1>
        <p className="lead">
          Siapa saja bisa memeriksa. Pilih file atau tempel hash-nya; halaman ini membaca catatan langsung dari blockchain,
          tanpa perlu memercayai server kami.
        </p>
      </header>
      <div className="split">
        <section aria-label="Pemeriksaan">
          <Suspense fallback={<p className="status-line">Memuat…</p>}>
            <Panel searchParams={props.searchParams} />
          </Suspense>
        </section>
        <aside>
          <Limitations />
        </aside>
      </div>
    </div>
  );
}
