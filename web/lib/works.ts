import type { ChainRecord } from "./chain";
import { normalizeHash, type Hex32 } from "./hash";
import { ownerRefFor } from "./ownerRef";

export type WorkStatus = "pending" | "submitting" | "anchored" | "duplicate" | "failed";

export type PostWorkDeps = {
  getUserId: () => Promise<string | null>;
  lookupHash: (hash: Hex32) => Promise<ChainRecord | null>;
  /** Simpan ke antrean; kembalikan duplicateOf bila pengguna sudah punya baris dengan hash yang sama. */
  insertWork: (w: {
    userId: string;
    hash: Hex32;
    title: string | null;
  }) => Promise<{ id: string } | { duplicateOf: string; status: WorkStatus }>;
  /** Jumlah karya pengguna dalam 24 jam terakhir (untuk kuota). */
  countRecent: (userId: string) => Promise<number>;
  /** Kembalikan baris yang gagal ke antrean. */
  requeueWork: (id: string) => Promise<void>;
  salt?: string;
};

/** Setiap karya yang diantrekan memakan gas yang dibayar situs, jadi dibatasi per pengguna. */
export const DAILY_QUOTA = 50;

const json = (body: unknown, status: number) => Response.json(body, { status });

/** Logika POST /api/works, terpisah dari Supabase agar bisa dites. */
export async function handlePostWork(req: Request, deps: PostWorkDeps): Promise<Response> {
  const userId = await deps.getUserId();
  if (!userId) return json({ error: "Silakan masuk terlebih dahulu" }, 401);

  let body: { hash?: unknown; title?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Format permintaan tidak valid" }, 400);
  }

  let hash: Hex32;
  try {
    hash = normalizeHash(String(body.hash ?? ""));
  } catch (e) {
    return json({ error: (e as Error).message }, 400);
  }
  const rawTitle = typeof body.title === "string" ? body.title.trim() : "";
  const title = rawTitle ? rawTitle.slice(0, 200) : null;

  if ((await deps.countRecent(userId)) >= DAILY_QUOTA) {
    return json({ error: `Batas ${DAILY_QUOTA} karya per 24 jam tercapai. Coba lagi besok.` }, 429);
  }

  let record: ChainRecord | null;
  try {
    record = await deps.lookupHash(hash);
  } catch {
    return json({ error: "Blockchain sedang tidak bisa dihubungi. Coba lagi sebentar lagi." }, 503);
  }
  if (record) {
    return json({ code: "ALREADY_ON_CHAIN", record, mine: record.ownerRef === ownerRefFor(userId, deps.salt) }, 409);
  }

  const result = await deps.insertWork({ userId, hash, title });
  if ("duplicateOf" in result) {
    if (result.status === "failed") {
      await deps.requeueWork(result.duplicateOf);
      return json({ id: result.duplicateOf, status: "pending" }, 201);
    }
    return json({ code: "ALREADY_QUEUED", id: result.duplicateOf }, 409);
  }
  return json({ id: result.id, status: "pending" }, 201);
}
