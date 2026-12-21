import { supabaseAdmin } from "@/lib/supabase/admin";
import { currentUser } from "@/lib/supabase/server";
import { handleDeleteWork, type WorkStatus } from "@/lib/works";

export async function DELETE(_req: Request, ctx: RouteContext<"/api/works/[id]">) {
  const { id } = await ctx.params;
  return handleDeleteWork(id, {
    getUserId: async () => (await currentUser())?.id ?? null,
    getOwnWork: async (workId, userId) => {
      const { data } = await supabaseAdmin()
        .from("works")
        .select("status")
        .eq("id", workId)
        .eq("user_id", userId)
        .is("hidden_at", null)
        .maybeSingle();
      return data ? { status: data.status as WorkStatus } : null;
    },
    removeWork: async (workId, userId) => {
      // Syarat status mencegah bentrok bila relayer baru saja mengambil baris ini.
      const { error } = await supabaseAdmin()
        .from("works")
        .delete()
        .eq("id", workId)
        .eq("user_id", userId)
        .in("status", ["pending", "failed"]);
      if (error) throw new Error(error.message);
    },
    hideWork: async (workId, userId) => {
      const { error } = await supabaseAdmin()
        .from("works")
        .update({ hidden_at: new Date().toISOString() })
        .eq("id", workId)
        .eq("user_id", userId);
      if (error) throw new Error(error.message);
    },
  });
}
