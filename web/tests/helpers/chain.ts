// Utilitas tes: klien viem ke Hardhat node lokal + deploy KaryaRegistry baru.
import { readFileSync } from "node:fs";
import path from "node:path";
import { createPublicClient, createWalletClient, http, keccak256, toBytes, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { hardhat } from "viem/chains";
import { KARYA_REGISTRY } from "@/lib/contract.generated";

const RPC = "http://127.0.0.1:8546";

// Kunci akun bawaan Hardhat (publik, hanya untuk jaringan lokal).
export const ADMIN = privateKeyToAccount("0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80");
export const RELAYER = privateKeyToAccount("0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d");
export const OTHER = privateKeyToAccount("0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a");

export const publicTestClient = createPublicClient({ chain: hardhat, transport: http(RPC) });
export const walletFor = (account: typeof ADMIN) =>
  createWalletClient({ account, chain: hardhat, transport: http(RPC) });

const artifact = JSON.parse(
  readFileSync(
    path.resolve(__dirname, "../../../contracts/artifacts/contracts/KaryaRegistry.sol/KaryaRegistry.json"),
    "utf8"
  )
) as { bytecode: Hex };

export async function deployRegistry(): Promise<`0x${string}`> {
  const hash = await walletFor(ADMIN).deployContract({
    abi: KARYA_REGISTRY.abi,
    bytecode: artifact.bytecode,
    args: [ADMIN.address, RELAYER.address],
  });
  const receipt = await publicTestClient.waitForTransactionReceipt({ hash });
  return receipt.contractAddress!;
}

export const testHash = (s: string) => keccak256(toBytes(s));
