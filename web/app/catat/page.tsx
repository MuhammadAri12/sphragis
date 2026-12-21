import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Limitations } from "@/components/Limitations";
import { currentUser } from "@/lib/supabase/server";
import { AccountRegister } from "./AccountRegister";
import { CatatTabs } from "./CatatTabs";
import { WalletRegister } from "./WalletRegister";

export const metadata: Metadata = { title: "Catat karya — Notaris Karya" };

async function Panel() {
  const user = await currentUser();
  if (!user) {
    return (
      <div className="card stack">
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
    <div className="container grid-2">
      <section>
        <h1>Catat karya</h1>
        <p className="muted">
          Pilih file desain, tulisan, atau kode. Sidik digitalnya dicatat ke blockchain beserta waktunya. Biaya jaringan
          kami tanggung.
        </p>
        <CatatTabs
          account={
            <Suspense fallback={<p className="muted">Memuat…</p>}>
              <Panel />
            </Suspense>
          }
          wallet={<WalletRegister />}
        />
      </section>
      <section>
        <Limitations />
      </section>
    </div>
  );
}
