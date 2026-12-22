import { parseEther } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { publicClient } from "@/lib/chain";
import { checkHealth, sendAlert } from "@/lib/health";
import { handleCronRequest } from "@/lib/relayer";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";

export const maxDuration = 60;

/** Dipanggil Vercel Cron sekali sehari, setelah pencatatan (lihat vercel.json). Email hanya dikirim kalau ada masalah. */
export async function GET(req: Request) {
  return handleCronRequest(
    req,
    process.env.CRON_SECRET ?? "",
    async () => {
      const problems = await checkHealth({
        async queue() {
          const db = supabaseAdmin();
          const [waiting, failed] = await Promise.all([
            db.from("works").select("created_at").in("status", ["pending", "submitting"]).order("created_at").limit(1),
            db.from("works").select("id", { count: "exact" }).eq("status", "failed").is("hidden_at", null).limit(1),
          ]);
          const error = waiting.error ?? failed.error;
          if (error) throw new Error(error.message);
          return { oldestWaiting: waiting.data?.[0]?.created_at ?? null, failed: failed.count ?? 0 };
        },
        async auth() {
          const res = await fetch(`${SUPABASE_URL}/auth/v1/health`, { headers: { apikey: SUPABASE_KEY }, cache: "no-store" });
          return res.ok;
        },
        async balance() {
          const { address } = privateKeyToAccount(process.env.RELAYER_PRIVATE_KEY as `0x${string}`);
          return publicClient.getBalance({ address });
        },
        minBalance: parseEther(process.env.RELAYER_MIN_BALANCE_ETH || "0.005"),
      });
      const alerted = await sendAlert(problems);
      if (problems.length > 0) console.error("[health]", problems.map((p) => p.code).join(","), alerted ? "email terkirim" : "email TIDAK terkirim");
      return { ok: problems.length === 0, problems, alerted };
    },
    "health"
  );
}
