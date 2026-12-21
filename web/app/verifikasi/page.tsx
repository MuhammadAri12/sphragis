import { Suspense } from "react";
import type { Metadata } from "next";
import { Limitations } from "@/components/Limitations";
import { VerifyPanel } from "./VerifyPanel";

export const metadata: Metadata = { title: "Verifikasi karya — Notaris Karya" };

async function Panel({ searchParams }: Pick<PageProps<"/verifikasi">, "searchParams">) {
  const { hash } = await searchParams;
  return <VerifyPanel initialHash={typeof hash === "string" ? hash : undefined} />;
}

export default function VerifikasiPage(props: PageProps<"/verifikasi">) {
  return (
    <div className="container grid-2">
      <section>
        <h1>Verifikasi karya</h1>
        <p className="muted">
          Siapa saja bisa memeriksa. Taruh file atau tempel hash-nya, dan halaman ini membaca catatan langsung dari
          blockchain, tanpa perlu memercayai server kami.
        </p>
        <Suspense fallback={<p className="muted">Memuat…</p>}>
          <Panel searchParams={props.searchParams} />
        </Suspense>
      </section>
      <section>
        <Limitations />
      </section>
    </div>
  );
}
