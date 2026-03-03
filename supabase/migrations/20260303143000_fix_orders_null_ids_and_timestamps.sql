create extension if not exists pgcrypto;

-- Backfill missing primary identifiers/timestamps so existing rows become valid.
update public.orders
set id = gen_random_uuid()
where id is null;

update public.orders
set created_at = timezone('utc', now())
where created_at is null;

update public.orders
set updated_at = coalesce(updated_at, created_at, timezone('utc', now()))
where updated_at is null;

update public.orders
set status = 'pending'
where status is null or btrim(status) = '';

-- Ensure duplicate ids are replaced (if any drift exists).
with duplicate_rows as (
  select
    ctid,
    row_number() over (partition by id order by created_at asc nulls last, ctid) as rn
  from public.orders
  where id is not null
)
update public.orders o
set id = gen_random_uuid()
from duplicate_rows d
where o.ctid = d.ctid
  and d.rn > 1;

alter table public.orders
  alter column id set default gen_random_uuid(),
  alter column id set not null,
  alter column created_at set default timezone('utc', now()),
  alter column created_at set not null,
  alter column updated_at set default timezone('utc', now()),
  alter column updated_at set not null,
  alter column status set default 'pending',
  alter column status set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.orders'::regclass
      and contype = 'p'
  ) then
    alter table public.orders
      add constraint orders_pkey primary key (id);
  end if;
end
$$;
