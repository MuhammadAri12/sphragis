"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { setLang, useLang, useT } from "@/lib/i18n";
import { translateTitle } from "@/lib/i18n-core";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/record", label: "Record" },
  { href: "/verify", label: "Verify" },
  { href: "/dashboard", label: "My works" },
  { href: "/faq", label: "FAQ" },
] as const;

export function SiteNav() {
  const path = usePathname();
  const t = useT();
  const lang = useLang();
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  // Judul tab ditulis server dalam bahasa Inggris; terjemahkan lagi setiap kali Next menggantinya.
  useEffect(() => {
    const sync = () => {
      const next = translateTitle(document.title, lang);
      if (next !== document.title) document.title = next;
    };
    sync();
    const seen = new MutationObserver(sync);
    seen.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => seen.disconnect();
  }, [lang]);
  const [openOn, setOpenOn] = useState<string | null>(null);
  // Menu hanya terbuka di halaman tempat ia dibuka; pindah halaman otomatis menutupnya.
  const open = openOn === path;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="nav-toggle"
        aria-expanded={open}
        aria-controls="site-nav"
        aria-label={open ? t("Close menu") : t("Open menu")}
        onClick={() => setOpenOn(open ? null : path)}
      >
        <span className="nav-toggle-bars" aria-hidden />
      </button>
      <nav id="site-nav" className="nav" data-open={open} aria-label={t("Main")}>
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={(l.href === "/" ? path === "/" : path.startsWith(l.href)) ? "page" : undefined}
            onClick={() => setOpenOn(null)}
          >
            {t(l.label)}
          </Link>
        ))}
        <div className="lang-switch" role="group" aria-label={t("Language")}>
          {(["en", "id"] as const).map((l) => (
            <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} lang={l}>
              {l.toUpperCase()}
            </button>
          ))}
        </div>
      </nav>
    </>
  );
}
