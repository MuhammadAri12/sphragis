// Deploy KaryaRegistry lalu tulis alamat + ABI ke web/lib/contract.generated.ts
const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function main() {
  const { ethers, network, artifacts } = hre;
  const signers = await ethers.getSigners();
  const deployer = signers[0];
  if (!deployer) throw new Error("Tidak ada akun deployer. Isi DEPLOYER_PRIVATE_KEY di contracts/.env");

  let relayer = process.env.RELAYER_ADDRESS;
  if (!relayer) {
    if (network.name !== "localhost" && network.name !== "hardhat") {
      throw new Error("RELAYER_ADDRESS wajib diisi untuk jaringan " + network.name);
    }
    relayer = signers[1].address; // akun #1 Hardhat menjadi relayer lokal
  }

  console.log(`Jaringan : ${network.name}`);
  console.log(`Deployer : ${deployer.address}`);
  console.log(`Relayer  : ${relayer}`);

  const Registry = await ethers.getContractFactory("KaryaRegistry");
  const registry = await Registry.deploy(deployer.address, relayer);
  const confirmations = network.name === "localhost" || network.name === "hardhat" ? 1 : 2;
  const receipt = await registry.deploymentTransaction().wait(confirmations);
  const address = await registry.getAddress();
  const { chainId } = await ethers.provider.getNetwork();

  const { abi } = await artifacts.readArtifact("KaryaRegistry");
  const out = path.join(__dirname, "..", "..", "web", "lib", "contract.generated.ts");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(
    out,
    `// Dibuat otomatis oleh contracts/scripts/deploy.js — jangan diedit manual.\n` +
      `export const KARYA_REGISTRY = {\n` +
      `  address: "${address}" as const,\n` +
      `  chainId: ${Number(chainId)},\n` +
      `  deployBlock: ${receipt.blockNumber}n,\n` +
      `  abi: ${JSON.stringify(abi, null, 2)} as const,\n` +
      `};\n`
  );

  console.log(`Kontrak  : ${address} (blok ${receipt.blockNumber}, chainId ${chainId})`);
  console.log(`ABI      : ${path.relative(process.cwd(), out)}`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
