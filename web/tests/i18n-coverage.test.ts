import { readdirSync, readFileSync, statSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import { ID } from "@/lib/i18n-id";

/** Semua teks yang dibungkus <T> atau t("…") harus punya terjemahan bahasa Indonesia. */
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : [];
  });
}

const unescape = (s: string) => s.replace(/\\"/g, '"').replace(/\\\\/g, "\\");

function keys(src: string): string[] {
  const out: string[] = [];
  for (const m of src.matchAll(/<T(?: vars=\{[^}]*\}\})?>\{"((?:[^"\\]|\\.)*)"\}<\/T>/g)) out.push(unescape(m[1]));
  for (const m of src.matchAll(/<T(?: vars=\{[^}]*\}\})?>([^<{]+)<\/T>/g)) out.push(m[1].trim());
  for (const m of src.matchAll(/\bt\("((?:[^"\\]|\\.)*)"/g)) out.push(unescape(m[1]));
  return out;
}

describe("Indonesian translations", () => {
  it("cover every wrapped string", () => {
    const missing = new Set<string>();
    for (const f of [...files("app"), ...files("components")]) {
      for (const k of keys(readFileSync(f, "utf8"))) if (!(k in ID)) missing.add(`${f}: ${k}`);
    }
    expect([...missing]).toEqual([]);
  });
});

describe("FAQ translations", () => {
  it("cover every question, answer and group title", () => {
    const src = readFileSync("app/faq/page.tsx", "utf8");
    const keys = [...src.matchAll(/\b(?:q|a|title): "((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]).filter((k) => !k.includes("Sphragis\u00a0") && !k.endsWith("— Sphragis"));
    expect(keys.filter((k) => !(k in ID))).toEqual([]);
  });
});
