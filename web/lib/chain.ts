import { createPublicClient, http, type Chain, type PublicClient } from "viem";
import { base, baseSepolia, hardhat, sepolia } from "viem/chains";
import { KARYA_REGISTRY } from "./contract.generated";
import type { Hex32 } from "./hash";

export type ChainRecord = {
  hash: Hex32;
  timestamp: number;
  registrant: `0x${string}`;
  ownerRef: Hex32;
};

const CHAINS: Record<number, Chain> = {
  [base.id]: base,
  [baseSepolia.id]: baseSepolia,
  [sepolia.id]: sepolia,
  [hardhat.id]: hardhat,
};

export const CHAIN_ID = Number(process.env.NEXT_PUBLIC_CHAIN_ID || KARYA_REGISTRY.chainId);
export const chain: Chain = CHAINS[CHAIN_ID] ?? hardhat;

export const publicClient = createPublicClient({
  chain,
  transport: http(process.env.NEXT_PUBLIC_RPC_URL || undefined),
}) as PublicClient;

/** Baca record langsung dari kontrak. null berarti hash belum pernah tercatat. */
export async function lookupHash(
  hash: Hex32,
  client: PublicClient = publicClient,
  address: `0x${string}` = KARYA_REGISTRY.address
): Promise<ChainRecord | null> {
  const rec = await client.readContract({
    address,
    abi: KARYA_REGISTRY.abi,
    functionName: "get",
    args: [hash],
  });
  if (rec.timestamp === 0n) return null;
  return { hash, timestamp: Number(rec.timestamp), registrant: rec.registrant, ownerRef: rec.ownerRef };
}

const explorer = () => chain.blockExplorers?.default.url;
export const explorerTxUrl = (tx: string) => (explorer() ? `${explorer()}/tx/${tx}` : null);
export const explorerAddressUrl = (addr: string) => (explorer() ? `${explorer()}/address/${addr}` : null);
