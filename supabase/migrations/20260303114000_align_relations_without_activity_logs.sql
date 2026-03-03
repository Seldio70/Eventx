-- Align table relations to the target ERD (excluding activity_logs).
-- Tables covered: events, orders, tickets, admin_users.

-- Ensure admin_users supports ON CONFLICT (user_id) reliably.
-- Also normalize drifted text UUID columns to uuid where needed.
drop policy if exists "orders_select_own" on public.orders;
drop policy if exists "orders_insert_own" on public.orders;
drop policy if exists "tickets_select_own" on public.tickets;

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'orders'
      and column_name = 'user_id'
      and data_type in ('text', 'character varying')
  ) then
    update public.orders
    set user_id = null
    where user_id is not null
      and user_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$';

    alter table public.orders
      alter column user_id type uuid
      using user_id::uuid;
  end if;
end
$$;

delete from public.admin_users a
using public.admin_users b
where a.ctid < b.ctid
  and a.user_id = b.user_id;

create unique index if not exists idx_admin_users_user_id_unique
  on public.admin_users(user_id);

-- Ensure referenced IDs are unique so foreign keys can be created.
create unique index if not exists idx_events_id_unique
  on public.events(id);

create unique index if not exists idx_orders_id_unique
  on public.orders(id);

create unique index if not exists idx_tickets_id_unique
  on public.tickets(id);

-- Ensure core relation: orders.event_id -> events.id
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'orders_event_id_fkey'
      and conrelid = 'public.orders'::regclass
  ) then
    alter table public.orders
      add constraint orders_event_id_fkey
      foreign key (event_id)
      references public.events(id)
      on delete restrict;
  end if;
end
$$;

-- Ensure core relation: orders.user_id -> auth.users.id
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'orders_user_id_fkey'
      and conrelid = 'public.orders'::regclass
  ) then
    alter table public.orders
      add constraint orders_user_id_fkey
      foreign key (user_id)
      references auth.users(id)
      on delete set null;
  end if;
end
$$;

-- Ensure core relation: tickets.order_id -> orders.id
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'tickets_order_id_fkey'
      and conrelid = 'public.tickets'::regclass
  ) then
    alter table public.tickets
      add constraint tickets_order_id_fkey
      foreign key (order_id)
      references public.orders(id)
      on delete cascade;
  end if;
end
$$;

-- Ensure core relation: tickets.event_id -> events.id
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'tickets_event_id_fkey'
      and conrelid = 'public.tickets'::regclass
  ) then
    alter table public.tickets
      add constraint tickets_event_id_fkey
      foreign key (event_id)
      references public.events(id)
      on delete restrict;
  end if;
end
$$;

-- ERD alignment: tickets.used_by should point to admin_users.user_id.
do $$
begin
  if exists (
    select 1
    from pg_constraint
    where conname = 'tickets_used_by_fkey'
      and conrelid = 'public.tickets'::regclass
  ) then
    alter table public.tickets
      drop constraint tickets_used_by_fkey;
  end if;
end
$$;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'tickets_used_by_admin_users_fkey'
      and conrelid = 'public.tickets'::regclass
  ) then
    alter table public.tickets
      add constraint tickets_used_by_admin_users_fkey
      foreign key (used_by)
      references public.admin_users(user_id)
      on delete set null;
  end if;
end
$$;

-- Remove extra relation not present in the target ERD.
do $$
begin
  if exists (
    select 1
    from pg_constraint
    where conname = 'tickets_order_event_fk'
      and conrelid = 'public.tickets'::regclass
  ) then
    alter table public.tickets
      drop constraint tickets_order_event_fk;
  end if;
end
$$;

-- Recreate core customer-ticket policies after user_id normalization.
create policy "orders_select_own"
on public.orders
for select
to authenticated
using (auth.uid()::text = user_id::text);

create policy "orders_insert_own"
on public.orders
for insert
to authenticated
with check (auth.uid()::text = user_id::text);

create policy "tickets_select_own"
on public.tickets
for select
to authenticated
using (
  exists (
    select 1
    from public.orders
    where orders.id = tickets.order_id
      and orders.user_id::text = auth.uid()::text
  )
);
