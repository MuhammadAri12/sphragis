import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL, supabaseConfigured } from "./config";

/** Klien Supabase per permintaan, memakai cookie sesi pengguna. */
export async function supabaseServer() {
  const store = await cookies();
  // Klien Supabase membaca Date.now(); io() menandai bahwa kode berikut berjalan saat request, bukan saat prerender.
  await io();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Dipanggil dari Server Component: cookie diperbarui oleh proxy.ts.
        }
      },
    },
  });
}

/** ID pengguna yang sedang masuk, atau null. */
export async function currentUser(): Promise<{ id: string; email: string | null } | null> {
  if (!supabaseConfigured()) return null;
  const { data } = await (await supabaseServer()).auth.getUser();
  return data.user ? { id: data.user.id, email: data.user.email ?? null } : null;
}
