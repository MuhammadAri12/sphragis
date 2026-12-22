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
import { Labeled, T } from "@/lib/i18n";

export const metadata: Metadata = { title: "My works — Sphragis" };

async function Works() {
  const user = await currentUser();
  if (!user) {
    return (
      <div className="empty">
        <p><T>{"Sign in to see the works you have recorded."}</T></p>
        <Link href="/login?next=/dashboard" className="btn">
          <T>{"Sign in with email"}</T>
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
        <p><T>{"Could not load your works:"}</T> {error.message}</p>
      </div>
    );
  const quota = await accountQuota(user.id);
  const used = Math.min(count ?? data?.length ?? 0, quota);
  const pkg = quotaPackage();
  return (
    <>
      <div className="account-bar">
        <span>
          <T>{"Signed in as"}</T>{" "}<strong>{user.email ?? <T>{"an account without email"}</T>}</strong>
        </span>
        <Labeled as="span" className="quota" label="{used} of {quota} works used" vars={{ used, quota }}>
          {Array.from({ length: Math.min(quota, 10) }, (_, i) => (
            <span key={i} className="quota-pip" data-used={i < used} aria-hidden />
          ))}
          <T vars={{ used, quota }}>{"{used} of {quota} works used"}</T>
        </Labeled>
        {pkg && used >= quota - 1 && <BuyQuota works={pkg.works} price={pkg.price} />}
        <form action="/auth/logout" method="post">
          <button type="submit" className="btn btn-ghost btn-sm">
            <T>{"Sign out"}</T>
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
          <h1><T>{"My works"}</T></h1>
          <p className="lead"><T>{"Queued works are sent to the blockchain in a daily batch."}</T></p>
        </div>
        <Link href="/record" className="btn btn-seal">
          <T>{"Record a new work"}</T>
        </Link>
      </header>
      {supabaseConfigured() ? (
        <Suspense fallback={<p className="status-line"><T>{"Loading…"}</T></p>}>
          <Works />
        </Suspense>
      ) : (
        <NotConfigured />
      )}
    </div>
  );
}
