import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { NotConfigured } from "@/components/NotConfigured";
import { supabaseConfigured } from "@/lib/supabase/config";
import { currentUser, supabaseServer } from "@/lib/supabase/server";
import { WorksTable, type WorkView } from "./WorksTable";

export const metadata: Metadata = { title: "Karyaku — Sphragis" };

async function Works() {
  const user = await currentUser();
  if (!user) {
    return (
      <div className="empty">
        <p>Masuk untuk melihat karya yang sudah kamu catat.</p>
        <Link href="/login?next=/dashboard" className="btn">
          Masuk dengan email
        </Link>
      </div>
    );
  }
  const { data, error } = await (await supabaseServer())
    .from("works")
    .select("id,title,hash,status,tx_hash,block_number,block_time,created_at")
    .order("created_at", { ascending: false });
  if (error)
    return (
      <div className="result err" role="alert">
        <p>Gagal memuat karya: {error.message}</p>
      </div>
    );
  return (
    <>
      <div className="account-bar">
        <span>
          Masuk sebagai <strong>{user.email ?? "akun tanpa email"}</strong>
        </span>
        <form action="/auth/logout" method="post">
          <button type="submit" className="btn btn-ghost btn-sm">
            Keluar
          </button>
        </form>
      </div>
      <WorksTable works={(data ?? []) as WorkView[]} email={user.email} />
    </>
  );
}

export default function DashboardPage() {
  return (
    <div className="container">
      <header className="page-head page-head-row">
        <div>
          <h1>Karyaku</h1>
          <p className="lead">Karya yang menunggu akan tercatat di blockchain dalam beberapa menit.</p>
        </div>
        <Link href="/catat" className="btn btn-seal">
          Catat karya baru
        </Link>
      </header>
      {supabaseConfigured() ? (
        <Suspense fallback={<p className="status-line">Memuat…</p>}>
          <Works />
        </Suspense>
      ) : (
        <NotConfigured />
      )}
    </div>
  );
}
