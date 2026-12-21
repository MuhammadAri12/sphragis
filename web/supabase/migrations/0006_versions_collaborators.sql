-- Versi dan kolaborator. Jalankan setelah 0005.
alter table public.works add column if not exists parent_id uuid references public.works (id) on delete set null;
alter table public.works add column if not exists collaborators text[] not null default '{}'
  check (cardinality(collaborators) <= 10);
create index if not exists works_parent_id_idx on public.works (parent_id);

-- Versi sebelumnya harus milik pengguna yang sama.
create or replace function public.works_parent_same_owner() returns trigger
language plpgsql as $$
begin
  if new.parent_id is not null and not exists (
    select 1 from public.works p where p.id = new.parent_id and p.user_id = new.user_id
  ) then
    new.parent_id := null;
  end if;
  return new;
end $$;

drop trigger if exists works_parent_same_owner on public.works;
create trigger works_parent_same_owner before insert or update of parent_id on public.works
  for each row execute function public.works_parent_same_owner();
