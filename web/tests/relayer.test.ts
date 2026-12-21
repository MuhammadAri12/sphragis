import { beforeEach, describe, expect, it } from "vitest";
import type { WalletClient } from "viem";
import { anchorBatch, handleCronRequest, type RelayerDb, type WorkPatch, type WorkRow } from "@/lib/relayer";
import { lookupHash } from "@/lib/chain";
import { ownerRefFor } from "@/lib/ownerRef";
import { KARYA_REGISTRY } from "@/lib/contract.generated";
import { OTHER, RELAYER, deployRegistry, publicTestClient, testHash, walletFor } from "./helpers/chain";

const SALT = "garam-relayer";
const STALE_MS = 15 * 60 * 1000;

type Stored = WorkRow & { status: string; claimed_at: number | null; created: number } & WorkPatch;

/** DB tiruan yang meniru fungsi SQL claim_batch (klaim atomik + pemulihan submitting > 15 menit). */
function fakeDb(hashes: (string | { hash: string; user: string })[], userId = "user-1") {
  const store = new Map<string, Stored>();
  hashes.forEach((h, i) => {
    const { hash, user } = typeof h === "string" ? { hash: h, user: userId } : h;
    const created_at = new Date(Date.UTC(2026, 0, 1, 0, 0, i)).toISOString();
    store.set(`w${i}`, { id: `w${i}`, user_id: user, hash: hash as `0x${string}`, created_at, status: "pending", claimed_at: null, created: i });
  });
  const db: RelayerDb & { store: typeof store } = {
    store,
    async claimBatch(max) {
      const now = Date.now();
      for (const r of store.values()) if (r.status === "submitting" && r.claimed_at! < now - STALE_MS) r.status = "pending";
      const picked = [...store.values()].filter((r) => r.status === "pending").sort((a, b) => a.created - b.created).slice(0, max);
      picked.forEach((r) => Object.assign(r, { status: "submitting", claimed_at: now }));
      // Seperti UPDATE … RETURNING di Postgres: urutan hasil tidak dijamin. Sengaja dibalik.
      return picked.reverse().map(({ id, user_id, hash, created_at }) => ({ id, user_id, hash, created_at }));
    },
    async update(id, patch) {
      Object.assign(store.get(id)!, patch);
    },
  };
  return db;
}

