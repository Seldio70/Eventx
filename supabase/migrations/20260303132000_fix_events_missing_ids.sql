create extension if not exists pgcrypto;

-- Backfill missing ids.
update public.events
set id = gen_random_uuid()
where id is null;

-- Replace duplicate ids (if any) except first occurrence.
with duplicate_rows as (
  select
    ctid,
    row_number() over (partition by id order by created_at asc nulls last, ctid) as rn
  from public.events
  where id is not null
)
update public.events e
set id = gen_random_uuid()
from duplicate_rows d
where e.ctid = d.ctid
  and d.rn > 1;

alter table public.events
  alter column id set default gen_random_uuid(),
  alter column id set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.events'::regclass
      and contype = 'p'
  ) then
    alter table public.events
      add constraint events_pkey primary key (id);
  end if;
end
$$;
