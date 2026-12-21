import { describe, expect, it } from "vitest";
import { webcrypto } from "node:crypto";
import { hashFile, normalizeHash } from "@/lib/hash";

const ABC = "0xba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";

describe("hashFile", () => {
  it('hashFile("abc") sama dengan SHA-256 baku', async () => {
    expect(await hashFile(new Blob(["abc"]))).toBe(ABC);
  });

  it("hash per potongan untuk Blob 20 MB sama dengan digest buffer utuh, progress berakhir di 1", async () => {
    const bytes = new Uint8Array(20 * 1024 * 1024 + 123);
    for (let i = 0; i < bytes.length; i += 65536) webcrypto.getRandomValues(bytes.subarray(i, i + 65536));
    const expected =
      "0x" + Buffer.from(await webcrypto.subtle.digest("SHA-256", bytes)).toString("hex");
    const progress: number[] = [];
    const got = await hashFile(new Blob([bytes]), (f) => progress.push(f));
    expect(got).toBe(expected);
    expect(progress.length).toBeGreaterThan(1);
    expect(progress.at(-1)).toBe(1);
  });

  it("file kosong tetap menghasilkan hash", async () => {
    expect(await hashFile(new Blob([]))).toBe(
      "0xe3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
    );
  });
});

describe("normalizeHash", () => {
  it("menerima huruf besar, tanpa 0x, dan spasi di tepi/tengah", () => {
    const raw = "  BA7816BF8F01CFEA414140DE5DAE2223 B00361A396177A9CB410FF61F20015AD ";
    expect(normalizeHash(raw)).toBe(ABC);
  });

  it("menerima awalan 0x/0X huruf besar", () => {
    expect(normalizeHash("0X" + ABC.slice(2).toUpperCase())).toBe(ABC);
  });

  it("menolak input yang bukan 64 heksadesimal", () => {
    expect(() => normalizeHash("xyz")).toThrow("Hash harus 64 karakter heksadesimal");
    expect(() => normalizeHash(ABC.slice(0, 65))).toThrow("Hash harus 64 karakter heksadesimal");
    expect(() => normalizeHash(ABC.slice(0, -1) + "g")).toThrow("Hash harus 64 karakter heksadesimal");
  });

  it("menolak hash nol (tidak bisa dicatat di kontrak)", () => {
    expect(() => normalizeHash("0".repeat(64))).toThrow("Hash nol tidak valid");
  });
});
