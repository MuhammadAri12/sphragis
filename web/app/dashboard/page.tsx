import { Suspense } from "react";
import Link from "next/link";
import { ACCOUNT_QUOTA } from "@/lib/works";
import type { Metadata } from "next";
import { NotConfigured } from "@/components/NotConfigured";
import { supabaseConfigured } from "@/lib/supabase/config";
import { currentUser, supabaseServer } from "@/lib/supabase/server";
import { WorksTable, type WorkView } from "./WorksTable";

export const metadata: Metadata = { title: "My works — Sphragis" };

async function Works() {
  const user = await currentUser();
  if (!user) {
    return (
      <div className="empty">
        <p>Sign in to see the works you have recorded.</p>
        <Link href="/login?next=/dashboard" className="btn">
          Sign in with email
        </Link>
      </div>
    );
  }
  const db = await supabaseServer();
  const COLS = "id,title,hash,status,tx_hash,block_number,block_time,created_at";
  let res = await db
    .from("works")
    .select(`${COLS},description,category,tags`)
    .is("hidden_at", null)
    .order("created_at", { ascending: false });
  // Sebelum migrasi 0005: kolom metadata belum ada.
  if (res.error && /description|category|tags/.test(res.error.message)) {
    res = (await db.from("works").select(COLS).is("hidden_at", null).order("created_at", { ascending: false })) as unknown as typeof res;
  }
  const { data, error } = res;
  // Karya tercatat yang disembunyikan tetap memakai jatah.
  const { count } = await db.from("works").select("id", { count: "exact", head: true });
  if (error)
    return (
      <div className="result err" role="alert">
        <p>Could not load your works: {error.message}</p>
      </div>
    );
  const used = Math.min(count ?? data?.length ?? 0, ACCOUNT_QUOTA);
  return (
    <>
      <div className="account-bar">
        <span>
          Signed in as <strong>{user.email ?? "an account without email"}</strong>
        </span>
        <span className="quota" aria-label={`${used} of ${ACCOUNT_QUOTA} works used`}>
          {Array.from({ length: ACCOUNT_QUOTA }, (_, i) => (
            <span key={i} className="quota-pip" data-used={i < used} aria-hidden />
          ))}
          {used} of {ACCOUNT_QUOTA} works used
        </span>
        <form action="/auth/logout" method="post">
          <button type="submit" className="btn btn-ghost btn-sm">
            Sign out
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
          <h1>My works</h1>
          <p className="lead">Queued works are sent to the blockchain in a daily batch.</p>
        </div>
        <Link href="/record" className="btn btn-seal">
          Record a new work
        </Link>
      </header>
      {supabaseConfigured() ? (
        <Suspense fallback={<p className="status-line">Loading…</p>}>
          <Works />
        </Suspense>
      ) : (
        <NotConfigured />
      )}
    </div>
  );
}
