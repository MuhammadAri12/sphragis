"use client";

import { useState } from "react";
import { useT } from "@/lib/i18n";

/** Kode badge yang bisa disalin untuk dipasang di portofolio, blog, atau README. */
export function EmbedCode({ hash, origin }: { hash: string; origin: string }) {
  const t = useT();
  const [copied, setCopied] = useState<string | null>(null);
  const page = `${origin}/w/${hash}`;
  const img = `${origin}/badge/${hash}`;
  const codes = [
    { id: "html", label: "HTML", code: `<a href="${page}"><img src="${img}" alt="Recorded on Sphragis" height="36"></a>` },
    { id: "md", label: "Markdown", code: `[![Recorded on Sphragis](${img})](${page})` },
    { id: "link", label: "Link", code: page },
  ];
  return (
    <div className="embed stack">
      {codes.map((c) => (
        <div key={c.id} className="embed-row">
          <span className="embed-label">{c.label}</span>
          <code className="embed-code">{c.code}</code>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              navigator.clipboard.writeText(c.code);
              setCopied(c.id);
            }}
          >
            {copied === c.id ? t("Copied") : t("Copy")}
          </button>
        </div>
      ))}
    </div>
  );
}
