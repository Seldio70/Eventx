-- Ensure each ticket's (order_id, event_id) pair always matches the parent order.
-- This prevents cross-event ticket rows and keeps scanner/order joins consistent.

update public.tickets t
set event_id = o.event_id
from public.orders o
where t.order_id = o.id
  and t.event_id is distinct from o.event_id;

delete from public.tickets t
where not exists (
  select 1
  from public.orders o
  where o.id = t.order_id
);

create unique index if not exists idx_orders_id_event_id_unique
  on public.orders(id, event_id);

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'tickets_order_event_fk'
      and conrelid = 'public.tickets'::regclass
  ) then
    alter table public.tickets
      add constraint tickets_order_event_fk
      foreign key (order_id, event_id)
      references public.orders(id, event_id)
      on delete cascade;
  end if;
end
$$;
