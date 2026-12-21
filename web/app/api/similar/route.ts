import { findSimilar } from "@/lib/similar";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { currentUser } from "@/lib/supabase/server";

/**
 * POST /api/similar { hash, phash } → gambar tercatat yang mirip.
 * Hanya mengembalikan sidik jari dan waktu (keduanya sudah publik di blockchain), tanpa pemilik atau judul orang lain.
 */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Please sign in first" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  if (typeof body.phash !== "string" || !/^[0-9a-f]{16}$/.test(body.phash)) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  const { data, error } = await supabaseAdmin()
    .from("works")
    .select("hash,phash,block_time,user_id")
    .eq("status", "anchored")
    .not("phash", "is", null)
    .limit(20000);
  if (error) return Response.json({ matches: [] }); // migrasi 0008 belum dijalankan
  const matches = findSimilar(body.phash, String(body.hash ?? ""), data as { hash: string; phash: string; block_time: string; user_id: string }[])
    .slice(0, 5)
    .map((m) => ({ hash: m.hash, blockTime: m.block_time, mine: m.user_id === user.id, distance: m.distance }));
  return Response.json({ matches });
}
