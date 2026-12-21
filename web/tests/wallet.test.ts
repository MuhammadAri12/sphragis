import { beforeAll, describe, expect, it } from "vitest";
import { createConfig, http } from "wagmi";
import { mock } from "wagmi/connectors";
import { defineChain } from "viem";
import { hardhat as hardhatBase } from "viem/chains";
import { lookupHash } from "@/lib/chain";
import { registerWithWallet, walletErrorMessage } from "@/lib/wallet";
import { OTHER, deployRegistry, publicTestClient, testHash } from "./helpers/chain";

// Chain tes menunjuk ke node tes (8546), bukan RPC bawaan Hardhat (8545).
const hardhat = defineChain({ ...hardhatBase, rpcUrls: { default: { http: ["http://127.0.0.1:8546"] } } });

const config = createConfig({
  chains: [hardhat],
  connectors: [mock({ accounts: [OTHER.address] })],
  transports: { [hardhat.id]: http("http://127.0.0.1:8546") },
});

describe("registerWithWallet", () => {
  let address: `0x${string}`;
  beforeAll(async () => {
    address = await deployRegistry();
  });

  it("menghubungkan wallet, memanggil register, dan pencatatnya alamat wallet", async () => {
    const hash = testHash("wallet-1");
    const txHash = await registerWithWallet(hash, { config, address });
    const receipt = await publicTestClient.getTransactionReceipt({ hash: txHash });
    expect(receipt.status).toBe("success");
    const rec = await lookupHash(hash, publicTestClient, address);
    expect(rec!.registrant).toBe(OTHER.address);
    expect(rec!.ownerRef).toBe("0x" + "0".repeat(64));
  });

  it("hash yang sudah tercatat → error dengan pesan berbahasa Indonesia", async () => {
    const hash = testHash("wallet-2");
    await registerWithWallet(hash, { config, address });
    const err = await registerWithWallet(hash, { config, address }).catch((e) => e);
    expect(walletErrorMessage(err)).toBe("File ini sudah tercatat sebelumnya.");
  });
});

describe("walletErrorMessage", () => {
  it("wallet tidak terpasang", () => {
    const e = Object.assign(new Error("Connector not found."), { name: "ConnectorNotFoundError" });
    expect(walletErrorMessage(e)).toBe("Tidak ada wallet di browser ini. Pasang MetaMask atau wallet lain terlebih dahulu.");
  });

  it("pengguna menolak di wallet", () => {
    const e = Object.assign(new Error("User rejected the request."), { name: "UserRejectedRequestError" });
    expect(walletErrorMessage(e)).toBe("Permintaan dibatalkan di wallet.");
  });
});
