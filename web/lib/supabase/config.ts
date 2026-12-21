export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** false bila env Supabase belum diisi; halaman akun lalu menampilkan pesan, bukan error. */
export const supabaseConfigured = () => Boolean(SUPABASE_URL && SUPABASE_KEY);
