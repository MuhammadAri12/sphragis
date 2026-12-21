import { createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { chain, publicClient } from "@/lib/chain";
import { anchorBatch, handleCronRequest, type RelayerDb, type WorkRow } from "@/lib/relayer";
import { sendRecordedEmail } from "@/lib/notify";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const maxDuration = 60;

function supabaseRelayerDb(): RelayerDb {
  const db = supabaseAdmin();
  return {
    async claimBatch(max) {
      const { data, error } = await db.rpc("claim_batch", { max });
      if (error) throw new Error(`claim_batch: ${error.message}`);
      return (data ?? []).map((r: WorkRow) => ({ id: r.id, user_id: r.user_id, hash: r.hash, created_at: r.created_at }));
    },
    async update(id, patch) {
      const { error } = await db.from("works").update(patch).eq("id", id);
      if (error) throw new Error(`update works: ${error.message}`);
      if (patch.status === "anchored") await notify(id);
    },
  };
}

/** Kirim email ke pemilik karya. Gagal mengirim tidak boleh menghentikan relayer. */
async function notify(id: string) {
  if (!process.env.RESEND_API_KEY) return;
  try {
    const db = supabaseAdmin();
    const { data: w } = await db.from("works").select("user_id,title,hash,block_time").eq("id", id).single();
    if (!w?.block_time) return;
    const { data } = await db.auth.admin.getUserById(w.user_id);
    if (!data.user?.email) return;
    await sendRecordedEmail({ to: data.user.email, title: w.title, hash: w.hash, blockTime: w.block_time });
  } catch (e) {
    console.error("notify failed", id, e instanceof Error ? e.message : e);
  }
}

/** Dipanggil Vercel Cron setiap 5 menit (lihat vercel.json). */
export async function GET(req: Request) {
  return handleCronRequest(req, process.env.CRON_SECRET ?? "", async () => {
    const key = process.env.RELAYER_PRIVATE_KEY as `0x${string}` | undefined;
    if (!key) throw new Error("RELAYER_PRIVATE_KEY belum diisi");
    const walletClient = createWalletClient({
      account: privateKeyToAccount(key),
      chain,
      transport: http(process.env.RELAYER_RPC_URL || process.env.NEXT_PUBLIC_RPC_URL || undefined),
    });
    return anchorBatch({ db: supabaseRelayerDb(), walletClient, publicClient });
  });
}
