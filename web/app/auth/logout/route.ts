import { handleLogout } from "@/lib/logout";
import { supabaseServer } from "@/lib/supabase/server";

export async function POST(req: Request) {
  return handleLogout(req, async () => (await supabaseServer()).auth.signOut());
}
