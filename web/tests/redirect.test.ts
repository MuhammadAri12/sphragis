import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/redirect";

describe("safeNextPath", () => {
  it("menerima path internal beserta query", () => {
    expect(safeNextPath("/dashboard")).toBe("/dashboard");
    expect(safeNextPath("/verify?hash=0xab")).toBe("/verify?hash=0xab");
  });

  it("menolak URL eksternal dan trik backslash → fallback", () => {
    for (const bad of ["//evil.com", "/\\evil.com", "/\\/evil.com", "https://evil.com", "\\\\evil.com", "/\t/evil.com", "evil.com"]) {
      expect(safeNextPath(bad)).toBe("/record");
    }
  });

  it("null/kosong → fallback yang diberikan", () => {
    expect(safeNextPath(null, "/dashboard")).toBe("/dashboard");
    expect(safeNextPath(undefined)).toBe("/record");
  });
});
