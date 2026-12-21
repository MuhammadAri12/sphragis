export type CsvWork = {
  title: string | null;
  hash: string;
  status: string;
  category: string | null;
  tags: string[] | null;
  description: string | null;
  block_time: string | null;
  tx_hash: string | null;
  created_at: string;
};

const HEAD = ["title", "category", "tags", "description", "status", "recorded_at_utc", "sha256", "transaction", "created_at_utc"];

/** Satu sel CSV: netralkan rumus spreadsheet, lalu kutip bila perlu. */
function cell(v: string | null | undefined): string {
  let s = v ?? "";
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const iso = (t: string | null) => (t ? new Date(t).toISOString() : "");

/** Daftar karya sebagai CSV (RFC 4180, baris CRLF). */
export function worksCsv(works: CsvWork[]): string {
  const rows = works.map((w) =>
    [w.title, w.category, (w.tags ?? []).join("; "), w.description, w.status, iso(w.block_time), w.hash, w.tx_hash, iso(w.created_at)].map(cell).join(",")
  );
  return [HEAD.join(","), ...rows].join("\r\n");
}
