require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

const { DEPLOYER_PRIVATE_KEY = "", BASE_SEPOLIA_RPC_URL = "https://sepolia.base.org", BASE_RPC_URL = "https://mainnet.base.org" } =
  process.env;
const accounts = DEPLOYER_PRIVATE_KEY ? [DEPLOYER_PRIVATE_KEY] : [];

module.exports = {
  solidity: { version: "0.8.24", settings: { optimizer: { enabled: true, runs: 200 }, evmVersion: "cancun" } },
  networks: {
    localhost: { url: "http://127.0.0.1:8545" },
    baseSepolia: { url: BASE_SEPOLIA_RPC_URL, chainId: 84532, accounts },
    base: { url: BASE_RPC_URL, chainId: 8453, accounts },
  },
};
