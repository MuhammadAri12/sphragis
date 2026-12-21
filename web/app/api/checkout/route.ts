import { randomUUID } from "crypto";
import { midtransBase, quotaPackage } from "@/lib/payment";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { currentUser } from "@/lib/supabase/server";

/** POST /api/checkout → buat pesanan kuota tambahan dan kembalikan halaman pembayaran Midtrans. */
export async function POST(req: Request) {
  const pkg = quotaPackage();
  if (!pkg) return Response.json({ error: "Buying more works is not available yet." }, { status: 404 });
  const user = await currentUser();
  if (!user) return Response.json({ error: "Please sign in first" }, { status: 401 });

  const orderId = `sph-${randomUUID()}`;
  const { error } = await supabaseAdmin()
    .from("orders")
    .insert({ id: orderId, user_id: user.id, works: pkg.works, amount: pkg.price });
  if (error) return Response.json({ error: "Could not start the payment. Has migration 0009 been run?" }, { status: 500 });

  const origin = new URL(req.url).origin;
  const res = await fetch(`${midtransBase(pkg.production).snap}/snap/v1/transactions`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${process.env.MIDTRANS_SERVER_KEY}:`).toString("base64")}`,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      transaction_details: { order_id: orderId, gross_amount: pkg.price },
      item_details: [{ id: "extra-works", price: pkg.price, quantity: 1, name: `Sphragis: ${pkg.works} more works` }],
      callbacks: { finish: `${origin}/dashboard?payment=finished` },
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.redirect_url) {
    await supabaseAdmin().from("orders").update({ status: "failed" }).eq("id", orderId);
    return Response.json({ error: "The payment page could not be opened. Try again later." }, { status: 502 });
  }
  return Response.json({ url: body.redirect_url });
}
