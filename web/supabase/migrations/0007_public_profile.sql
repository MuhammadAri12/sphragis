-- Profil publik opsional. Karya hanya tampil kalau pemiliknya memilih "Show on my profile".
create table if not exists public.profiles (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  handle       text not null unique check (handle ~ '^[a-z0-9_-]{3,30}$'),
  display_name text check (char_length(display_name) <= 60),
  bio          text check (char_length(bio) <= 280),
  created_at   timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Pengguna membaca profilnya sendiri. Tulis dan halaman publik lewat service role.
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (auth.uid() = user_id);

alter table public.works add column if not exists is_public boolean not null default false;
create index if not exists works_public_idx on public.works (user_id) where is_public;
