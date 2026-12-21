import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { NotConfigured } from "@/components/NotConfigured";
import { supabaseConfigured } from "@/lib/supabase/config";
import { currentUser, supabaseServer } from "@/lib/supabase/server";
import { WorksTable, type WorkView } from "./WorksTable";

export const metadata: Metadata = { title: "Karyaku — Notaris Karya" };

async function Works() {
  const user = await currentUser();
  if (!user) {
    return (
      <Link href="/login?next=/dashboard" className="btn">
        Masuk dengan email
      </Link>
    );
  }
  const { data, error } = await (await supabaseServer())
    .from("works")
    .select("id,title,hash,status,tx_hash,block_number,block_time,created_at")
    .order("created_at", { ascending: false });
  if (error) return <div className="result err small">Gagal memuat karya: {error.message}</div>;
  return <WorksTable works={(data ?? []) as WorkView[]} email={user.email} />;
}

export default function DashboardPage() {
  return (
    <div className="container">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 16, flexWrap: "wrap", marginBottom: 24 }}>
        <div>
          <h1 style={{ marginBottom: 4 }}>Karyaku</h1>
          <p className="muted" style={{ margin: 0 }}>
            Karya yang menunggu akan tercatat di blockchain dalam beberapa menit.
          </p>
        </div>
        <Link href="/catat" className="btn btn-seal">
          Catat karya baru
        </Link>
      </div>
      {supabaseConfigured() ? (
        <Suspense fallback={<p className="muted">Memuat…</p>}>
          <Works />
        </Suspense>
      ) : (
        <NotConfigured />
      )}
    </div>
  );
}
