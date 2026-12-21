import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Fraunces, IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { SiteNav } from "@/components/SiteNav";
import { SphragisMark } from "@/components/SphragisMark";
import "./globals.css";

const serif = Fraunces({ variable: "--font-serif", subsets: ["latin"] });
const sans = IBM_Plex_Sans({ variable: "--font-sans", subsets: ["latin"], weight: ["400", "500", "600"] });
const mono = IBM_Plex_Mono({ variable: "--font-mono", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: "Sphragis — bukti waktu untuk karyamu",
  description:
    "Catat sidik digital desain, tulisan, atau kode ke blockchain. Kalau karyamu dijiplak, kamu punya bukti siapa yang lebih dulu.",
};

export const viewport: Viewport = {
  themeColor: "#f4f0e6",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        <header className="site-header">
          <div className="container">
            <Link href="/" className="brand" aria-label="Sphragis, ke beranda">
              <SphragisMark size={28} className="brand-mark" />
              <span className="brand-name">Sphragis</span>
            </Link>
            <SiteNav />
          </div>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <div className="container">
            <span className="footer-brand">
              <SphragisMark size={20} className="brand-mark" />
              Sphragis
            </span>
            <p>
              Mencatat sidik digital karya ke blockchain publik. Pelengkap, bukan pengganti, pendaftaran hak cipta resmi.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
