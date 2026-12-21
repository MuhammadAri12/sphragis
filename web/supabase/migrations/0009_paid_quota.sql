-- Kuota tambahan berbayar (Midtrans). Kuota akun = 2 gratis + extra_works.
create table if not exists public.account_credits (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  extra_works integer not null default 0 check (extra_works >= 0)
);

create table if not exists public.orders (
  id         text primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  works      integer not null check (works > 0),
  amount     integer not null check (amount > 0),
  status     text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  created_at timestamptz not null default now(),
  paid_at    timestamptz
);

alter table public.account_credits enable row level security;
alter table public.orders enable row level security;
drop policy if exists "credits_select_own" on public.account_credits;
create policy "credits_select_own" on public.account_credits for select to authenticated using (auth.uid() = user_id);
drop policy if exists "orders_select_own" on public.orders;
create policy "orders_select_own" on public.orders for select to authenticated using (auth.uid() = user_id);

-- Tandai pesanan lunas dan tambah kuota dalam satu transaksi. Aman dipanggil berulang: hanya sekali menambah.
create or replace function public.credit_order(p_order_id text) returns boolean
language plpgsql security definer set search_path = public as $$
declare o public.orders;
begin
  update public.orders set status = 'paid', paid_at = now()
    where id = p_order_id and status = 'pending'
    returning * into o;
  if not found then return false; end if;
  insert into public.account_credits (user_id, extra_works) values (o.user_id, o.works)
    on conflict (user_id) do update set extra_works = account_credits.extra_works + excluded.extra_works;
  return true;
end $$;
revoke all on function public.credit_order(text) from public, anon, authenticated;

-- Batas di database ikut menghitung kuota tambahan.
create or replace function public.enforce_account_quota()
returns trigger language plpgsql security definer set search_path = public as $$
declare quota integer;
begin
  perform pg_advisory_xact_lock(hashtext(new.user_id::text));
  select 2 + coalesce((select extra_works from public.account_credits where user_id = new.user_id), 0) into quota;
  if (select count(*) from public.works where user_id = new.user_id) >= quota then
    raise exception 'ACCOUNT_QUOTA: this account can record up to % works', quota;
  end if;
  return new;
end $$;
