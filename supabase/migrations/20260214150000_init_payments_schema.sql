create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  location text not null,
  event_date_text text not null,
  image_url text not null,
  price numeric(10,2) not null check (price > 0),
  currency_code text not null default 'EUR',
  is_active boolean not null default true,
  carousel_order integer not null default 0,
  listing_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete restrict,
  user_id uuid references auth.users(id) on delete set null,
  client_session_id text,
  quantity integer not null check (quantity >= 1 and quantity <= 10),
  unit_price numeric(10,2) not null check (unit_price > 0),
  total_amount numeric(10,2) not null check (total_amount > 0),
  currency_code text not null default 'EUR',
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'cancelled', 'refunded')),
  merchant_reference text not null unique,
  pokpay_sdk_order_id uuid unique,
  pokpay_transaction_id uuid,
  last_webhook_payload jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete restrict,
  ticket_code text not null unique,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_events_active_listing on public.events(is_active, listing_order, created_at desc);
create index if not exists idx_orders_event_id on public.orders(event_id);
create index if not exists idx_orders_user_id on public.orders(user_id);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_orders_pokpay_sdk_order_id on public.orders(pokpay_sdk_order_id);
create index if not exists idx_tickets_order_id on public.tickets(order_id);

create trigger trg_events_set_updated_at
before update on public.events
for each row
execute function public.set_updated_at();

create trigger trg_orders_set_updated_at
before update on public.orders
for each row
execute function public.set_updated_at();

alter table public.events enable row level security;
alter table public.orders enable row level security;
alter table public.tickets enable row level security;

drop policy if exists "events_public_read_active" on public.events;
create policy "events_public_read_active"
on public.events
for select
to anon, authenticated
using (is_active = true);

drop policy if exists "orders_select_own" on public.orders;
create policy "orders_select_own"
on public.orders
for select
to authenticated
using (auth.uid()::text = user_id::text);

drop policy if exists "orders_insert_own" on public.orders;
create policy "orders_insert_own"
on public.orders
for insert
to authenticated
with check (auth.uid()::text = user_id::text);

drop policy if exists "tickets_select_own" on public.tickets;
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

with incoming(id, title, location, event_date_text, image_url, price, currency_code, is_active, carousel_order, listing_order) as (
  values
    (
      'f4a3f756-8159-4e39-b4f9-5f6bff7f1a01',
      'JAMES HYPE',
      'CINCO - TIRANE',
      '20 MARCH, 2026',
      '/events/james.jpeg',
      10.00,
      'EUR',
      true,
      1,
      1
    ),
    (
      'f4a3f756-8159-4e39-b4f9-5f6bff7f1a02',
      'RENATO ZERO - L''ORAZERO TOUR 2026',
      'Various Venues',
      'January 24 - April 16, 2026',
      'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800&h=600&fit=crop',
      65.00,
      'EUR',
      true,
      2,
      2
    ),
    (
      'f4a3f756-8159-4e39-b4f9-5f6bff7f1a03',
      'BRUNO MARS - THE ROMANTIC TOUR',
      'San Siro Stadium - MILAN',
      'Tuesday, July 14, 2026',
      'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=800&h=600&fit=crop',
      120.00,
      'EUR',
      true,
      3,
      3
    ),
    (
      'f4a3f756-8159-4e39-b4f9-5f6bff7f1a04',
      'ROMEO SANTOS / PRINCE ROYCE',
      'Fiera Milano Live - RHO',
      'July 9 - 10, 2026',
      'https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?w=800&h=600&fit=crop',
      85.00,
      'EUR',
      true,
      4,
      4
    )
)
update public.events e
set
  title = i.title,
  location = i.location,
  event_date_text = i.event_date_text,
  image_url = i.image_url,
  price = i.price,
  currency_code = i.currency_code,
  is_active = i.is_active,
  carousel_order = i.carousel_order,
  listing_order = i.listing_order,
  updated_at = timezone('utc', now())
from incoming i
where e.id::text = i.id::text;

insert into public.events (
  id,
  title,
  location,
  event_date_text,
  image_url,
  price,
  currency_code,
  is_active,
  carousel_order,
  listing_order
)
select
  i.id,
  i.title,
  i.location,
  i.event_date_text,
  i.image_url,
  i.price,
  i.currency_code,
  i.is_active,
  i.carousel_order,
  i.listing_order
from (
  values
    (
      'f4a3f756-8159-4e39-b4f9-5f6bff7f1a01',
      'JAMES HYPE',
      'CINCO - TIRANE',
      '20 MARCH, 2026',
      '/events/james.jpeg',
      10.00,
      'EUR',
      true,
      1,
      1
    ),
    (
      'f4a3f756-8159-4e39-b4f9-5f6bff7f1a02',
      'RENATO ZERO - L''ORAZERO TOUR 2026',
      'Various Venues',
      'January 24 - April 16, 2026',
      'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800&h=600&fit=crop',
      65.00,
      'EUR',
      true,
      2,
      2
    ),
    (
      'f4a3f756-8159-4e39-b4f9-5f6bff7f1a03',
      'BRUNO MARS - THE ROMANTIC TOUR',
      'San Siro Stadium - MILAN',
      'Tuesday, July 14, 2026',
      'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=800&h=600&fit=crop',
      120.00,
      'EUR',
      true,
      3,
      3
    ),
    (
      'f4a3f756-8159-4e39-b4f9-5f6bff7f1a04',
      'ROMEO SANTOS / PRINCE ROYCE',
      'Fiera Milano Live - RHO',
      'July 9 - 10, 2026',
      'https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?w=800&h=600&fit=crop',
      85.00,
      'EUR',
      true,
      4,
      4
    )
) as i(id, title, location, event_date_text, image_url, price, currency_code, is_active, carousel_order, listing_order)
where not exists (
  select 1
  from public.events e
  where e.id::text = i.id::text
);
