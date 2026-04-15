drop trigger if exists trg_events_log_admin_event_changes on public.events;
drop function if exists public.log_admin_event_changes();

drop policy if exists "admin_event_logs_admin_select" on public.admin_event_logs;
drop policy if exists "admin_event_logs_admin_insert" on public.admin_event_logs;

drop index if exists public.idx_admin_event_logs_event_created_at_desc;
drop index if exists public.idx_admin_event_logs_created_at_desc;

drop table if exists public.admin_event_logs;
