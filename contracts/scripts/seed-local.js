// Mencatat satu hash contoh ke kontrak lokal (untuk uji manual). Jalankan: npx hardhat run scripts/seed-local.js --network localhost
const hre = require("hardhat");
const { KARYA_ADDRESS } = process.env;

async function main() {
  const { ethers } = hre;
  const address = KARYA_ADDRESS || "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  const [, , user] = await ethers.getSigners();
  const registry = await ethers.getContractAt("KaryaRegistry", address);
  const hash = ethers.sha256(ethers.toUtf8Bytes("abc"));
  await (await registry.connect(user).register(hash, ethers.ZeroHash)).wait();
  console.log("Tercatat:", hash);
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
