import { describe, expect, it, vi } from "vitest";
import { PDFDocument } from "pdf-lib";
import { handlePostWork, parseWorkMeta, CATEGORIES, type PostWorkDeps } from "@/lib/works";
import { worksCsv } from "@/lib/csv";
import { badgeSvg } from "@/lib/badge";
import { buildCertificate, type CertificateInput } from "@/lib/certificate";

const HASH = "0xba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";

describe("parseWorkMeta", () => {
  it("rapikan deskripsi, kategori dan tag", () => {
    expect(parseWorkMeta({ description: "  Logo untuk kafe  ", category: "design", tags: " Logo, kopi ,, LOGO ,branding " })).toEqual({
      description: "Logo untuk kafe",
      category: "design",
      tags: ["logo", "kopi", "branding"],
      collaborators: [],
      parentId: null,
      phash: null,
    });
  });
  it("nilai kosong atau salah jadi null / []", () => {
    expect(parseWorkMeta({ description: "   ", category: "pizza", tags: 5 })).toEqual({ description: null, category: null, tags: [], collaborators: [], parentId: null, phash: null });
    expect(parseWorkMeta({})).toEqual({ description: null, category: null, tags: [], collaborators: [], parentId: null, phash: null });
  });
  it("batasi panjang: deskripsi 1000, tag 10 × 30", () => {
    const m = parseWorkMeta({ description: "a".repeat(2000), tags: Array.from({ length: 15 }, (_, i) => "t" + i + "x".repeat(40)) });
    expect(m.description).toHaveLength(1000);
    expect(m.tags).toHaveLength(10);
    expect(m.tags.every((t) => t.length <= 30)).toBe(true);
  });
  it("kategori yang dikenal", () => expect(CATEGORIES).toEqual(["design", "writing", "code", "photo", "music", "video", "other"]));
});

describe("POST /api/works dengan metadata", () => {
  it("meneruskan metadata ke insertWork", async () => {
    const insertWork = vi.fn(async () => ({ id: "w1" }));
    const d: PostWorkDeps = { getUserId: async () => "u", lookupHash: async () => null, insertWork, countWorks: async () => 0, requeueWork: vi.fn(), salt: "s" };
    const r = new Request("http://x", { method: "POST", body: JSON.stringify({ hash: HASH, title: "T", description: "D", category: "code", tags: ["a"] }) });
    expect((await handlePostWork(r, d)).status).toBe(201);
    expect(insertWork).toHaveBeenCalledWith({ userId: "u", hash: HASH, title: "T", description: "D", category: "code", tags: ["a"], collaborators: [], parentId: null, phash: null });
  });
});

describe("worksCsv", () => {
  it("header, escaping koma/kutip/baris baru, dan tag", () => {
    const csv = worksCsv([
      { title: 'Logo "Kopi", final', hash: HASH, status: "anchored", category: "design", tags: ["logo", "kopi"], description: "baris1\nbaris2", block_time: "2025-12-21T06:53:20Z", tx_hash: null, created_at: "2025-12-20T00:00:00Z" },
    ]);
    const [head, row] = csv.split("\r\n");
    expect(head).toBe("title,category,tags,description,status,recorded_at_utc,sha256,transaction,created_at_utc");
    expect(row.startsWith('"Logo ""Kopi"", final",design,logo; kopi,"baris1\nbaris2",anchored,2025-12-21T06:53:20.000Z,')).toBe(true);
    expect(csv.startsWith("\uFEFF")).toBe(false);
  });
  it("menetralkan sel yang diawali = + - @ (CSV injection)", () => {
    const csv = worksCsv([{ title: "=HYPERLINK(1)", hash: HASH, status: "pending", category: null, tags: [], description: null, block_time: null, tx_hash: null, created_at: "2025-12-20T00:00:00Z" }]);
    expect(csv.split("\r\n")[1].startsWith("'=HYPERLINK(1)")).toBe(true);
  });
});

describe("badgeSvg", () => {
  it("tercatat: SVG valid berisi tanggal", () => {
    const s = badgeSvg({ recorded: true, timestamp: 1766300000 });
    expect(s.startsWith("<svg")).toBe(true);
    expect(s).toContain("Recorded on Sphragis");
    expect(s).toContain("21 Dec 2025");
  });
  it("belum tercatat", () => expect(badgeSvg({ recorded: false })).toContain("Not recorded"));
});

describe("sertifikat Bahasa Indonesia", () => {
  const base: CertificateInput = {
    ownerName: "Ari", title: "Logo", hash: HASH, blockTime: 1766300000, blockNumber: 1n, txHash: null,
    chainName: "Sepolia", contractAddress: "0x5FbDB2315678afecb367f032d93F642f64180aa3", verifyUrl: "https://x/verify",
  };
  it("lang id memakai judul Indonesia", async () => {
    const doc = await PDFDocument.load(await buildCertificate({ ...base, lang: "id" }));
    expect(doc.getTitle()).toBe("Sertifikat Sphragis — Logo");
  });
  it("default tetap Inggris", async () => {
    const doc = await PDFDocument.load(await buildCertificate(base));
    expect(doc.getTitle()).toBe("Sphragis certificate — Logo");
  });
});
