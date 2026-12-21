import { Suspense } from "react";
import type { Metadata } from "next";
import { supabaseConfigured } from "@/lib/supabase/config";
import { LoginForm } from "./LoginForm";
import { NotConfigured } from "@/components/NotConfigured";
import { safeNextPath } from "@/lib/redirect";

export const metadata: Metadata = { title: "Masuk — Notaris Karya" };

async function Form({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const sp = await searchParams;
  const next = safeNextPath(typeof sp.next === "string" ? sp.next : null);
  return <LoginForm next={next} failed={sp.gagal === "1"} />;
}

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <div className="container" style={{ maxWidth: 480 }}>
      <h1>Masuk</h1>
      <p className="muted">Tanpa kata sandi. Kami kirim tautan masuk ke emailmu.</p>
      {supabaseConfigured() ? (
        <Suspense fallback={null}>
          <Form searchParams={props.searchParams} />
        </Suspense>
      ) : (
        <NotConfigured />
      )}
    </div>
  );
}
