import type { Hex32 } from "@/lib/hash";

/**
 * Manifest beberapa file: satu baris "hash  nama" per file, diurutkan menurut nama (urutan kode,
 * bukan locale, supaya hasilnya sama di semua perangkat). Yang dicatat ke blockchain adalah hash
 * manifest ini, jadi memilih ulang file-file yang sama selalu menghasilkan sidik jari yang sama.
 */
export function bundleManifest(files: { name: string; hash: Hex32 }[]): string {
  const rows = files
    .map((f) => ({ name: f.name.replace(/[\r\n]+/g, " "), hash: f.hash }))
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : a.hash < b.hash ? -1 : 1));
  return `Sphragis bundle v1\n${rows.map((r) => `${r.hash}  ${r.name}\n`).join("")}`;
}
