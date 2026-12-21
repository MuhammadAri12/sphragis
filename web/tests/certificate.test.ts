import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { buildCertificate, certificateOwnerName, type CertificateInput } from "@/lib/certificate";

const base: CertificateInput = {
  ownerName: "Ari",
  title: "Logo Kopi Senja",
  hash: "0xba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  blockTime: 1766300000,
  blockNumber: 123456n,
  txHash: "0x" + "cd".repeat(32) as `0x${string}`,
  chainName: "Base Sepolia",
  contractAddress: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  verifyUrl: "https://notaris.example/verifikasi?hash=0xba78",
};

describe("buildCertificate", () => {
  it("menghasilkan PDF satu halaman A4 dengan field utama di metadata", async () => {
    const bytes = await buildCertificate(base);
    expect(new TextDecoder().decode(bytes.slice(0, 4))).toBe("%PDF");
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(1);
    const { width, height } = doc.getPage(0).getSize();
    expect([Math.round(width), Math.round(height)]).toEqual([595, 842]);
    expect(doc.getTitle()).toBe("Sertifikat Notaris Karya — Logo Kopi Senja");
    const subject = doc.getSubject()!;
    expect(subject).toContain(base.hash);
    expect(subject).toContain(base.txHash);
    expect(subject).toContain("21 Des 2025 13.53.20 WIB");
  });

  it('judul null ditampilkan "Tanpa judul"', async () => {
    const doc = await PDFDocument.load(await buildCertificate({ ...base, title: null }));
    expect(doc.getTitle()).toBe("Sertifikat Notaris Karya — Tanpa judul");
  });

  it("karakter di luar font standar (emoji, aksara non-Latin) tidak membuat PDF gagal", async () => {
    const bytes = await buildCertificate({ ...base, title: "Poster 🎨 漢字", ownerName: "Zoë 🙂" });
    expect(new TextDecoder().decode(bytes.slice(0, 4))).toBe("%PDF");
  });

  it("txHash null (baris dipulihkan) tetap menghasilkan PDF", async () => {
    const doc = await PDFDocument.load(await buildCertificate({ ...base, txHash: null, blockNumber: null }));
    expect(doc.getSubject()).not.toContain("undefined");
  });
});

describe("certificateOwnerName", () => {
  it("memakai nama tampilan bila diisi", () => {
    expect(certificateOwnerName("  Ari Qadri  ", "ari@contoh.id")).toBe("Ari Qadri");
  });

  it("tanpa nama tampilan, email disamarkan (sertifikat dibagikan ke pihak lain)", () => {
    expect(certificateOwnerName("", "arialqadri@contoh.id")).toBe("ar********@contoh.id");
    expect(certificateOwnerName(null, "a@b.id")).toBe("a*@b.id");
  });

  it("tanpa nama dan email → label umum", () => {
    expect(certificateOwnerName(null, null)).toBe("Pengguna Notaris Karya");
  });
});
