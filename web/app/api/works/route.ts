import { lookupHash } from "@/lib/chain";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { currentUser } from "@/lib/supabase/server";
import { handlePostWork, type WorkStatus } from "@/lib/works";

export async function POST(req: Request) {
  return handlePostWork(req, {
    getUserId: async () => (await currentUser())?.id ?? null,
    lookupHash: (hash) => lookupHash(hash),
    insertWork: async ({ userId, hash, title, description, category, tags }) => {
      const db = supabaseAdmin();
      let { data, error } = await db
        .from("works")
        .insert({ user_id: userId, hash, title, description, category, tags })
        .select("id")
        .single();
      // Sebelum migrasi 0005 dijalankan, kolom metadata belum ada: simpan tanpa metadata.
      if (error && /description|category|tags/.test(error.message) && error.code !== "23505") {
        ({ data, error } = await db.from("works").insert({ user_id: userId, hash, title }).select("id").single());
      }
      if (!error && data) return { id: data.id as string };
      if (!error) throw new Error("insert returned no row");
      // Trigger works_account_quota (migrasi 0003) menolak baris ke-3 dengan pesan ini.
      if (error.message.includes("ACCOUNT_QUOTA")) return { quotaFull: true as const };
      if (error.code === "23505") {
        const { data: existing } = await db
          .from("works")
          .select("id,status")
          .eq("user_id", userId)
          .eq("hash", hash)
          .single();
        return { duplicateOf: (existing?.id as string) ?? "", status: (existing?.status as WorkStatus) ?? "pending" };
      }
      throw new Error(error?.message ?? "insert failed");
    },
    countWorks: async (userId) => {
      const { count, error } = await supabaseAdmin()
        .from("works")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId);
      if (error) throw new Error(error.message);
      return count ?? 0;
    },
    requeueWork: async (id) => {
      const { error } = await supabaseAdmin()
        .from("works")
        .update({ status: "pending", error: null, claimed_at: null })
        .eq("id", id)
        .eq("status", "failed");
      if (error) throw new Error(error.message);
    },
  });
}
