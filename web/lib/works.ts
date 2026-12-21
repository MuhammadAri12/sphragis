import type { ChainRecord } from "./chain";
import { normalizeHash, type Hex32 } from "./hash";
import { ownerRefFor } from "./ownerRef";

export type WorkStatus = "pending" | "submitting" | "anchored" | "duplicate" | "failed";

export type PostWorkDeps = {
  getUserId: () => Promise<string | null>;
  lookupHash: (hash: Hex32) => Promise<ChainRecord | null>;
  /**
   * Simpan ke antrean; kembalikan duplicateOf bila pengguna sudah punya baris dengan hash yang sama,
   * atau quotaFull bila database menolak karena kuota akun sudah habis.
   */
  insertWork: (w: {
    userId: string;
    hash: Hex32;
    title: string | null;
  } & WorkMeta) => Promise<{ id: string } | { duplicateOf: string; status: WorkStatus } | { quotaFull: true }>;
  /** Jumlah seluruh karya milik pengguna, semua status (untuk kuota). */
  countWorks: (userId: string) => Promise<number>;
  /** Kuota akun (gratis + yang dibeli). Default ACCOUNT_QUOTA. */
  getQuota?: (userId: string) => Promise<number>;
  /** Kembalikan baris yang gagal ke antrean. */
  requeueWork: (id: string) => Promise<void>;
  salt?: string;
};

export const CATEGORIES = ["design", "writing", "code", "photo", "music", "video", "other"] as const;
export type Category = (typeof CATEGORIES)[number];
export type WorkMeta = {
  description: string | null;
  category: Category | null;
  tags: string[];
  collaborators: string[];
  parentId: string | null;
  /** Sidik jari visual gambar (lib/similar.ts), atau null. */
  phash: string | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function list(v: unknown, max: number, len: number, lower: boolean): string[] {
  const raw = Array.isArray(v) ? v : typeof v === "string" ? v.split(",") : [];
  const out: string[] = [];
  for (const t of raw) {
    if (typeof t !== "string") continue;
    let x = t.trim().replace(/\s+/g, " ").slice(0, len);
    if (lower) x = x.toLowerCase();
    if (x && !out.includes(x)) out.push(x);
    if (out.length === max) break;
  }
  return out;
}

/** Rapikan metadata dari form: deskripsi ≤ 1000, kategori dari daftar, tag huruf kecil unik (≤ 10 × 30). */
export function parseWorkMeta(body: {
  description?: unknown;
  category?: unknown;
  tags?: unknown;
  collaborators?: unknown;
  parentId?: unknown;
  phash?: unknown;
}): WorkMeta {
  const d = typeof body.description === "string" ? body.description.trim().slice(0, 1000) : "";
  const category = CATEGORIES.includes(body.category as Category) ? (body.category as Category) : null;
  return {
    description: d || null,
    category,
    tags: list(body.tags, 10, 30, true),
    collaborators: list(body.collaborators, 10, 60, false),
    parentId: typeof body.parentId === "string" && UUID.test(body.parentId) ? body.parentId.toLowerCase() : null,
    phash: typeof body.phash === "string" && /^[0-9a-f]{16}$/.test(body.phash) ? body.phash : null,
  };
}

/** Setiap karya yang diantrekan memakan gas yang dibayar situs, jadi tiap akun hanya boleh mencatat sejumlah ini. */
export const ACCOUNT_QUOTA = 2;

const json = (body: unknown, status: number) => Response.json(body, { status });

const quotaFull = (quota = ACCOUNT_QUOTA) =>
  json({ error: `Your account can record up to ${quota} works, and you have used them all.`, code: "QUOTA_FULL", quota }, 429);

/** Logika POST /api/works, terpisah dari Supabase agar bisa dites. */
export async function handlePostWork(req: Request, deps: PostWorkDeps): Promise<Response> {
  const userId = await deps.getUserId();
  if (!userId) return json({ error: "Please sign in first" }, 401);

  let body: { hash?: unknown; title?: unknown; description?: unknown; category?: unknown; tags?: unknown; collaborators?: unknown; parentId?: unknown; phash?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid request format" }, 400);
  }

  let hash: Hex32;
  try {
    hash = normalizeHash(String(body.hash ?? ""));
  } catch (e) {
    return json({ error: (e as Error).message }, 400);
  }
  const rawTitle = typeof body.title === "string" ? body.title.trim() : "";
  const title = rawTitle ? rawTitle.slice(0, 200) : null;

  const quota = deps.getQuota ? await deps.getQuota(userId) : ACCOUNT_QUOTA;
  if ((await deps.countWorks(userId)) >= quota) return quotaFull(quota);

  let record: ChainRecord | null;
  try {
    record = await deps.lookupHash(hash);
  } catch {
    return json({ error: "The blockchain cannot be reached right now. Try again in a moment." }, 503);
  }
  if (record) {
    return json({ code: "ALREADY_ON_CHAIN", record, mine: record.ownerRef === ownerRefFor(userId, deps.salt) }, 409);
  }

  const result = await deps.insertWork({ userId, hash, title, ...parseWorkMeta(body) });
  if ("quotaFull" in result) return quotaFull();
  if ("duplicateOf" in result) {
    if (result.status === "failed") {
      await deps.requeueWork(result.duplicateOf);
      return json({ id: result.duplicateOf, status: "pending" }, 201);
    }
    return json({ code: "ALREADY_QUEUED", id: result.duplicateOf }, 409);
  }
  return json({ id: result.id, status: "pending" }, 201);
}

export type DeleteWorkDeps = {
  getUserId: () => Promise<string | null>;
  /** Baris milik pengguna ini, atau null bila tidak ada / milik orang lain. */
  getOwnWork: (id: string, userId: string) => Promise<{ status: WorkStatus } | null>;
  /** Hapus baris sungguhan (belum ada di blockchain, jadi jatah kembali). */
  removeWork: (id: string, userId: string) => Promise<void>;
  /** Sembunyikan dari daftar; baris tetap dihitung untuk jatah karena gas sudah dibayar. */
  hideWork: (id: string, userId: string) => Promise<void>;
};

/** Logika DELETE /api/works/[id]. */
export async function handleDeleteWork(id: string, deps: DeleteWorkDeps): Promise<Response> {
  const userId = await deps.getUserId();
  if (!userId) return json({ error: "Please sign in first" }, 401);

  const work = await deps.getOwnWork(id, userId);
  if (!work) return json({ error: "Work not found" }, 404);

  if (work.status === "submitting") {
    return json({ error: "This work is being recorded right now. Try again in a minute." }, 409);
  }
  if (work.status === "pending" || work.status === "failed") {
    await deps.removeWork(id, userId);
    return json({ deleted: true, quotaRestored: true }, 200);
  }
  await deps.hideWork(id, userId);
  return json({ deleted: true, quotaRestored: false }, 200);
}
