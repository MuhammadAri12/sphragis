-- Klaim atomik antrean untuk relayer.
-- 1) Baris 'submitting' yang macet > 15 menit dikembalikan ke 'pending' (relayer akan mengecek chain dulu).
-- 2) Ambil hingga `max` baris 'pending' terlama dengan FOR UPDATE SKIP LOCKED agar dua relayer tidak mengambil baris yang sama.
create or replace function public.claim_batch(max int)
returns setof public.works
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.works
     set status = 'pending'
   where status = 'submitting'
     and claimed_at < now() - interval '15 minutes';

  return query
  with picked as (
    select id
      from public.works
     where status = 'pending'
     order by created_at
     limit greatest(max, 0)
     for update skip locked
  )
  update public.works w
     set status = 'submitting',
         claimed_at = now()
    from picked
   where w.id = picked.id
  returning w.*;
end;
$$;

revoke all on function public.claim_batch(int) from public, anon, authenticated;
grant execute on function public.claim_batch(int) to service_role;
