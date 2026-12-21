import { zeroHash } from "viem";
import { createConfig, http, type Config } from "wagmi";
import { connect, getConnection, switchChain, waitForTransactionReceipt, writeContract } from "wagmi/actions";
import { injected } from "wagmi/connectors";
import { chain } from "./chain";
import { KARYA_REGISTRY } from "./contract.generated";
import type { Hex32 } from "./hash";

export const wagmiConfig: Config = createConfig({
  chains: [chain],
  connectors: [injected()],
  transports: { [chain.id]: http(process.env.NEXT_PUBLIC_RPC_URL || undefined) },
  ssr: true,
});

/** Catat hash langsung dari wallet pengguna (tanpa akun). Pencatat = alamat wallet; ownerRef = 0. */
export async function registerWithWallet(
  hash: Hex32,
  opts: { config?: Config; address?: `0x${string}` } = {}
): Promise<Hex32> {
  const config = opts.config ?? wagmiConfig;
  let conn = getConnection(config);
  if (conn.status !== "connected") {
    await connect(config, { connector: config.connectors[0] });
    conn = getConnection(config);
  }
  const target = config.chains[0].id;
  if (conn.chainId !== target) await switchChain(config, { chainId: target });

  const txHash = await writeContract(config, {
    address: opts.address ?? KARYA_REGISTRY.address,
    abi: KARYA_REGISTRY.abi,
    functionName: "register",
    args: [hash, zeroHash],
    chainId: target,
  });
  await waitForTransactionReceipt(config, { hash: txHash, chainId: target });
  return txHash;
}

/** Terjemahkan error wallet/kontrak menjadi pesan untuk pengguna. */
export function walletErrorMessage(err: unknown): string {
  const chainOf: unknown[] = [];
  let e: unknown = err;
  while (e && chainOf.length < 10) {
    chainOf.push(e);
    e = (e as { cause?: unknown }).cause;
  }
  const has = (pred: (x: Record<string, unknown>) => boolean) => chainOf.some((x) => x && pred(x as Record<string, unknown>));
  const text = chainOf.map((x) => String((x as Error)?.message ?? "")).join(" ");

  if (has((x) => x.name === "ConnectorNotFoundError" || x.name === "ProviderNotFoundError"))
    return "No wallet found in this browser. Install MetaMask or another wallet first.";
  if (has((x) => x.name === "UserRejectedRequestError") || /user rejected|user denied/i.test(text))
    return "The request was cancelled in your wallet.";
  if (has((x) => (x.data as { errorName?: string } | undefined)?.errorName === "AlreadyRegisteredError") || text.includes("AlreadyRegisteredError"))
    return "This file has already been recorded.";
  if (/insufficient funds/i.test(text)) return "Your wallet balance is too low to pay the network fee.";
  return "Recording with your wallet failed. Try again.";
}
