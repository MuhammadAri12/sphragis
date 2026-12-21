import { Suspense } from "react";
import type { Metadata } from "next";
import { supabaseConfigured } from "@/lib/supabase/config";
import { LoginForm } from "./LoginForm";
import { NotConfigured } from "@/components/NotConfigured";
import { safeNextPath } from "@/lib/redirect";

export const metadata: Metadata = { title: "Masuk — Sphragis" };

async function Form({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const sp = await searchParams;
  const next = safeNextPath(typeof sp.next === "string" ? sp.next : null);
  return <LoginForm next={next} failed={sp.gagal === "1"} />;
}

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <div className="container">
      <div className="narrow" style={{ marginInline: "auto" }}>
        <p className="eyebrow">Masuk</p>
        <h1 style={{ fontSize: "clamp(2rem, 1.4rem + 2.6vw, 3rem)" }}>Masuk tanpa kata sandi.</h1>
        <p className="lead" style={{ marginBottom: 32 }}>
          Kami kirim tautan masuk ke emailmu. Buka tautannya di perangkat ini.
        </p>
        <div className="sheet">
          {supabaseConfigured() ? (
            <Suspense fallback={null}>
              <Form searchParams={props.searchParams} />
            </Suspense>
          ) : (
            <NotConfigured />
          )}
        </div>
      </div>
    </div>
  );
}
