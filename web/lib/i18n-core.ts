import { ID } from "./i18n-id";

export type Lang = "en" | "id";

/** Teks sumber dalam bahasa Inggris adalah kuncinya. Yang belum diterjemahkan tetap tampil dalam bahasa Inggris. */
export function translate(lang: Lang, s: string, vars?: Record<string, string | number>, dict: Record<string, string> = ID): string {
  const out = lang === "id" ? (dict[s] ?? s) : s;
  return vars ? out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : out;
}

/** Judul tab ke bahasa pilihan, dari bahasa mana pun judul itu sekarang ditulis. */
export function translateTitle(title: string, lang: Lang): string {
  const source = Object.keys(ID).find((k) => k.includes(" — ") && (k === title || ID[k] === title));
  return source ? translate(lang, source) : title;
}
