-- Karya yang sudah tercatat di blockchain tidak bisa dihapus dari sana.
-- Tombol Delete di My works hanya menyembunyikannya; baris tetap dihitung untuk kuota akun.
alter table public.works add column if not exists hidden_at timestamptz;
