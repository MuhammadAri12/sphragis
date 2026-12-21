/** Keluar dari akun: hapus sesi Supabase lalu arahkan ke beranda. */
export async function handleLogout(req: Request, signOut: () => Promise<unknown>): Promise<Response> {
  const self = new URL(req.url).origin;
  // Tolak form dari situs lain supaya orang tidak bisa dikeluarkan paksa (CSRF).
  const origin = req.headers.get("origin");
  if (origin && origin !== self) return new Response("Ditolak", { status: 403 });
  await signOut();
  return Response.redirect(new URL("/", self), 303);
}
