-- Antrean dan riwayat karya yang dicatat lewat akun.
create table if not exists public.works (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  title        text,
  hash         text not null check (hash ~ '^0x[0-9a-f]{64}$'),
  status       text not null default 'pending'
               check (status in ('pending', 'submitting', 'anchored', 'duplicate', 'failed')),
  tx_hash      text,
  block_number bigint,
  block_time   timestamptz,
  registrant   text,
  error        text,
  claimed_at   timestamptz,
  created_at   timestamptz not null default now(),
  unique (user_id, hash)
);

create index if not exists works_status_created_idx on public.works (status, created_at);

alter table public.works enable row level security;

-- Pengguna hanya bisa membaca baris miliknya. Insert/update hanya lewat service role (API & relayer).
drop policy if exists "works_select_own" on public.works;
create policy "works_select_own" on public.works
  for select to authenticated
  using (auth.uid() = user_id);
