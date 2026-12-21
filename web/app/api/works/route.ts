import { lookupHash } from "@/lib/chain";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { currentUser } from "@/lib/supabase/server";
import { handlePostWork, type WorkStatus } from "@/lib/works";

export async function POST(req: Request) {
  return handlePostWork(req, {
    getUserId: async () => (await currentUser())?.id ?? null,
    lookupHash: (hash) => lookupHash(hash),
    insertWork: async ({ userId, hash, title }) => {
      const db = supabaseAdmin();
      const { data, error } = await db
        .from("works")
        .insert({ user_id: userId, hash, title })
        .select("id")
        .single();
      if (!error) return { id: data.id as string };
      if (error.code === "23505") {
        const { data: existing } = await db
          .from("works")
          .select("id,status")
          .eq("user_id", userId)
          .eq("hash", hash)
          .single();
        return { duplicateOf: (existing?.id as string) ?? "", status: (existing?.status as WorkStatus) ?? "pending" };
      }
      throw new Error(error.message);
    },
    countRecent: async (userId) => {
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { count, error } = await supabaseAdmin()
        .from("works")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .gte("created_at", since);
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
