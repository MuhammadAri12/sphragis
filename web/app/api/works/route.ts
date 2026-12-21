import { lookupHash } from "@/lib/chain";
import { accountQuota } from "@/lib/quota";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { currentUser } from "@/lib/supabase/server";
import { handlePostWork, type WorkStatus } from "@/lib/works";

export async function POST(req: Request) {
  return handlePostWork(req, {
    getUserId: async () => (await currentUser())?.id ?? null,
    lookupHash: (hash) => lookupHash(hash),
    getQuota: accountQuota,
    insertWork: async ({ userId, hash, title, description, category, tags, collaborators, parentId, phash }) => {
      const db = supabaseAdmin();
      // Dicoba dari yang paling lengkap: kolom yang belum ada (migrasi 0005/0006 belum dijalankan) dilewati.
      const attempts: Record<string, unknown>[] = [
        { user_id: userId, hash, title, description, category, tags, collaborators, parent_id: parentId, phash },
        { user_id: userId, hash, title, description, category, tags, collaborators, parent_id: parentId },
        { user_id: userId, hash, title, description, category, tags },
        { user_id: userId, hash, title },
      ];
      let data: { id: string } | null = null;
      let error: { message: string; code?: string } | null = null;
      for (const row of attempts) {
        ({ data, error } = await db.from("works").insert(row).select("id").single());
        const missingColumn = error && error.code !== "23505" && /description|category|tags|collaborators|parent_id|phash/.test(error.message);
        if (!missingColumn) break;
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
