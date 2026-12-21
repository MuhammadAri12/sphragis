import { describe, expect, it } from "vitest";
import { bundleManifest } from "@/lib/bundle";

const A = `0x${"a".repeat(64)}` as const;
const B = `0x${"b".repeat(64)}` as const;

describe("bundleManifest", () => {
  it("lists files sorted by name, one per line, after a header", () => {
    const m = bundleManifest([{ name: "z.png", hash: B }, { name: "a.txt", hash: A }]);
    expect(m).toBe(`Sphragis bundle v1\n${A}  a.txt\n${B}  z.png\n`);
  });
  it("is the same whatever order the files were chosen in", () => {
    const x = bundleManifest([{ name: "1", hash: A }, { name: "2", hash: B }]);
    const y = bundleManifest([{ name: "2", hash: B }, { name: "1", hash: A }]);
    expect(x).toBe(y);
  });
  it("keeps names on one line", () => {
    expect(bundleManifest([{ name: "a\nb", hash: A }])).toContain(`${A}  a b\n`);
  });
});
