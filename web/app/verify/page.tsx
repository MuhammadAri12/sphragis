import { Suspense } from "react";
import type { Metadata } from "next";
import { Limitations } from "@/components/Limitations";
import { VerifyPanel } from "./VerifyPanel";

export const metadata: Metadata = { title: "Verify a work — Sphragis" };

async function Panel({ searchParams }: Pick<PageProps<"/verify">, "searchParams">) {
  const { hash } = await searchParams;
  return <VerifyPanel initialHash={typeof hash === "string" ? hash : undefined} />;
}

export default function VerifyPage(props: PageProps<"/verify">) {
  return (
    <div className="container">
      <header className="page-head">
        <h1>Verify a work</h1>
        <p className="lead">
          Anyone can check. Choose a file or paste its hash; this page reads the record straight from the blockchain, so you
          don&apos;t have to trust our server.
        </p>
      </header>
      <div className="split">
        <section aria-label="Verification">
          <Suspense fallback={<p className="status-line">Loading…</p>}>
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
