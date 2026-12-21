import { Suspense } from "react";
import Link from "next/link";
import type { Profile } from "@/lib/profile";
import { ProfileSettings } from "./ProfileSettings";
import { BuyQuota } from "./BuyQuota";
import { accountQuota } from "@/lib/quota";
import { quotaPackage } from "@/lib/payment";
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
  // Dicoba dari yang paling lengkap: kolom dari migrasi 0005/0006 mungkin belum ada.
  const query = (cols: string) => db.from("works").select(cols).is("hidden_at", null).order("created_at", { ascending: false });
  let res = await query(`${COLS},description,category,tags,collaborators,parent_id,is_public`);
  for (const cols of [`${COLS},description,category,tags,collaborators,parent_id`, `${COLS},description,category,tags`, COLS]) {
    if (!(res.error && /description|category|tags|collaborators|parent_id|is_public/.test(res.error.message))) break;
    res = await query(cols);
  }
  const { data, error } = res;
  // Profil publik (migrasi 0007). Kalau tabelnya belum ada, anggap belum punya profil.
  const { data: profile } = await db.from("profiles").select("handle,display_name,bio").maybeSingle();
  // Karya tercatat yang disembunyikan tetap memakai jatah.
  const { count } = await db.from("works").select("id", { count: "exact", head: true });
  if (error)
    return (
      <div className="result err" role="alert">
        <p>Could not load your works: {error.message}</p>
      </div>
    );
  const quota = await accountQuota(user.id);
  const used = Math.min(count ?? data?.length ?? 0, quota);
  const pkg = quotaPackage();
  return (
    <>
      <div className="account-bar">
        <span>
          Signed in as <strong>{user.email ?? "an account without email"}</strong>
        </span>
        <span className="quota" aria-label={`${used} of ${quota} works used`}>
          {Array.from({ length: Math.min(quota, 10) }, (_, i) => (
            <span key={i} className="quota-pip" data-used={i < used} aria-hidden />
          ))}
          {used} of {quota} works used
        </span>
        {pkg && used >= quota - 1 && <BuyQuota works={pkg.works} price={pkg.price} />}
        <form action="/auth/logout" method="post">
          <button type="submit" className="btn btn-ghost btn-sm">
            Sign out
          </button>
        </form>
      </div>
      <ProfileSettings initial={(profile as Profile | null) ?? null} />
      <WorksTable works={(data ?? []) as unknown as WorkView[]} email={user.email} />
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
