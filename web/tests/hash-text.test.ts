import { describe, expect, it } from "vitest";
import { countChanged, hashText } from "@/lib/hash";

describe("hashText", () => {
  it("SHA-256 teks UTF-8 sesuai vektor uji standar", async () => {
    expect(await hashText("abc")).toBe("0xba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });

  it("teks kosong punya hash yang tetap", async () => {
    expect(await hashText("")).toBe("0xe3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  });
});

describe("countChanged", () => {
  it("menghitung posisi karakter yang berbeda", () => {
    expect(countChanged("0xabcd", "0xabcf")).toBe(1);
    expect(countChanged("0xabcd", "0xabcd")).toBe(0);
  });

  it("tanpa pembanding, tidak ada yang dihitung berubah", () => {
    expect(countChanged(null, "0xabcd")).toBe(0);
  });
});
