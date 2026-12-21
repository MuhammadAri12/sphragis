import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { formatWaktu, shortHash } from "@/lib/format";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { CATEGORY_LABEL } from "@/app/record/AccountRegister";
import type { Category } from "@/lib/works";
import { T } from "@/lib/i18n";

export const instant = false;
export const metadata: Metadata = { title: "Profile — Sphragis", robots: { index: false } };

type PublicWork = { id: string; title: string | null; hash: string; block_time: string; category: Category | null };

/** Profil publik: hanya nama, bio, dan karya yang dipilih pemiliknya. Email tidak pernah ditampilkan. */
export default function ProfilePage(props: PageProps<"/u/[handle]">) {
  return (
    <div className="container">
      <Suspense fallback={<p className="status-line"><T>{"Loading…"}</T></p>}>
        <Profile params={props.params} />
      </Suspense>
    </div>
  );
}

async function Profile({ params }: Pick<PageProps<"/u/[handle]">, "params">) {
  const { handle } = await params;
  const db = supabaseAdmin();
  const { data: profile } = await db
    .from("profiles")
    .select("user_id,handle,display_name,bio")
    .eq("handle", handle.toLowerCase())
    .maybeSingle();
  if (!profile) {
    return (
      <header className="page-head">
        <h1><T>{"No profile here."}</T></h1>
        <p className="lead"><T>{"There is no Sphragis profile at this address."}</T></p>
      </header>
    );
  }
  const { data } = await db
    .from("works")
    .select("id,title,hash,block_time,category")
    .eq("user_id", profile.user_id)
    .eq("is_public", true)
    .eq("status", "anchored")
    .is("hidden_at", null)
    .order("block_time", { ascending: false });
  const works = (data ?? []) as PublicWork[];
  return (
    <>
      <header className="page-head">
        <span className="eyebrow">@{profile.handle}</span>
        <h1>{profile.display_name ?? profile.handle}</h1>
        {profile.bio && <p className="lead">{profile.bio}</p>}
      </header>
      {works.length === 0 ? (
        <p className="empty"><T>{"No public works yet."}</T></p>
      ) : (
        <ul className="profile-works">
          {works.map((w) => (
            <li key={w.id} className="sheet">
              {w.category && <span className="work-cat"><T>{CATEGORY_LABEL[w.category]}</T></span>}
              <h2 className="work-title">{w.title ?? "Untitled"}</h2>
              <p className="work-desc">
                Recorded {formatWaktu(Math.floor(new Date(w.block_time).getTime() / 1000)).utc} ·{" "}
                <span className="mono">{shortHash(w.hash as `0x${string}`)}</span>
              </p>
              <Link href={`/w/${w.hash}`}><T>{"See the record"}</T></Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
