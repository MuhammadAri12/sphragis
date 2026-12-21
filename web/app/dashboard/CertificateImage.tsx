"use client";

import { useEffect, useState } from "react";
import { T } from "@/lib/i18n";

/**
 * Menggambar halaman pertama sertifikat PDF menjadi gambar, supaya pratinjaunya
 * memenuhi lebar layar di HP maupun desktop (pratinjau PDF bawaan browser di HP sangat kecil).
 */
export function CertificateImage({ bytes, alt }: { bytes: Uint8Array; alt: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
        // pdf.js mengambil alih buffer yang diberikan, jadi kirim salinannya.
        const task = pdfjs.getDocument({ data: bytes.slice() });
        const doc = await task.promise;
        const page = await doc.getPage(1);
        const base = page.getViewport({ scale: 1 });
        // Cukup tajam untuk layar retina selebar ~800 px.
        const viewport = page.getViewport({ scale: 1600 / base.width });
        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvas, viewport }).promise;
        if (!cancelled) setSrc(canvas.toDataURL("image/png"));
        void task.destroy();
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [bytes]);

  if (failed) return <p className="hint"><T>{"The preview could not be shown. Download the certificate to view it."}</T></p>;
  if (!src)
    return (
      <div className="preview-cert preview-cert-loading" role="status">
        <T>{"Drawing the certificate…"}</T>
      </div>
    );
  // eslint-disable-next-line @next/next/no-img-element -- data URL buatan sendiri, bukan gambar yang perlu dioptimasi
  return <img className="preview-cert" src={src} alt={alt} />;
}
