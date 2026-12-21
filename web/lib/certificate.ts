import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import QRCode from "qrcode";
import { formatWaktu } from "./format";
import type { Hex32 } from "./hash";

export type CertificateInput = {
  ownerName: string;
  title: string | null;
  hash: Hex32;
  blockTime: number;
  /** null untuk baris yang dipulihkan tanpa info transaksi. */
  blockNumber: bigint | null;
  txHash: Hex32 | null;
  chainName: string;
  contractAddress: string;
  verifyUrl: string;
  /** Bahasa teks sertifikat. Default Inggris. */
  lang?: "en" | "id";
  /** Nama orang lain yang ikut membuat karya. */
  collaborators?: string[];
  /** Sidik jari versi sebelumnya, kalau karya ini versi baru. */
  previousHash?: Hex32 | null;
};

const TEXT = {
  en: {
    heading: "Proof of Time Certificate",
    intro: "This document states that the file with the fingerprint below was recorded on a public blockchain at the time shown.",
    untitled: "Untitled",
    fields: ["Title", "Owner", "Recorded at", "SHA-256 fingerprint", "Network", "Contract address", "Transaction", "Block number", "Collaborators", "Previous version"],
    notes: [
      "Scan to verify directly against the blockchain.",
      "This certificate proves that the file with the hash above existed at that time.",
      "A hash does not by itself prove who created the work; keep the exact original file.",
    ],
    docTitle: "Sphragis certificate",
  },
  id: {
    heading: "Sertifikat Bukti Waktu",
    intro: "Dokumen ini menyatakan bahwa file dengan sidik jari di bawah telah dicatat di blockchain publik pada waktu yang tertera.",
    untitled: "Tanpa judul",
    fields: ["Judul", "Pemilik", "Dicatat pada", "Sidik jari SHA-256", "Jaringan", "Alamat kontrak", "Transaksi", "Nomor blok", "Kolaborator", "Versi sebelumnya"],
    notes: [
      "Pindai untuk memeriksa langsung ke blockchain.",
      "Sertifikat ini membuktikan bahwa file dengan hash di atas sudah ada pada waktu itu.",
      "Hash saja tidak membuktikan siapa pencipta karya; simpan file asli yang persis sama.",
    ],
    docTitle: "Sertifikat Sphragis",
  },
} as const;

const INK = rgb(0.086, 0.075, 0.059);
const MUTED = rgb(0.36, 0.33, 0.29);
const SEAL = rgb(0.7, 0.15, 0.12);
const LINE = rgb(0.85, 0.82, 0.76);
const SPHRAGIS_PATHS = [
  "M205.82 65.2A100 100 0 1 0 205.82 190.8L174.39 159.36A56 56 0 1 1 174.39 96.64Z",
  "M206 82L252 128L206 174L160 128Z",
];

/** Font standar PDF hanya mendukung WinAnsi; karakter lain diganti "?" agar PDF tetap terbentuk. */
const safe = (s: string) => s.replace(/[^\x20-\x7E\u00A0-\u00FF\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026]/gu, "?");

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) <= maxWidth) line = next;
    else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Nama pemilik yang dicetak di sertifikat. Sertifikat dibuat untuk dibagikan ke pihak lain,
 * jadi email tidak pernah dicetak utuh: pakai nama tampilan, atau email yang disamarkan.
 */
export function certificateOwnerName(displayName: string | null | undefined, email: string | null | undefined): string {
  const name = displayName?.trim();
  if (name) return name.slice(0, 120);
  if (email && email.includes("@")) {
    const [local, domain] = email.split("@");
    const visible = Math.min(2, Math.max(1, local.length - 1));
    return `${local.slice(0, visible)}${"*".repeat(Math.max(1, local.length - visible))}@${domain}`;
  }
  return "Sphragis user";
}

