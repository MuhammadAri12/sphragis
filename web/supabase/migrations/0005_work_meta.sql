-- Metadata karya: hanya disimpan di daftar pengguna, tidak pernah ditulis ke blockchain.
alter table public.works add column if not exists description text check (char_length(description) <= 1000);
alter table public.works add column if not exists category text
  check (category in ('design', 'writing', 'code', 'photo', 'music', 'video', 'other'));
alter table public.works add column if not exists tags text[] not null default '{}'
  check (cardinality(tags) <= 10);
