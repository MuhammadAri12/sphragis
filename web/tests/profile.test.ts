import { describe, expect, it } from "vitest";
import { parseProfile } from "@/lib/profile";

describe("parseProfile", () => {
  it("lowercases the handle and trims the name and bio", () => {
    expect(parseProfile({ handle: " Ari_Design ", displayName: "  Ari  ", bio: " Logo designer " })).toEqual({
      ok: true,
      profile: { handle: "ari_design", display_name: "Ari", bio: "Logo designer" },
    });
  });
  it("rejects handles that are too short, too long or have other characters", () => {
    for (const handle of ["ab", "a".repeat(31), "ari design", "ari.design", "ári"]) {
      expect(parseProfile({ handle }).ok).toBe(false);
    }
  });
  it("rejects reserved handles", () => {
    expect(parseProfile({ handle: "admin" }).ok).toBe(false);
    expect(parseProfile({ handle: "sphragis" }).ok).toBe(false);
  });
  it("limits the name to 60 and the bio to 280 characters, empty becomes null", () => {
    const r = parseProfile({ handle: "ari", displayName: "n".repeat(90), bio: "" });
    expect(r.ok && r.profile.display_name).toHaveLength(60);
    expect(r.ok && r.profile.bio).toBeNull();
    const b = parseProfile({ handle: "ari", bio: "b".repeat(400) });
    expect(b.ok && b.profile.bio).toHaveLength(280);
  });
});
