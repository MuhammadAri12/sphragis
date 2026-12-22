import { formatEther } from "viem";
import { esc, sendMail } from "./notify";

/** Relayer jalan sekali sehari (Vercel Hobby bisa telat sampai 1 jam); lebih dari ini berarti ada giliran yang terlewat. */
export const STALE_HOURS = 30;

export type ProblemCode = "DATABASE" | "AUTH" | "NETWORK" | "LOW_BALANCE" | "STUCK_QUEUE" | "FAILED_WORKS";
export type Problem = { code: ProblemCode; message: string };

export type HealthDeps = {
  /** Karya tertua yang masih menunggu (ISO) dan jumlah karya gagal. */
  queue: () => Promise<{ oldestWaiting: string | null; failed: number }>;
  auth: () => Promise<boolean>;
  /** Saldo dompet relayer dalam wei. */
  balance: () => Promise<bigint>;
  minBalance: bigint;
  now?: Date;
  timeoutMs?: number;
};

/** null bila gagal atau terlalu lama. Pesan asli hanya ke log server: bisa memuat URL RPC beserta kuncinya. */
async function attempt<T>(name: string, run: () => Promise<T>, ms: number): Promise<{ value: T } | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const late = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("timeout")), ms);
    });
    return { value: await Promise.race([run(), late]) };
  } catch (e) {
    console.error(`[health] ${name}:`, e);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function checkHealth(deps: HealthDeps): Promise<Problem[]> {
  const ms = deps.timeoutMs ?? 15_000;
  const [queue, auth, balance] = await Promise.all([
    attempt("database", deps.queue, ms),
    attempt("auth", deps.auth, ms),
    attempt("network", deps.balance, ms),
  ]);
  const out: Problem[] = [];

  if (!queue) out.push({ code: "DATABASE", message: "Database Supabase tidak bisa dibaca. Buka dashboard Supabase; proyek gratis bisa terhenti (paused) dan perlu dihidupkan lagi." });
  if (!auth?.value) out.push({ code: "AUTH", message: "Layanan login Supabase tidak merespons dengan benar. Pengguna mungkin tidak bisa masuk." });
  if (!balance) out.push({ code: "NETWORK", message: "Jaringan blockchain tidak bisa dihubungi, jadi saldo dompet pengirim tidak diketahui. Kalau berulang, periksa alamat RPC." });
  else if (balance.value < deps.minBalance)
    out.push({ code: "LOW_BALANCE", message: `Saldo dompet pengirim tinggal ${formatEther(balance.value)} ETH (batas ${formatEther(deps.minBalance)} ETH). Isi ulang supaya karya tetap bisa dicatat.` });

  if (queue) {
    const { oldestWaiting, failed } = queue.value;
    const hours = oldestWaiting ? ((deps.now ?? new Date()).getTime() - new Date(oldestWaiting).getTime()) / 3600_000 : 0;
    if (hours > STALE_HOURS) out.push({ code: "STUCK_QUEUE", message: `Ada karya yang sudah menunggu ${Math.floor(hours)} jam dan belum tercatat. Pencatatan harian mungkin gagal.` });
    if (failed > 0) out.push({ code: "FAILED_WORKS", message: `${failed} karya berstatus gagal dan perlu diperiksa.` });
  }
  return out;
}

export function alertEmail(problems: Problem[]) {
  const intro = "Pemeriksaan harian Sphragis menemukan masalah:";
  return {
    subject: `Sphragis: ${problems.length} masalah perlu dicek`,
    text: [intro, "", ...problems.map((p) => `- ${p.message}`)].join("\n"),
    html: `<div style="font:15px/1.6 Arial,sans-serif;color:#16130f;max-width:520px"><p>${intro}</p><ul>${problems
      .map((p) => `<li style="margin-bottom:8px">${esc(p.message)}</li>`)
      .join("")}</ul></div>`,
  };
}

type Env = Partial<Record<"RESEND_API_KEY" | "EMAIL_FROM" | "ALERT_EMAIL", string>>;

/** true hanya kalau email peringatan benar-benar diterima Resend. */
export async function sendAlert(problems: Problem[], deps: { fetch?: typeof fetch; env?: Env } = {}): Promise<boolean> {
  const env = deps.env ?? (process.env as Env);
  if (problems.length === 0 || !env.ALERT_EMAIL) return false;
  return sendMail({ to: env.ALERT_EMAIL, ...alertEmail(problems) }, { fetch: deps.fetch, env });
}
