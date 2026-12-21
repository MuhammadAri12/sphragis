import { describe, expect, it } from "vitest";
import { keccak256, toBytes } from "viem";
import { ownerRefFor } from "@/lib/ownerRef";

describe("ownerRefFor", () => {
  it("sama dengan keccak256 dari userId:salt", () => {
    expect(ownerRefFor("u1", "s")).toBe(keccak256(toBytes("u1:s")));
  });

  it("berbeda untuk salt lain", () => {
    expect(ownerRefFor("u1", "s")).not.toBe(ownerRefFor("u1", "t"));
  });

  it("menolak salt kosong agar ownerRef tidak bisa ditebak", () => {
    expect(() => ownerRefFor("u1", "")).toThrow("OWNER_REF_SALT belum diisi");
  });
});
