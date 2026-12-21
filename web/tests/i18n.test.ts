import { describe, expect, it } from "vitest";
import { translate } from "@/lib/i18n-core";

const dict = { "Record a work": "Catat karya", "{used} of {quota} works used": "{used} dari {quota} karya terpakai" };

describe("translate", () => {
  it("returns English unchanged", () => {
    expect(translate("en", "Record a work", undefined, dict)).toBe("Record a work");
  });
  it("looks up Indonesian and falls back to English when missing", () => {
    expect(translate("id", "Record a work", undefined, dict)).toBe("Catat karya");
    expect(translate("id", "Not in the dictionary", undefined, dict)).toBe("Not in the dictionary");
  });
  it("fills placeholders in both languages", () => {
    expect(translate("id", "{used} of {quota} works used", { used: 1, quota: 2 }, dict)).toBe("1 dari 2 karya terpakai");
    expect(translate("en", "{used} of {quota} works used", { used: 1, quota: 2 }, dict)).toBe("1 of 2 works used");
  });
});
