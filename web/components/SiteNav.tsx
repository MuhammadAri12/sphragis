"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/catat", label: "Catat" },
  { href: "/verifikasi", label: "Verifikasi" },
  { href: "/dashboard", label: "Karyaku" },
] as const;

export function SiteNav() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Utama">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} aria-current={path.startsWith(l.href) ? "page" : undefined}>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
