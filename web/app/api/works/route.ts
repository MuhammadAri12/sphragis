import { lookupHash } from "@/lib/chain";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { currentUser } from "@/lib/supabase/server";
import { handlePostWork } from "@/lib/works";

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
          .select("id")
          .eq("user_id", userId)
          .eq("hash", hash)
          .single();
        return { duplicateOf: (existing?.id as string) ?? "" };
      }
      throw new Error(error.message);
    },
  });
}
