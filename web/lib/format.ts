function fmt(unixSeconds: number, timeZone: string, label: string): string {
  const parts = new Intl.DateTimeFormat("id-ID", {
    timeZone,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(unixSeconds * 1000));
  const p = (t: Intl.DateTimeFormatPartTypes) => parts.find((x) => x.type === t)?.value ?? "";
  return `${p("day")} ${p("month")} ${p("year")} ${p("hour")}.${p("minute")}.${p("second")} ${label}`;
}

/** Waktu blok dalam WIB dan UTC, misalnya "21 Des 2025 13.53.20 WIB". */
export function formatWaktu(unixSeconds: number): { wib: string; utc: string } {
  return { wib: fmt(unixSeconds, "Asia/Jakarta", "WIB"), utc: fmt(unixSeconds, "UTC", "UTC") };
}

export const shortHash = (h: string) => `${h.slice(0, 10)}…${h.slice(-8)}`;

/** Label waktu kirim di dashboard. Selalu WIB agar render server dan browser sama (tanpa hydration mismatch). */
export const sentLabel = (iso: string) => `Dikirim ${formatWaktu(new Date(iso).getTime() / 1000).wib}`;
