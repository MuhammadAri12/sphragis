import type { PublicClient, WalletClient } from "viem";
import { lookupHash, type ChainRecord } from "./chain";
import { KARYA_REGISTRY } from "./contract.generated";
import type { Hex32 } from "./hash";
import { ownerRefFor } from "./ownerRef";
import type { WorkStatus } from "./works";

export type WorkRow = { id: string; user_id: string; hash: Hex32; created_at: string };
export type WorkPatch = Partial<{
  status: WorkStatus;
  tx_hash: string | null;
  block_number: number | null;
  block_time: string | null;
  registrant: string | null;
  error: string | null;
}>;

export interface RelayerDb {
  /** Klaim atomik hingga `max` baris pending (dan pulihkan submitting > 15 menit). */
  claimBatch(max: number): Promise<WorkRow[]>;
  update(id: string, patch: WorkPatch): Promise<void>;
}

export type AnchorResult = { submitted: number; anchored: number; duplicate: number; txHash?: Hex32 };

type Deps = {
  db: RelayerDb;
  walletClient: WalletClient;
  publicClient: PublicClient;
  maxBatch?: number;
  address?: `0x${string}`;
  /** Blok awal pencarian event untuk baris yang dipulihkan. Default: 5000 blok terakhir (≥ deployBlock). */
  fromBlock?: bigint;
  salt?: string;
};

const MAX_BATCH = 200;

async function mapLimit<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx]);
      }
    })
  );
  return out;
}

const toIso = (unix: number) => new Date(unix * 1000).toISOString();

/** Ambil antrean, kirim satu registerBatch, lalu cocokkan hasil di chain ke DB. */
export async function anchorBatch(deps: Deps): Promise<AnchorResult> {
  const { db, walletClient, publicClient } = deps;
  const address = deps.address ?? KARYA_REGISTRY.address;
  // Urutkan sendiri: hasil UPDATE … RETURNING tidak berurutan, padahal posisi di batch menentukan siapa pemilik pertama.
  const rows = (await db.claimBatch(deps.maxBatch ?? MAX_BATCH)).sort(
    (a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id)
  );
  const result: AnchorResult = { submitted: 0, anchored: 0, duplicate: 0 };
  if (rows.length === 0) return result;

  const refOf = (r: WorkRow) => ownerRefFor(r.user_id, deps.salt);
  const lookup = (r: WorkRow) => lookupHash(r.hash, publicClient, address);

  // Catat hasil satu baris berdasarkan record di chain.
  const settle = async (row: WorkRow, rec: ChainRecord, tx: { hash: string | null; block: number | null }) => {
    const mine = rec.ownerRef === refOf(row);
    await db.update(row.id, {
      status: mine ? "anchored" : "duplicate",
      tx_hash: mine ? tx.hash : null,
      block_number: mine ? tx.block : null,
      block_time: toIso(rec.timestamp),
      registrant: rec.registrant,
      error: null,
    });
    if (mine) result.anchored++;
    else result.duplicate++;
  };

  // 1) Baris yang ternyata sudah ada di chain (dicatat pihak lain, atau dipulihkan setelah relayer mati).
  const before = await mapLimit(rows, 10, lookup);
  const toSend: WorkRow[] = [];
  for (let i = 0; i < rows.length; i++) {
    const rec = before[i];
    if (!rec) {
      toSend.push(rows[i]);
      continue;
    }
    const tx = rec.ownerRef === refOf(rows[i]) ? await findTx(publicClient, address, rows[i].hash, deps.fromBlock) : null;
    await settle(rows[i], rec, tx ?? { hash: null, block: null });
  }
  if (toSend.length === 0) return result;

  // 2) Kirim transaksi. Gagal sebelum tx terkirim → kembalikan ke antrean.
  let txHash: Hex32;
  try {
    txHash = await walletClient.writeContract({
      address,
      abi: KARYA_REGISTRY.abi,
      functionName: "registerBatch",
      args: [toSend.map((r) => r.hash), toSend.map(refOf)],
      account: walletClient.account!,
      chain: walletClient.chain,
    });
  } catch (e) {
    const code = classifyError(e);
    console.error("[anchor] pengiriman gagal:", e);
    await Promise.all(toSend.map((r) => db.update(r.id, { status: "pending", error: code })));
    throw e;
  }
  result.submitted = toSend.length;
  result.txHash = txHash;

  // 3) Tunggu receipt. Bila gagal di sini, baris tetap "submitting" dan dipulihkan setelah 15 menit.
  const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
  if (receipt.status !== "success") {
    await Promise.all(toSend.map((r) => db.update(r.id, { status: "pending", error: "REVERTED" })));
    throw new Error(`Transaksi ${txHash} gagal (reverted)`);
  }

  const after = await mapLimit(toSend, 10, lookup);
  for (let i = 0; i < toSend.length; i++) {
    const rec = after[i];
    if (!rec) {
      await db.update(toSend[i].id, { status: "failed", error: "Tidak ditemukan di chain setelah transaksi sukses" });
      continue;
    }
    await settle(toSend[i], rec, { hash: txHash, block: Number(receipt.blockNumber) });
  }
  return result;
}

/**
 * Kode error yang aman disimpan di DB (pengguna bisa membaca kolom error barisnya sendiri).
 * Pesan mentah viem bisa memuat URL RPC beserta API key, jadi hanya dicatat di log server.
 */
export function classifyError(e: unknown): "INSUFFICIENT_FUNDS" | "NONCE_CONFLICT" | "RPC_ERROR" | "UNKNOWN" {
  const text = String((e as Error)?.message ?? e);
  if (/insufficient funds/i.test(text)) return "INSUFFICIENT_FUNDS";
  if (/nonce/i.test(text)) return "NONCE_CONFLICT";
  if (/HTTP request failed|RPC Request failed|fetch failed|timed? ?out|status: \d{3}/i.test(text)) return "RPC_ERROR";
  return "UNKNOWN";
}

/** Cari transaksi Registered untuk sebuah hash (untuk baris yang dipulihkan). Best effort. */
async function findTx(client: PublicClient, address: `0x${string}`, hash: Hex32, fromBlock?: bigint) {
  try {
    let from = fromBlock;
    if (from === undefined) {
      const latest = await client.getBlockNumber();
      from = latest > 5000n ? latest - 5000n : 0n;
      if (address === KARYA_REGISTRY.address && from < KARYA_REGISTRY.deployBlock) from = KARYA_REGISTRY.deployBlock;
    }
    const logs = await client.getContractEvents({
      address,
      abi: KARYA_REGISTRY.abi,
      eventName: "Registered",
      args: { hash },
      fromBlock: from,
    });
    const log = logs[0];
    return log ? { hash: log.transactionHash as string, block: Number(log.blockNumber) } : null;
  } catch {
    return null;
  }
}

/** Logika GET /api/cron/anchor: cek bearer CRON_SECRET lalu jalankan relayer. */
export async function handleCronRequest(req: Request, secret: string, run: () => Promise<AnchorResult>): Promise<Response> {
  const auth = req.headers.get("authorization");
  if (!secret || auth !== `Bearer ${secret}`) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    return Response.json(await run());
  } catch (e) {
    console.error("[anchor] gagal:", e);
    // Respons ini hanya terlihat oleh pemegang CRON_SECRET (log Vercel Cron), jadi pesan lengkap aman di sini.
    return Response.json({ error: (e as Error).message.slice(0, 500), code: classifyError(e) }, { status: 500 });
  }
}
