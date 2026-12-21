import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Sembunyikan tombol "N" Next.js saat dev; error tetap muncul. Tombol ini tidak pernah tampil di produksi.
  devIndicators: false,
  // Alamat lama berbahasa Indonesia tetap berfungsi, termasuk QR di sertifikat yang sudah dicetak.
  redirects: async () => [
    { source: "/catat", destination: "/record", permanent: true },
    { source: "/verifikasi", destination: "/verify", permanent: true },
  ],
};

export default nextConfig;
