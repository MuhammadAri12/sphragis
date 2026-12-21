import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Sembunyikan tombol "N" Next.js saat dev; error tetap muncul. Tombol ini tidak pernah tampil di produksi.
  devIndicators: false,
};

export default nextConfig;
