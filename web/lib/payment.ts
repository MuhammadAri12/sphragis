import { createHash, timingSafeEqual } from "crypto";

/**
 * Kuota tambahan lewat Midtrans. Fitur mati sampai MIDTRANS_SERVER_KEY, QUOTA_PACKAGE_PRICE_IDR dan
 * QUOTA_PACKAGE_WORKS diisi. MIDTRANS_IS_PRODUCTION=1 untuk transaksi sungguhan; selain itu sandbox.
 */
type Env = Partial<Record<"MIDTRANS_SERVER_KEY" | "QUOTA_PACKAGE_PRICE_IDR" | "QUOTA_PACKAGE_WORKS" | "MIDTRANS_IS_PRODUCTION", string>>;

export function quotaPackage(env: Env = process.env as Env) {
  const price = Number(env.QUOTA_PACKAGE_PRICE_IDR);
  const works = Number(env.QUOTA_PACKAGE_WORKS);
  if (!env.MIDTRANS_SERVER_KEY || !Number.isInteger(price) || price < 1000 || !Number.isInteger(works) || works < 1) return null;
  return { price, works, production: env.MIDTRANS_IS_PRODUCTION === "1" };
}

export const midtransBase = (production: boolean) =>
  production ? { snap: "https://app.midtrans.com", api: "https://api.midtrans.com" } : { snap: "https://app.sandbox.midtrans.com", api: "https://api.sandbox.midtrans.com" };

/** Tanda tangan notifikasi: SHA-512(order_id + status_code + gross_amount + server key). */
export function midtransSignatureOk(
  n: { order_id?: string; status_code?: string; gross_amount?: string; signature_key?: string },
  serverKey: string
): boolean {
  if (!n.order_id || !n.status_code || !n.gross_amount || !n.signature_key) return false;
  const want = createHash("sha512").update(`${n.order_id}${n.status_code}${n.gross_amount}${serverKey}`).digest();
  const got = Buffer.from(n.signature_key, "hex");
  return got.length === want.length && timingSafeEqual(got, want);
}

export function isPaid(s: { transaction_status?: string; fraud_status?: string }): boolean {
  if (s.transaction_status === "settlement") return true;
  return s.transaction_status === "capture" && s.fraud_status === "accept";
}
