import { createHash } from "crypto";
import { describe, expect, it, vi } from "vitest";
import { handlePostWork } from "@/lib/works";
import { midtransSignatureOk, isPaid, quotaPackage } from "@/lib/payment";

const HASH = `0x${"a".repeat(64)}`;

describe("quota with extra works", () => {
  const base = {
    getUserId: async () => "u",
    lookupHash: async () => null,
    insertWork: vi.fn(async () => ({ id: "w" })),
    requeueWork: async () => {},
  };
  const post = () => new Request("http://x", { method: "POST", body: JSON.stringify({ hash: HASH }) });
  it("blocks at 2 works without extra quota", async () => {
    expect((await handlePostWork(post(), { ...base, countWorks: async () => 2 })).status).toBe(429);
  });
  it("allows more works when the account bought extra quota", async () => {
    const r = await handlePostWork(post(), { ...base, countWorks: async () => 2, getQuota: async () => 7 });
    expect(r.status).toBe(201);
  });
});

describe("Midtrans notifications", () => {
  const n = { order_id: "o1", status_code: "200", gross_amount: "15000.00" };
  const sig = createHash("sha512").update(`o1200${"15000.00"}key`).digest("hex");
  it("accepts the right signature and rejects a wrong one", () => {
    expect(midtransSignatureOk({ ...n, signature_key: sig }, "key")).toBe(true);
    expect(midtransSignatureOk({ ...n, signature_key: sig }, "other")).toBe(false);
    expect(midtransSignatureOk({ ...n, signature_key: "" }, "key")).toBe(false);
  });
  it("counts settlement and accepted card captures as paid, nothing else", () => {
    expect(isPaid({ transaction_status: "settlement" })).toBe(true);
    expect(isPaid({ transaction_status: "capture", fraud_status: "accept" })).toBe(true);
    expect(isPaid({ transaction_status: "capture", fraud_status: "challenge" })).toBe(false);
    expect(isPaid({ transaction_status: "pending" })).toBe(false);
    expect(isPaid({ transaction_status: "expire" })).toBe(false);
  });
});

describe("quotaPackage", () => {
  it("is off until the server key, price and size are set", () => {
    expect(quotaPackage({})).toBeNull();
    expect(quotaPackage({ MIDTRANS_SERVER_KEY: "k", QUOTA_PACKAGE_PRICE_IDR: "abc", QUOTA_PACKAGE_WORKS: "5" })).toBeNull();
    expect(quotaPackage({ MIDTRANS_SERVER_KEY: "k", QUOTA_PACKAGE_PRICE_IDR: "15000", QUOTA_PACKAGE_WORKS: "5" })).toEqual({
      price: 15000,
      works: 5,
      production: false,
    });
  });
});
