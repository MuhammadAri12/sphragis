import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Limitations } from "@/components/Limitations";
import { currentUser } from "@/lib/supabase/server";
import { AccountRegister } from "./AccountRegister";
import { CatatTabs } from "./CatatTabs";
import { WalletRegister } from "./WalletRegister";

export const metadata: Metadata = { title: "Catat karya — Sphragis" };

async function Panel() {
  const user = await currentUser();
  if (!user) {
    return (
      <div className="sheet stack">
        <p className="sheet-title">Masuk dulu</p>
        <p style={{ margin: 0 }}>Masuk dengan email untuk mencatat karya. Kamu tidak perlu wallet atau kripto.</p>
        <Link href="/login?next=/catat" className="btn">
          Masuk dengan email
        </Link>
      </div>
    );
  }
  return <AccountRegister />;
}

export default function CatatPage() {
  return (
    <div className="container">
      <header className="page-head">
        <p className="eyebrow">Catat</p>
        <h1>Catat karya</h1>
        <p className="lead">Pilih file desain, tulisan, atau kode. Sidik digitalnya dicatat ke blockchain beserta waktunya.</p>
      </header>
      <div className="split">
        <section aria-label="Formulir pencatatan">
          <CatatTabs
            account={
              <Suspense fallback={<p className="status-line">Memuat…</p>}>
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
