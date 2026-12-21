import type { Metadata } from "next";
import Link from "next/link";
import { Fraunces, IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        <header className="site-header">
          <div className="container">
            <Link href="/" className="brand">
              <SphragisMark size={28} className="brand-mark" />
              Sphragis
            </Link>
            <nav className="nav" aria-label="Utama">
              <Link href="/catat">Catat</Link>
              <Link href="/verifikasi">Verifikasi</Link>
              <Link href="/dashboard">Karyaku</Link>
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <div className="container">
            Sphragis mencatat hash karya ke blockchain publik. Pelengkap, bukan pengganti, pencatatan ciptaan di DJKI.
          </div>
        </footer>
      </body>
    </html>
  );
}
