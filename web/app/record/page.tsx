import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Limitations } from "@/components/Limitations";
import { currentUser, supabaseServer } from "@/lib/supabase/server";
import { AccountRegister } from "./AccountRegister";
import { CatatTabs } from "./CatatTabs";
import { WalletRegister } from "./WalletRegister";

export const metadata: Metadata = { title: "Record a work — Sphragis" };

async function Panel() {
  const user = await currentUser();
  if (!user) {
    return (
      <div className="sheet stack">
        <p className="sheet-title">Sign in first</p>
        <p style={{ margin: 0 }}>Sign in with your email to record a work. No wallet or crypto needed. Each account can record up to 2 works.</p>
        <Link href="/login?next=/record" className="btn">
          Sign in with email
        </Link>
      </div>
    );
  }
  // Karya sebelumnya, untuk pilihan "versi baru dari…". RLS membatasi ke milik pengguna sendiri.
  const { data } = await (await supabaseServer())
    .from("works")
    .select("id,title,created_at")
    .is("hidden_at", null)
    .order("created_at", { ascending: false })
    .limit(50);
  return <AccountRegister previous={(data ?? []).map((w) => ({ id: w.id as string, title: (w.title as string | null) ?? null }))} />;
}

export default function CatatPage() {
  return (
    <div className="container">
      <header className="page-head">
        <h1>Record a work</h1>
        <p className="lead">Choose a design, text, or code file. Its fingerprint is recorded on a blockchain together with the time.</p>
      </header>
      <div className="split">
        <section aria-label="Recording form">
          <CatatTabs
            account={
              <Suspense fallback={<p className="status-line">Loading…</p>}>
                <Panel />
              </Suspense>
            }
            wallet={<WalletRegister />}
          />
        </section>
        <aside>
          <Limitations />
        </aside>
      </div>
    </div>
  );
}
