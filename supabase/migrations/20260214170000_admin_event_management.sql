create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'admin' check (role in ('admin')),
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.admin_users enable row level security;

drop policy if exists "admin_users_select_own" on public.admin_users;
create policy "admin_users_select_own"
on public.admin_users
for select
to authenticated
using (user_id::text = auth.uid()::text);

drop policy if exists "events_admin_select_all" on public.events;
create policy "events_admin_select_all"
on public.events
for select
to authenticated
using (
  exists (
    select 1
    from public.admin_users
    where admin_users.user_id::text = auth.uid()::text
  )
);

drop policy if exists "events_admin_insert" on public.events;
create policy "events_admin_insert"
on public.events
for insert
to authenticated
with check (
  exists (
    select 1
    from public.admin_users
    where admin_users.user_id::text = auth.uid()::text
  )
);

drop policy if exists "events_admin_update" on public.events;
create policy "events_admin_update"
on public.events
for update
to authenticated
using (
  exists (
    select 1
    from public.admin_users
    where admin_users.user_id::text = auth.uid()::text
  )
)
with check (
  exists (
    select 1
    from public.admin_users
    where admin_users.user_id::text = auth.uid()::text
  )
);

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'event-images',
  'event-images',
  true,
  3145728,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id)
do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "event_images_public_read" on storage.objects;
create policy "event_images_public_read"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'event-images');

drop policy if exists "event_images_admin_insert" on storage.objects;
create policy "event_images_admin_insert"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'event-images'
  and exists (
    select 1
    from public.admin_users
    where admin_users.user_id::text = auth.uid()::text
  )
);

drop policy if exists "event_images_admin_update" on storage.objects;
create policy "event_images_admin_update"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'event-images'
  and exists (
    select 1
    from public.admin_users
    where admin_users.user_id::text = auth.uid()::text
  )
)
with check (
  bucket_id = 'event-images'
  and exists (
    select 1
    from public.admin_users
    where admin_users.user_id::text = auth.uid()::text
  )
);

drop policy if exists "event_images_admin_delete" on storage.objects;
create policy "event_images_admin_delete"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'event-images'
  and exists (
    select 1
    from public.admin_users
    where admin_users.user_id::text = auth.uid()::text
  )
);
