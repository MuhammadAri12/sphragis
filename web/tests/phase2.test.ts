import { describe, expect, it } from "vitest";
import { parseWorkMeta } from "@/lib/works";
import { buildCertificate } from "@/lib/certificate";

describe("parseWorkMeta: collaborators and versions", () => {
  it("keeps up to 10 trimmed, unique collaborator names of at most 60 characters", () => {
    const names = Array.from({ length: 12 }, (_, i) => `Person ${i}`);
    const m = parseWorkMeta({ collaborators: [" Ana ", "Ana", "x".repeat(80), ...names] });
    expect(m.collaborators[0]).toBe("Ana");
    expect(m.collaborators[1]).toHaveLength(60);
    expect(m.collaborators).toHaveLength(10);
  });
  it("accepts collaborators as a comma string", () => {
    expect(parseWorkMeta({ collaborators: "Ana, Budi" }).collaborators).toEqual(["Ana", "Budi"]);
  });
  it("accepts a uuid as the previous version and rejects anything else", () => {
    const id = "3f2b7c1e-9a4d-4c2b-8e1f-0a1b2c3d4e5f";
    expect(parseWorkMeta({ parentId: id }).parentId).toBe(id);
    expect(parseWorkMeta({ parentId: "1; drop table" }).parentId).toBeNull();
    expect(parseWorkMeta({}).parentId).toBeNull();
  });
});

describe("certificate with collaborators and previous version", () => {
  it("builds a PDF that is larger with the extra rows", async () => {
    const base = {
      ownerName: "A***@mail.com", title: "Logo", hash: `0x${"a".repeat(64)}` as const, blockTime: 1_700_000_000,
      blockNumber: 1n, txHash: null, chainName: "Sepolia", contractAddress: "0x0", verifyUrl: "https://x/verify",
    };
    const plain = await buildCertificate(base);
    const extra = await buildCertificate({ ...base, collaborators: ["Ana", "Budi"], previousHash: `0x${"b".repeat(64)}` });
    expect(extra.length).toBeGreaterThan(plain.length);
  });
});

describe("parseWorkMeta: visual fingerprint", () => {
  it("keeps a 16-hex phash and drops anything else", () => {
    expect(parseWorkMeta({ phash: "00ff00ff00ff00ff" }).phash).toBe("00ff00ff00ff00ff");
    expect(parseWorkMeta({ phash: "xyz" }).phash).toBeNull();
  });
});
