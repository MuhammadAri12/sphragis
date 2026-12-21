-- Sidik jari visual (dHash 64 bit, 16 heksadesimal) untuk mendeteksi gambar yang mirip.
alter table public.works add column if not exists phash text check (phash ~ '^[0-9a-f]{16}$');
create index if not exists works_phash_idx on public.works (status) where phash is not null;
