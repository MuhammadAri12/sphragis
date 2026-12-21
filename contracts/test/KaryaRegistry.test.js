const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture, time } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

const h = (s) => ethers.keccak256(ethers.toUtf8Bytes(s));
const ZERO = ethers.ZeroHash;

describe("KaryaRegistry", () => {
  async function deploy() {
    const [admin, relayer, user, other] = await ethers.getSigners();
    const Registry = await ethers.getContractFactory("KaryaRegistry");
    const registry = await Registry.deploy(admin.address, relayer.address);
    return { registry, admin, relayer, user, other };
  }

  it("register mencatat timestamp blok, msg.sender, dan ownerRef", async () => {
    const { registry, user } = await loadFixture(deploy);
    const hash = h("karya-1");
    const ref = h("ref-1");
    const tx = await registry.connect(user).register(hash, ref);
    const ts = await time.latest();
    await expect(tx).to.emit(registry, "Registered").withArgs(hash, user.address, ref, ts);
    const rec = await registry.get(hash);
    expect(rec.timestamp).to.equal(ts);
    expect(rec.registrant).to.equal(user.address);
    expect(rec.ownerRef).to.equal(ref);
  });

  it("register kedua kali revert AlreadyRegisteredError dan record lama tetap", async () => {
    const { registry, user, other } = await loadFixture(deploy);
    const hash = h("karya-2");
    await registry.connect(user).register(hash, h("a"));
    const before = await registry.get(hash);
    await expect(registry.connect(other).register(hash, h("b")))
      .to.be.revertedWithCustomError(registry, "AlreadyRegisteredError")
      .withArgs(hash);
    const after = await registry.get(hash);
    expect(after.registrant).to.equal(user.address);
    expect(after.timestamp).to.equal(before.timestamp);
    expect(after.ownerRef).to.equal(h("a"));
  });

  it("register hash nol revert ZeroHash", async () => {
    const { registry, user } = await loadFixture(deploy);
    await expect(registry.connect(user).register(ZERO, h("a"))).to.be.revertedWithCustomError(registry, "ZeroHash");
  });

  it("registerBatch oleh non-relayer revert", async () => {
    const { registry, user } = await loadFixture(deploy);
    await expect(registry.connect(user).registerBatch([h("x")], [h("r")])).to.be.revertedWithCustomError(
      registry,
      "AccessControlUnauthorizedAccount"
    );
  });

  it("registerBatch mencatat semua hash baru dan melewati yang sudah ada", async () => {
    const { registry, relayer, other } = await loadFixture(deploy);
    const h1 = h("b1");
    const h2 = h("b2");
    await registry.connect(other).register(h1, h("lama"));
    const tx = await registry.connect(relayer).registerBatch([h1, h2], [h("baru1"), h("baru2")]);
    await expect(tx).to.emit(registry, "AlreadyRegistered").withArgs(h1);
    const ts = await time.latest();
    await expect(tx).to.emit(registry, "Registered").withArgs(h2, relayer.address, h("baru2"), ts);
    expect((await registry.get(h1)).registrant).to.equal(other.address);
    expect((await registry.get(h1)).ownerRef).to.equal(h("lama"));
    expect((await registry.get(h2)).registrant).to.equal(relayer.address);
    expect((await registry.get(h2)).ownerRef).to.equal(h("baru2"));
  });

  it("registerBatch dengan panjang array berbeda revert LengthMismatch", async () => {
    const { registry, relayer } = await loadFixture(deploy);
    await expect(registry.connect(relayer).registerBatch([h("x"), h("y")], [h("r")])).to.be.revertedWithCustomError(
      registry,
      "LengthMismatch"
    );
  });

  it("get hash yang belum ada mengembalikan timestamp 0", async () => {
    const { registry } = await loadFixture(deploy);
    const rec = await registry.get(h("tidak-ada"));
    expect(rec.timestamp).to.equal(0n);
    expect(rec.registrant).to.equal(ethers.ZeroAddress);
  });
});
