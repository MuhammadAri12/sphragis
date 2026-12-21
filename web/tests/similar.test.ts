import { describe, expect, it } from "vitest";
import { dHashFromGray, hamming, findSimilar } from "@/lib/similar";

// 9x8 grayscale: brightness rises to the right in every row → every comparison "left > right" is false.
const ramp = Array.from({ length: 72 }, (_, i) => (i % 9) * 20);

describe("dHashFromGray", () => {
  it("gives 16 hex characters", () => {
    expect(dHashFromGray(ramp)).toMatch(/^[0-9a-f]{16}$/);
  });
  it("is all zeros for a left-to-right ramp and all ones for the mirror", () => {
    expect(dHashFromGray(ramp)).toBe("0000000000000000");
    expect(dHashFromGray(ramp.map((v) => 255 - v))).toBe("ffffffffffffffff");
  });
  it("barely changes when brightness shifts", () => {
    expect(hamming(dHashFromGray(ramp), dHashFromGray(ramp.map((v) => v + 7)))).toBe(0);
  });
});

describe("hamming and findSimilar", () => {
  it("counts differing bits", () => {
    expect(hamming("0000000000000000", "000000000000000f")).toBe(4);
    expect(hamming("ffffffffffffffff", "0000000000000000")).toBe(64);
  });
  it("returns matches within the distance, closest first, skipping the same file", () => {
    const rows = [
      { hash: "0x1", phash: "00000000000000ff", block_time: "2026-01-02T00:00:00Z" },
      { hash: "0x2", phash: "0000000000000001", block_time: "2026-01-01T00:00:00Z" },
      { hash: "0x3", phash: "ffffffffffffffff", block_time: "2026-01-03T00:00:00Z" },
      { hash: "0xself", phash: "0000000000000000", block_time: "2026-01-04T00:00:00Z" },
    ];
    expect(findSimilar("0000000000000000", "0xself", rows, 10).map((r) => r.hash)).toEqual(["0x2", "0x1"]);
  });
});
