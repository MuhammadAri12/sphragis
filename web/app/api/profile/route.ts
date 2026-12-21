import { parseProfile } from "@/lib/profile";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { currentUser } from "@/lib/supabase/server";

const json = (body: unknown, status = 200) => Response.json(body, { status });

/** PUT /api/profile: buat atau ubah profil publik. */
export async function PUT(req: Request) {
  const user = await currentUser();
  if (!user) return json({ error: "Please sign in first" }, 401);
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid request" }, 400);
  }
  const parsed = parseProfile(body);
  if (!parsed.ok) return json({ error: parsed.error }, 400);
  const { error } = await supabaseAdmin()
    .from("profiles")
    .upsert({ user_id: user.id, ...parsed.profile }, { onConflict: "user_id" });
  if (error?.code === "23505") return json({ error: "This profile address is taken. Try another one." }, 409);
  if (error) return json({ error: "Could not save your profile. Has migration 0007 been run?" }, 500);
  return json({ profile: parsed.profile });
}

/** DELETE /api/profile: hapus profil dan sembunyikan semua karya dari halaman publik. */
export async function DELETE() {
  const user = await currentUser();
  if (!user) return json({ error: "Please sign in first" }, 401);
  const db = supabaseAdmin();
  await db.from("works").update({ is_public: false }).eq("user_id", user.id);
  const { error } = await db.from("profiles").delete().eq("user_id", user.id);
  if (error) return json({ error: "Could not remove your profile" }, 500);
  return json({ deleted: true });
}
