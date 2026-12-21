import { beforeAll, describe, expect, it } from "vitest";
import { lookupHash } from "@/lib/chain";
import { KARYA_REGISTRY } from "@/lib/contract.generated";
import { OTHER, deployRegistry, publicTestClient, testHash, walletFor } from "./helpers/chain";

describe("lookupHash", () => {
  let address: `0x${string}`;
  beforeAll(async () => {
    address = await deployRegistry();
  });

  it("mengembalikan record untuk hash yang sudah dicatat", async () => {
    const hash = testHash("karya-terdaftar");
    const ref = testHash("ref");
    const tx = await walletFor(OTHER).writeContract({
      address,
      abi: KARYA_REGISTRY.abi,
      functionName: "register",
      args: [hash, ref],
    });
    const receipt = await publicTestClient.waitForTransactionReceipt({ hash: tx });
    const block = await publicTestClient.getBlock({ blockNumber: receipt.blockNumber });

    const rec = await lookupHash(hash, publicTestClient, address);
    expect(rec).toEqual({
      hash,
      timestamp: Number(block.timestamp),
      registrant: OTHER.address,
      ownerRef: ref,
    });
  });

  it("mengembalikan null untuk hash yang belum pernah dicatat", async () => {
    expect(await lookupHash(testHash("tidak-ada"), publicTestClient, address)).toBeNull();
  });
});