describe("anchorBatch", () => {
  let address: `0x${string}`;
  beforeEach(async () => {
    address = await deployRegistry();
  });
  const run = (db: RelayerDb, over: Partial<Parameters<typeof anchorBatch>[0]> = {}) =>
    anchorBatch({ db, walletClient: walletFor(RELAYER), publicClient: publicTestClient, address, fromBlock: 0n, salt: SALT, ...over });

  it("3 hash pending → 1 transaksi, ketiganya anchored dengan block_time dari blok", async () => {
    const hashes = ["a", "b", "c"].map((s) => testHash(`t1-${s}`));
    const db = fakeDb(hashes);
    const out = await run(db);
    expect(out).toMatchObject({ submitted: 3, anchored: 3, duplicate: 0 });
    const receipt = await publicTestClient.getTransactionReceipt({ hash: out.txHash! });
    const block = await publicTestClient.getBlock({ blockNumber: receipt.blockNumber });
    for (const r of db.store.values()) {
      expect(r.status).toBe("anchored");
      expect(r.tx_hash).toBe(out.txHash);
      expect(r.block_number).toBe(Number(receipt.blockNumber));
      expect(r.block_time).toBe(new Date(Number(block.timestamp) * 1000).toISOString());
      expect(r.registrant).toBe(RELAYER.address);
      expect(r.error).toBeNull();
    }
    const rec = await lookupHash(hashes[0], publicTestClient, address);
    expect(rec!.ownerRef).toBe(ownerRefFor("user-1", SALT));
  });

  it("hash yang sudah dicatat wallet lain → duplicate, record lama tidak berubah", async () => {
    const taken = testHash("t2-taken");
    await publicTestClient.waitForTransactionReceipt({
      hash: await walletFor(OTHER).writeContract({ address, abi: KARYA_REGISTRY.abi, functionName: "register", args: [taken, testHash("lain")] }),
    });
    const fresh = testHash("t2-fresh");
    const db = fakeDb([taken, fresh]);
    const out = await run(db);
    expect(out).toMatchObject({ submitted: 1, anchored: 1, duplicate: 1 });
    expect(db.store.get("w0")).toMatchObject({ status: "duplicate", registrant: OTHER.address });
    expect(db.store.get("w1")!.status).toBe("anchored");
    expect((await lookupHash(taken, publicTestClient, address))!.registrant).toBe(OTHER.address);
  });

  it("dua akun mengantrekan hash yang sama di satu batch → yang lebih dulu antre menjadi pemilik", async () => {
    const h = testHash("t8-rebutan");
    const db = fakeDb([{ hash: h, user: "user-a" }, { hash: h, user: "user-b" }]);
    const out = await run(db);
    expect(out).toMatchObject({ anchored: 1, duplicate: 1 });
    expect(db.store.get("w0")!.status).toBe("anchored");
    expect(db.store.get("w1")).toMatchObject({ status: "duplicate", registrant: RELAYER.address });
    expect(db.store.get("w1")!.block_time).toBeTruthy();
    expect((await lookupHash(h, publicTestClient, address))!.ownerRef).toBe(ownerRefFor("user-a", SALT));
  });

  it("error RPC yang memuat URL berisi API key tidak disimpan mentah ke DB", async () => {
    const db = fakeDb([testHash("t9-a")]);
    const leaky = {
      ...walletFor(RELAYER),
      writeContract: async () => {
        throw new Error("HTTP request failed.\n\nStatus: 429\nURL: https://base.example.com/v2/RAHASIA123\nRequest body: {...}");
      },
    } as unknown as WalletClient;
    await expect(run(db, { walletClient: leaky })).rejects.toThrow();
    const r = db.store.get("w0")!;
    expect(r.status).toBe("pending");
    expect(r.error).toBe("RPC_ERROR");
    expect(r.error).not.toContain("RAHASIA123");
  });

  it("dua anchorBatch paralel tidak mengirim hash yang sama dua kali", async () => {
    const hashes = Array.from({ length: 6 }, (_, i) => testHash(`t3-${i}`));
    const db = fakeDb(hashes);
    // Dua run paralel memakai wallet yang sama: salah satunya bisa gagal karena nonce bentrok.
    // Yang gagal harus mengembalikan barisnya ke pending; tidak boleh ada hash yang dikirim dua kali.
    const settled = await Promise.allSettled([run(db, { maxBatch: 4 }), run(db, { maxBatch: 4 })]);
    const firstRound = settled.flatMap((s) => (s.status === "fulfilled" ? [s.value.submitted] : []));
    expect(firstRound.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(6);
    await run(db); // putaran cron berikutnya
    await run(db);
    const rows = [...db.store.values()];
    expect(rows.every((r) => r.status === "anchored")).toBe(true);
    // Setiap hash tercatat tepat sekali: event Registered per hash hanya satu.
    for (const r of rows) {
      const logs = await publicTestClient.getContractEvents({
        address, abi: KARYA_REGISTRY.abi, eventName: "Registered", args: { hash: r.hash }, fromBlock: 0n,
      });
      expect(logs).toHaveLength(1);
    }
    // Tidak ada event AlreadyRegistered: tidak ada hash yang ikut terkirim ulang.
    const dupes = await publicTestClient.getContractEvents({ address, abi: KARYA_REGISTRY.abi, eventName: "AlreadyRegistered", fromBlock: 0n });
    expect(dupes).toHaveLength(0);
  });

  it("baris submitting berumur > 15 menit dan sudah ada di chain → anchored tanpa transaksi baru", async () => {
    const h = testHash("t4-stuck");
    const db = fakeDb([h]);
    // Simulasikan: relayer sebelumnya mengirim tx lalu mati sebelum memperbarui DB.
    const tx = await walletFor(RELAYER).writeContract({
      address, abi: KARYA_REGISTRY.abi, functionName: "registerBatch", args: [[h], [ownerRefFor("user-1", SALT)]],
    });
    await publicTestClient.waitForTransactionReceipt({ hash: tx });
    Object.assign(db.store.get("w0")!, { status: "submitting", claimed_at: Date.now() - STALE_MS - 1000 });

    const out = await run(db);
    expect(out.submitted).toBe(0);
    expect(out.txHash).toBeUndefined();
    expect(db.store.get("w0")).toMatchObject({ status: "anchored", tx_hash: tx });
  });

  it("baris submitting yang masih baru (< 15 menit) tidak disentuh", async () => {
    const db = fakeDb([testHash("t5-fresh-claim")]);
    Object.assign(db.store.get("w0")!, { status: "submitting", claimed_at: Date.now() });
    const out = await run(db);
    expect(out.submitted).toBe(0);
    expect(db.store.get("w0")!.status).toBe("submitting");
  });

  it('wallet yang melempar "insufficient funds" → baris kembali pending dengan error terisi, fungsi melempar', async () => {
    const db = fakeDb([testHash("t6-a"), testHash("t6-b")]);
    const broke = {
      ...walletFor(RELAYER),
      writeContract: async () => {
        throw new Error("insufficient funds for gas * price + value");
      },
    } as unknown as WalletClient;
    await expect(run(db, { walletClient: broke })).rejects.toThrow("insufficient funds");
    for (const r of db.store.values()) {
      expect(r.status).toBe("pending");
      expect(r.error).toBe("INSUFFICIENT_FUNDS");
    }
  });

  it("250 pending → transaksi pertama berisi 200", async () => {
    const db = fakeDb(Array.from({ length: 250 }, (_, i) => testHash(`t7-${i}`)));
    const out = await run(db);
    expect(out.submitted).toBe(200);
    expect([...db.store.values()].filter((r) => r.status === "pending")).toHaveLength(50);
  });
});

describe("handleCronRequest", () => {
  const ok = async () => ({ submitted: 0, anchored: 0, duplicate: 0 });
  it("tanpa bearer atau bearer salah → 401, relayer tidak dijalankan", async () => {
    let ran = false;
    const runner = async () => ((ran = true), ok());
    expect((await handleCronRequest(new Request("http://x"), "rahasia", runner)).status).toBe(401);
    const wrong = new Request("http://x", { headers: { authorization: "Bearer salah" } });
    expect((await handleCronRequest(wrong, "rahasia", runner)).status).toBe(401);
    expect(ran).toBe(false);
  });

  it("CRON_SECRET kosong → 401 (tidak terbuka untuk umum)", async () => {
    const req = new Request("http://x", { headers: { authorization: "Bearer " } });
    expect((await handleCronRequest(req, "", ok)).status).toBe(401);
  });

  it("bearer benar → 200 dengan ringkasan; error relayer → 500 dengan pesan", async () => {
    const req = () => new Request("http://x", { headers: { authorization: "Bearer rahasia" } });
    const res = await handleCronRequest(req(), "rahasia", ok);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ submitted: 0, anchored: 0, duplicate: 0 });
    const bad = await handleCronRequest(req(), "rahasia", async () => {
      throw new Error("insufficient funds");
    });
    expect(bad.status).toBe(500);
    expect((await bad.json()).error).toContain("insufficient funds");
  });
});
