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

/** PATCH /api/works/<id> { isPublic }: tampilkan atau sembunyikan karya di profil publik. */
export async function PATCH(req: Request, ctx: RouteContext<"/api/works/[id]">) {
  const { id } = await ctx.params;
  const user = await currentUser();
  if (!user) return Response.json({ error: "Please sign in first" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  if (typeof body.isPublic !== "boolean") return Response.json({ error: "Invalid request" }, { status: 400 });
  const { data, error } = await supabaseAdmin()
    .from("works")
    .update({ is_public: body.isPublic })
    .eq("id", id)
    .eq("user_id", user.id)
    .eq("status", "anchored")
    .select("id");
  if (error) return Response.json({ error: "Could not update this work. Has migration 0007 been run?" }, { status: 500 });
  if (!data?.length) return Response.json({ error: "Only recorded works can be shown on your profile" }, { status: 404 });
  return Response.json({ isPublic: body.isPublic });
}
