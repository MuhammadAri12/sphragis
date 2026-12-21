import { describe, expect, it, vi } from "vitest";
import { handlePostWork, type PostWorkDeps } from "@/lib/works";
import { ownerRefFor } from "@/lib/ownerRef";

const HASH = "0xba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
const SALT = "garam-tes";

function deps(over: Partial<PostWorkDeps> = {}): PostWorkDeps {
  return {
    getUserId: async () => "user-1",
    lookupHash: async () => null,
    insertWork: vi.fn(async () => ({ id: "w1" })),
    countWorks: async () => 0,
    requeueWork: vi.fn(async () => {}),
    salt: SALT,
    ...over,
  };
}

const req = (body: unknown) =>
  new Request("http://x/api/works", { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } });

describe("POST /api/works", () => {
  it("tanpa sesi → 401", async () => {
    const res = await handlePostWork(req({ hash: HASH }), deps({ getUserId: async () => null }));
    expect(res.status).toBe(401);
  });

  it("hash tidak valid → 400 dengan pesan", async () => {
    const res = await handlePostWork(req({ hash: "xyz" }), deps());
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("A hash must be 64 hexadecimal characters");
  });

  it("body bukan JSON → 400", async () => {
    const r = new Request("http://x/api/works", { method: "POST", body: "bukan json" });
    expect((await handlePostWork(r, deps())).status).toBe(400);
  });

  it("hash baru → 201 dan disimpan dalam bentuk ternormalisasi", async () => {
    const d = deps();
    const res = await handlePostWork(req({ hash: HASH.toUpperCase().replace("0X", ""), title: "  Logo Kopi  " }), d);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ id: "w1", status: "pending" });
    expect(d.insertWork).toHaveBeenCalledWith({ userId: "user-1", hash: HASH, title: "Logo Kopi", description: null, category: null, tags: [], collaborators: [], parentId: null, phash: null });
  });

  it("judul kosong disimpan sebagai null dan dipotong 200 karakter", async () => {
    const d = deps();
    await handlePostWork(req({ hash: HASH, title: "   " }), d);
    expect(d.insertWork).toHaveBeenLastCalledWith({ userId: "user-1", hash: HASH, title: null, description: null, category: null, tags: [], collaborators: [], parentId: null, phash: null });
    await handlePostWork(req({ hash: HASH, title: "a".repeat(300) }), d);
    expect(d.insertWork).toHaveBeenLastCalledWith({ userId: "user-1", hash: HASH, title: "a".repeat(200), description: null, category: null, tags: [], collaborators: [], parentId: null, phash: null });
  });

  it("sudah di chain milik pihak lain → 409 ALREADY_ON_CHAIN mine:false, tidak disimpan", async () => {
    const record = { hash: HASH, timestamp: 1766300000, registrant: "0x0000000000000000000000000000000000000001", ownerRef: "0x" + "ab".repeat(32) };
    const d = deps({ lookupHash: async () => record as never });
    const res = await handlePostWork(req({ hash: HASH }), d);
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ code: "ALREADY_ON_CHAIN", record, mine: false });
    expect(d.insertWork).not.toHaveBeenCalled();
  });

  it("sudah di chain milik pengguna sendiri → 409 mine:true", async () => {
    const record = { hash: HASH, timestamp: 1, registrant: "0x0000000000000000000000000000000000000001", ownerRef: ownerRefFor("user-1", SALT) };
    const res = await handlePostWork(req({ hash: HASH }), deps({ lookupHash: async () => record as never }));
    expect((await res.json()).mine).toBe(true);
  });

  it("pengguna sudah mengantrekan hash yang sama → 409 ALREADY_QUEUED", async () => {
    const d = deps({ insertWork: vi.fn(async () => ({ duplicateOf: "w0", status: "anchored" as const })) });
    const res = await handlePostWork(req({ hash: HASH }), d);
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ code: "ALREADY_QUEUED", id: "w0" });
  });

  it("chain tidak bisa dihubungi → 503, tidak disimpan", async () => {
    const d = deps({ lookupHash: async () => { throw new Error("rpc mati"); } });
    const res = await handlePostWork(req({ hash: HASH }), d);
    expect(res.status).toBe(503);
    expect(d.insertWork).not.toHaveBeenCalled();
  });

  it("baris lama berstatus failed → dimasukkan ulang ke antrean, 201", async () => {
    const d = deps({ insertWork: vi.fn(async () => ({ duplicateOf: "w0", status: "failed" as const })) });
    const res = await handlePostWork(req({ hash: HASH }), d);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ id: "w0", status: "pending" });
    expect(d.requeueWork).toHaveBeenCalledWith("w0");
  });

  it("karya kedua masih diterima (akun baru punya 1 karya)", async () => {
    const d = deps({ countWorks: async () => 1 });
    const res = await handlePostWork(req({ hash: HASH }), d);
    expect(res.status).toBe(201);
    expect(d.insertWork).toHaveBeenCalled();
  });

  it("database menolak karena kuota penuh (dua unggahan bersamaan) → 429", async () => {
    const d = deps({ countWorks: async () => 1, insertWork: vi.fn(async () => ({ quotaFull: true as const })) });
    const res = await handlePostWork(req({ hash: HASH }), d);
    expect(res.status).toBe(429);
    expect((await res.json()).error).toBe("Your account can record up to 2 works, and you have used them all.");
  });

  it("akun yang sudah punya 2 karya ditolak → 429, tidak disimpan", async () => {
    const d = deps({ countWorks: async () => 2 });
    const res = await handlePostWork(req({ hash: HASH }), d);
    expect(res.status).toBe(429);
    expect((await res.json()).error).toBe("Your account can record up to 2 works, and you have used them all.");
    expect(d.insertWork).not.toHaveBeenCalled();
  });

  it("hash nol ditolak → 400", async () => {
    const res = await handlePostWork(req({ hash: "0x" + "0".repeat(64) }), deps());
    expect(res.status).toBe(400);
  });
});
