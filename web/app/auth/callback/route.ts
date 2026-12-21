import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/redirect";
import { supabaseServer } from "@/lib/supabase/server";

/** Tautan magic link mendarat di sini; tukar kode menjadi sesi lalu arahkan kembali. */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  // Hanya izinkan path internal agar tidak bisa dipakai untuk open redirect.
  const next = safeNextPath(url.searchParams.get("next"));

  if (code) {
    const { error } = await (await supabaseServer()).auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }
  return NextResponse.redirect(new URL("/login?gagal=1", url.origin));
}
