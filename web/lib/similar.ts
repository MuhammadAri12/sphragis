/**
 * Sidik jari visual (dHash 64 bit) untuk mendeteksi gambar yang mirip, bukan hanya yang identik.
 * Gambar diperkecil ke 9×8 abu-abu; tiap bit = apakah piksel lebih terang dari tetangga kanannya.
 * 64 bit ini tidak bisa dipakai untuk membangun ulang gambar.
 */
export function dHashFromGray(gray: ArrayLike<number>): string {
  if (gray.length !== 72) throw new Error("dHash needs 9x8 pixels");
  let hex = "";
  for (let y = 0; y < 8; y++) {
    let byte = 0;
    for (let x = 0; x < 8; x++) {
      byte = (byte << 1) | (gray[y * 9 + x] > gray[y * 9 + x + 1] ? 1 : 0);
    }
    hex += byte.toString(16).padStart(2, "0");
  }
  return hex;
}

export function hamming(a: string, b: string): number {
  let d = 0;
  for (let i = 0; i < 16; i += 4) {
    let x = parseInt(a.slice(i, i + 4), 16) ^ parseInt(b.slice(i, i + 4), 16);
    while (x) {
      d += x & 1;
      x >>= 1;
    }
  }
  return d;
}

/** Jarak maksimum yang dianggap "mirip". 10 dari 64 bit menangkap kompresi ulang dan ubah ukuran. */
export const SIMILAR_DISTANCE = 10;

export function findSimilar<T extends { hash: string; phash: string }>(phash: string, ownHash: string, rows: T[], max = SIMILAR_DISTANCE) {
  return rows
    .filter((r) => r.hash !== ownHash)
    .map((r) => ({ ...r, distance: hamming(phash, r.phash) }))
    .filter((r) => r.distance <= max)
    .sort((a, b) => a.distance - b.distance);
}

/** Di browser: dHash sebuah file gambar, atau null kalau bukan gambar yang bisa dibaca. */
export async function imageDHash(file: Blob): Promise<string | null> {
  if (!file.type.startsWith("image/") || typeof createImageBitmap !== "function") return null;
  try {
    const bmp = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    canvas.width = 9;
    canvas.height = 8;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(bmp, 0, 0, 9, 8);
    bmp.close();
    const px = ctx.getImageData(0, 0, 9, 8).data;
    const gray = Array.from({ length: 72 }, (_, i) => 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]);
    return dHashFromGray(gray);
  } catch {
    return null;
  }
}
