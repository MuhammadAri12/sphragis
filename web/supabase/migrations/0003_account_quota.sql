-- Setiap akun hanya boleh mencatat 2 karya (lib/works.ts: ACCOUNT_QUOTA).
-- API sudah menghitung lebih dulu; trigger ini menjaga batas bila dua unggahan datang bersamaan.
create or replace function public.enforce_account_quota()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Kunci per pengguna agar dua insert bersamaan dihitung bergiliran.
  perform pg_advisory_xact_lock(hashtext(new.user_id::text));
  if (select count(*) from public.works where user_id = new.user_id) >= 2 then
    raise exception 'ACCOUNT_QUOTA: each account can record up to 2 works';
  end if;
  return new;
end;
$$;

revoke all on function public.enforce_account_quota() from public, anon, authenticated;

drop trigger if exists works_account_quota on public.works;
create trigger works_account_quota
  before insert on public.works
  for each row execute function public.enforce_account_quota();
