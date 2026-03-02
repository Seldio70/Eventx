alter table public.tickets
  add column if not exists qr_token text,
  add column if not exists is_used boolean not null default false,
  add column if not exists used_at timestamptz,
  add column if not exists used_by uuid references auth.users(id) on delete set null;

create unique index if not exists idx_tickets_qr_token on public.tickets(qr_token);
create index if not exists idx_tickets_event_used on public.tickets(event_id, is_used);