/** Sertifikat bukti waktu (PDF A4, satu halaman). */
export async function buildCertificate(input: CertificateInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page: PDFPage = doc.addPage([595.28, 841.89]);
  const serif = await doc.embedFont(StandardFonts.TimesRomanBold);
  const sans = await doc.embedFont(StandardFonts.Helvetica);
  const sansBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const mono = await doc.embedFont(StandardFonts.Courier);

  const T = TEXT[input.lang ?? "en"];
  const title = input.title?.trim() ? input.title.trim() : T.untitled;
  const w = formatWaktu(input.blockTime);
  const { width, height } = page.getSize();
  const left = 64;
  const right = width - 64;

  page.drawRectangle({ x: 28, y: 28, width: width - 56, height: height - 56, borderColor: LINE, borderWidth: 1 });
  // Simbol Sphragis (cincin stempel + permata), geometri dari brand/src/build_logo.py, viewBox 256.
  const markScale = 64 / 224;
  const markX = right - 64 - 28 * markScale;
  const markY = height - 68 + 28 * markScale;
  for (const d of SPHRAGIS_PATHS) page.drawSvgPath(d, { x: markX, y: markY, scale: markScale, color: SEAL });

  let y = height - 96;
  page.drawText("SPHRAGIS", { x: left, y, size: 10, font: sansBold, color: SEAL });
  y -= 36;
  page.drawText(T.heading, { x: left, y, size: 28, font: serif, color: INK });
  y -= 30;
  for (const l of wrap(
    T.intro,
    sans,
    11,
    right - left - 80
  )) {
    page.drawText(l, { x: left, y, size: 11, font: sans, color: MUTED });
    y -= 16;
  }

  y -= 18;
  const field = (label: string, value: string, font: PDFFont = sans, size = 12) => {
    page.drawText(label.toUpperCase(), { x: left, y, size: 8, font: sansBold, color: MUTED });
    y -= 15;
    for (const l of wrap(safe(value), font, size, right - left)) {
      page.drawText(l, { x: left, y, size, font, color: INK });
      y -= size + 5;
    }
    y -= 10;
  };

  const F = T.fields;
  field(F[0], title, serif, 16);
  field(F[1], input.ownerName);
  if (input.collaborators?.length) field(F[8], input.collaborators.join(", "));
  field(F[2], `${w.utc}  (${w.wib})`);
  field(F[3], input.hash, mono, 10);
  field(F[4], input.chainName);
  field(F[5], input.contractAddress, mono, 10);
  if (input.txHash) field(F[6], input.txHash, mono, 10);
  if (input.blockNumber !== null) field(F[7], input.blockNumber.toString());
  if (input.previousHash) field(F[9], input.previousHash, mono, 10);

  // QR ke halaman verifikasi
  const qr = await QRCode.toDataURL(input.verifyUrl, { margin: 1, width: 240, color: { dark: "#16130f", light: "#ffffff" } });
  const png = await doc.embedPng(qr);
  const qrSize = 110;
  page.drawImage(png, { x: left, y: 88, width: qrSize, height: qrSize });
  const note = T.notes;
  let ny = 88 + qrSize - 12;
  for (const n of note) {
    for (const l of wrap(n, sans, 9, right - left - qrSize - 20)) {
      page.drawText(l, { x: left + qrSize + 20, y: ny, size: 9, font: sans, color: MUTED });
      ny -= 13;
    }
    ny -= 4;
  }
  let shownUrl = input.verifyUrl;
  try {
    const u = new URL(input.verifyUrl);
    shownUrl = `${u.host}${u.pathname}`;
  } catch {}
  page.drawText(safe(shownUrl), { x: left + qrSize + 20, y: 92, size: 9, font: mono, color: MUTED });

  doc.setTitle(safe(`${T.docTitle} — ${title}`));
  doc.setAuthor("Sphragis");
  doc.setSubject(
    [
      `hash=${input.hash}`,
      `time=${w.utc}`,
      `wib=${w.wib}`,
      `network=${input.chainName}`,
      `contract=${input.contractAddress}`,
      input.txHash ? `tx=${input.txHash}` : null,
      input.blockNumber !== null ? `block=${input.blockNumber}` : null,
    ]
      .filter(Boolean)
      .join("; ")
  );
  doc.setKeywords([input.hash, ...(input.txHash ? [input.txHash] : [])]);
  return doc.save();
}
