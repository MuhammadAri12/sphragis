// Vitest globalSetup: menjalankan Hardhat node lokal di port 8546 selama tes.
import { spawn, type ChildProcess } from "node:child_process";
import path from "node:path";

export const TEST_RPC_URL = "http://127.0.0.1:8546";

let node: ChildProcess | undefined;

export async function setup() {
  const contractsDir = path.resolve(__dirname, "../../../contracts");
  const cli = path.join(contractsDir, "node_modules/hardhat/internal/cli/cli.js");
  node = spawn(process.execPath, [cli, "node", "--port", "8546"], { cwd: contractsDir, stdio: "pipe" });

  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Hardhat node tidak siap dalam 60 detik")), 60_000);
    node!.stdout!.on("data", (d: Buffer) => {
      if (d.toString().includes("Started HTTP")) {
        clearTimeout(timer);
        resolve();
      }
    });
    node!.on("exit", (code) => reject(new Error(`Hardhat node berhenti (kode ${code})`)));
  });
}

export async function teardown() {
  node?.kill();
}
