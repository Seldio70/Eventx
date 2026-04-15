do $$
declare
  events_id_type text;
  admin_user_id_type text;
begin
  select format_type(a.atttypid, a.atttypmod)
  into events_id_type
  from pg_attribute a
  where a.attrelid = 'public.events'::regclass
    and a.attname = 'id'
    and a.attnum > 0
    and not a.attisdropped;

  select format_type(a.atttypid, a.atttypmod)
  into admin_user_id_type
  from pg_attribute a
  where a.attrelid = 'public.admin_users'::regclass
    and a.attname = 'user_id'
    and a.attnum > 0
    and not a.attisdropped;

  if events_id_type is null then
    events_id_type := 'text';
  end if;

  if admin_user_id_type is null then
    admin_user_id_type := 'text';
  end if;

  execute format(
    'create table if not exists public.admin_event_logs (
      id uuid primary key default gen_random_uuid(),
      event_id %s references public.events(id) on delete set null,
      event_title text not null default '''',
      action text not null check (action in (''create'', ''update'', ''archive'', ''restore'')),
      actor_user_id %s references public.admin_users(user_id) on delete set null,
      created_at timestamptz not null default timezone(''utc'', now())
    )',
    events_id_type,
    admin_user_id_type
  );
end
$$;

create index if not exists idx_admin_event_logs_created_at_desc
  on public.admin_event_logs(created_at desc);

create index if not exists idx_admin_event_logs_event_created_at_desc
  on public.admin_event_logs(event_id, created_at desc);

alter table public.admin_event_logs enable row level security;

drop policy if exists "admin_event_logs_admin_select" on public.admin_event_logs;
create policy "admin_event_logs_admin_select"
on public.admin_event_logs
for select
to authenticated
using (
  exists (
    select 1
    from public.admin_users
    where admin_users.user_id::text = auth.uid()::text
  )
);

drop policy if exists "admin_event_logs_admin_insert" on public.admin_event_logs;
create policy "admin_event_logs_admin_insert"
on public.admin_event_logs
for insert
to authenticated
with check (
  actor_user_id::text = auth.uid()::text
  and exists (
    select 1
    from public.admin_users
    where admin_users.user_id::text = auth.uid()::text
  )
);

create or replace function public.log_admin_event_changes()
returns trigger
language plpgsql
as $$
declare
  action_type text;
  actor_id text;
begin
  actor_id := auth.uid()::text;

  if tg_op = 'INSERT' then
    action_type := 'create';
  elsif tg_op = 'UPDATE' then
    if new.is_active is distinct from old.is_active then
      action_type := case when new.is_active then 'restore' else 'archive' end;
    elsif
      new.title is distinct from old.title
      or new.location is distinct from old.location
      or new.event_date_text is distinct from old.event_date_text
      or new.image_url is distinct from old.image_url
      or new.price is distinct from old.price
      or new.currency_code is distinct from old.currency_code
      or new.carousel_order is distinct from old.carousel_order
      or new.listing_order is distinct from old.listing_order
    then
      action_type := 'update';
    else
      return new;
    end if;
  else
    return new;
  end if;

  insert into public.admin_event_logs (
    event_id,
    event_title,
    action,
    actor_user_id
  )
  values (
    new.id,
    coalesce(new.title, ''),
    action_type,
    actor_id
  );

  return new;
end;
$$;

drop trigger if exists trg_events_log_admin_event_changes on public.events;
create trigger trg_events_log_admin_event_changes
after insert or update on public.events
for each row
execute function public.log_admin_event_changes();
