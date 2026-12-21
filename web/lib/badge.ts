import { formatWaktu } from "./format";

/** Badge SVG kecil untuk dipasang kreator di portofolio. Teks statis, tanpa input pengguna. */
export function badgeSvg(r: { recorded: true; timestamp: number } | { recorded: false }): string {
  const label = r.recorded ? "Recorded on Sphragis" : "Not recorded on Sphragis";
  const date = r.recorded ? formatWaktu(r.timestamp).utc.split(",")[0] : "";
  const w = r.recorded ? 268 : 206;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="36" viewBox="0 0 ${w} 36" role="img" aria-label="${label}${date ? " · " + date : ""}">
<rect x="0.5" y="0.5" width="${w - 1}" height="35" fill="#fffdf7" stroke="${r.recorded ? "#b3261e" : "#d6ccb9"}"/>
<g transform="translate(9 7) scale(0.085)" fill="${r.recorded ? "#b3261e" : "#9a9184"}"><path d="M205.82 65.2A100 100 0 1 0 205.82 190.8L174.39 159.36A56 56 0 1 1 174.39 96.64Z"/><path d="M206 82L252 128L206 174L160 128Z"/></g>
<text x="36" y="16" font-family="Georgia,serif" font-size="12" font-weight="700" fill="#16130f">${label}</text>
<text x="36" y="29" font-family="Menlo,monospace" font-size="9.5" fill="#5c5449">${r.recorded ? date + " · SHA-256 · on-chain" : "fingerprint not found"}</text>
</svg>`;
}
