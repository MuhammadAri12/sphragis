import { Suspense } from "react";
import type { Metadata } from "next";
import { Limitations } from "@/components/Limitations";
import { VerifyPanel } from "./VerifyPanel";
import { Labeled, T } from "@/lib/i18n";

export const metadata: Metadata = { title: "Verify a work — Sphragis" };

async function Panel({ searchParams }: Pick<PageProps<"/verify">, "searchParams">) {
  const { hash } = await searchParams;
  return <VerifyPanel initialHash={typeof hash === "string" ? hash : undefined} />;
}

export default function VerifyPage(props: PageProps<"/verify">) {
  return (
    <div className="container">
      <header className="page-head">
        <h1><T>{"Verify a work"}</T></h1>
        <p className="lead">
          <T>{"Anyone can check. Choose a file or paste its hash; this page reads the record straight from the blockchain, so you don't have to trust our server."}</T>
        </p>
      </header>
      <div className="split">
        <Labeled as="section" label="Verification">
          <Suspense fallback={<p className="status-line"><T>{"Loading…"}</T></p>}>
            <Panel searchParams={props.searchParams} />
          </Suspense>
        </Labeled>
        <aside>
          <Limitations />
        </aside>
      </div>
    </div>
  );
}
