"use client";

import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n";
import { countChanged, hashText } from "@/lib/hash";
import { SphragisMark } from "./SphragisMark";

const START = "Chapter 1. It had been raining over the harbour since dawn.";

/** Demo di beranda: ketik apa saja, sidik digitalnya dihitung ulang di perangkat. */
export function HashDemo() {
  const [text, setText] = useState(START);
  const [{ hash, prev }, setHashes] = useState<{ hash: string | null; prev: string | null }>({ hash: null, prev: null });

  useEffect(() => {
    let live = true;
    hashText(text).then((h) => {
      if (!live) return;
      setHashes((s) => (s.hash === h ? s : { hash: h, prev: s.hash ?? s.prev }));
    });
    return () => {
      live = false;
    };
  }, [text]);

  const hex = hash ? hash.slice(2) : "";
  const prevHex = prev ? prev.slice(2) : null;
  const changed = hash ? countChanged(prevHex, hex) : 0;
  const t = useT();

  return (
    <div className="demo">
      <div className="demo-head">
        <label htmlFor="demo-text" className="demo-label">
          {t("Try changing one letter")}
        </label>
        <SphragisMark size={36} className="demo-stamp" />
      </div>
      <textarea
        id="demo-text"
        rows={3}
        value={text}
        spellCheck={false}
        onChange={(e) => setText(e.target.value)}
        aria-describedby="demo-out"
      />
      <div className="demo-out" id="demo-out">
        <span className="demo-out-label">{t("Fingerprint (SHA-256)")}</span>
        <p className="demo-hash" aria-live="polite" aria-atomic="true">
          {hex
            ? hex.split("").map((c, i) => (
                <span key={`${i}-${c}-${hash}`} className={prevHex && prevHex[i] !== c ? "flip" : undefined}>
                  {c}
                </span>
              ))
            : t("Calculating…")}
        </p>
        <p className="demo-note">
          {prevHex
            ? t("{changed} of 64 characters changed. That is why you must keep your original file exactly as it was when recorded.", { changed })
            : t("Calculated on your device. This text is not sent anywhere.")}
        </p>
      </div>
    </div>
  );
}
