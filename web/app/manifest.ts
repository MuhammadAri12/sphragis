import type { MetadataRoute } from "next";

/** Manifest aplikasi: Sphragis bisa dipasang di layar utama HP dan dibuka seperti aplikasi. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sphragis",
    short_name: "Sphragis",
    description: "Record the fingerprint of your work on a blockchain, with the time.",
    start_url: "/record",
    scope: "/",
    display: "standalone",
    background_color: "#f4f0e6",
    theme_color: "#f4f0e6",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Record a work", url: "/record" },
      { name: "Verify a work", url: "/verify" },
      { name: "My works", url: "/dashboard" },
    ],
  };
}
