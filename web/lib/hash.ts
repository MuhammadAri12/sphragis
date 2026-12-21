import { createSHA256 } from "hash-wasm";

/** Hash 32 byte: "0x" + 64 heksadesimal huruf kecil. */
export type Hex32 = `0x${string}`;

const CHUNK = 8 * 1024 * 1024; // 8 MB per potongan agar file besar tidak dimuat sekaligus

/** SHA-256 sebuah file, dihitung per potongan di perangkat pengguna. */
export async function hashFile(file: Blob, onProgress?: (fraction: number) => void): Promise<Hex32> {
  const hasher = await createSHA256();
  hasher.init();
  const total = file.size;
  for (let offset = 0; offset < total; offset += CHUNK) {
    const chunk = new Uint8Array(await file.slice(offset, offset + CHUNK).arrayBuffer());
    hasher.update(chunk);
    onProgress?.(Math.min(offset + CHUNK, total) / total);
  }
  if (total === 0) onProgress?.(1);
  return `0x${hasher.digest("hex")}`;
}

/** Normalisasi hash yang ditempel pengguna ke format Hex32. */
export function normalizeHash(input: string): Hex32 {
  let s = input.replace(/\s+/g, "").toLowerCase();
  if (s.startsWith("0x")) s = s.slice(2);
  if (!/^[0-9a-f]{64}$/.test(s)) throw new Error("Hash harus 64 karakter heksadesimal");
  if (/^0{64}$/.test(s)) throw new Error("Hash nol tidak valid");
  return `0x${s}`;
}
