import { describe, expect, it } from "vitest";
import { formatWaktu, sentLabel } from "@/lib/format";

describe("formatWaktu", () => {
  it("menampilkan waktu WIB dan UTC dari detik Unix", () => {
    expect(formatWaktu(1766300000)).toEqual({
      wib: "21 Des 2025 13.53.20 WIB",
      utc: "21 Des 2025 06.53.20 UTC",
    });
  });

  it("menangani pergantian hari di WIB (UTC masih hari sebelumnya)", () => {
    // 2025-12-31 18:30:05 UTC = 2026-01-01 01:30:05 WIB
    expect(formatWaktu(Date.UTC(2025, 11, 31, 18, 30, 5) / 1000)).toEqual({
      wib: "1 Jan 2026 01.30.05 WIB",
      utc: "31 Des 2025 18.30.05 UTC",
    });
  });
});

describe("sentLabel", () => {
  it("selalu memakai WIB, tidak bergantung zona waktu server/browser", () => {
    expect(sentLabel("2025-12-31T18:30:05.000Z")).toBe("Dikirim 1 Jan 2026 01.30.05 WIB");
  });
});
