import { ACCOUNT_QUOTA } from "@/lib/works";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** Kuota akun: 2 gratis + yang dibeli. Kalau migrasi 0009 belum dijalankan, tetap 2. */
export async function accountQuota(userId: string): Promise<number> {
  const { data, error } = await supabaseAdmin().from("account_credits").select("extra_works").eq("user_id", userId).maybeSingle();
  if (error || !data) return ACCOUNT_QUOTA;
  return ACCOUNT_QUOTA + (data.extra_works as number);
}
