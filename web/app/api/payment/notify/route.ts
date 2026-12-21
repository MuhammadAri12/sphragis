import { isPaid, midtransBase, midtransSignatureOk, quotaPackage } from "@/lib/payment";
import { supabaseAdmin } from "@/lib/supabase/admin";

/**
 * Notifikasi pembayaran dari Midtrans (atur di dashboard Midtrans → Payment Notification URL).
 * Tanda tangan dicek, lalu status ditanyakan ulang ke Midtrans sebelum kuota ditambah.
 */
export async function POST(req: Request) {
  const key = process.env.MIDTRANS_SERVER_KEY;
  const pkg = quotaPackage();
  if (!key || !pkg) return new Response("disabled", { status: 404 });
  const n = await req.json().catch(() => ({}));
  if (!midtransSignatureOk(n, key)) return new Response("bad signature", { status: 401 });

  const res = await fetch(`${midtransBase(pkg.production).api}/v2/${encodeURIComponent(n.order_id)}/status`, {
    headers: { Authorization: `Basic ${Buffer.from(`${key}:`).toString("base64")}`, accept: "application/json" },
  });
  const status = await res.json().catch(() => ({}));
  const db = supabaseAdmin();
  const { data: order } = await db.from("orders").select("amount,status").eq("id", n.order_id).maybeSingle();
  if (!order) return new Response("unknown order", { status: 404 });

  if (isPaid(status) && Math.round(Number(status.gross_amount)) === order.amount) {
    const { error } = await db.rpc("credit_order", { p_order_id: n.order_id });
    if (error) return new Response("credit failed", { status: 500 }); // Midtrans akan mencoba lagi
  } else if (["deny", "cancel", "expire", "failure"].includes(status.transaction_status)) {
    await db.from("orders").update({ status: "failed" }).eq("id", n.order_id).eq("status", "pending");
  }
  return new Response("ok");
}
