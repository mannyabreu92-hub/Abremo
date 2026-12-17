-- 0045: Push notifications on the iPhone app (switch push_notifications, off by default).
-- The in-app alerts under the bell stay exactly as they are. A member who turns on "Push notifications"
-- in the iPhone app (and allows them in iOS) also gets each new alert on their lock screen:
--   * Opt-in only: nothing is sent to a phone unless its owner turned push on in the app. Turning it off,
--     signing out on that phone or deleting the account removes the phone.
--   * Only what already reaches the bell is pushed (the member's alert choices still apply), with the
--     same short title and link. At most 20 pushes per member per day.
--   * Sent within about a minute: pg_cron asks abremi.app/api/push to send what is waiting, and that
--     server page talks to Apple with the Apple push key kept in Vercel. Without the key nothing is sent.
--   * Pushes never affect rankings.
-- Adds a switch, two tables, a trigger and functions. Undo with supabase/migrations/down/0045_down.sql.

insert into public.feature_flags (key, description) values
  ('push_notifications', 'Push notifications in the iPhone app: members who turn them on get their alerts on the lock screen. Needs the Apple push key in Vercel and app version 1.1 or later.')
on conflict (key) do nothing;

create or replace function public.push_on() returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return coalesce((select enabled from feature_flags where key = 'push_notifications'), false);
end $$;
revoke all on function public.push_on() from public, anon, authenticated;

-- The phones that asked for pushes. Apple's device token is the key: one phone, one owner at a time.
create table if not exists public.push_devices (
  token text primary key check (token ~ '^[0-9a-f]{64,200}$'),
  user_id uuid not null references public.profiles (id) on delete cascade,
  platform text not null default 'ios' check (platform = 'ios'),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index if not exists push_devices_user_idx on public.push_devices (user_id);
alter table public.push_devices enable row level security;
revoke all on public.push_devices from anon, authenticated;

-- Alerts waiting to be pushed. Rows are emptied once handed to Apple and removed after 2 days.
create table if not exists public.push_queue (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) <= 300),
  link text not null default '' check (char_length(link) <= 200),
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index if not exists push_queue_unsent_idx on public.push_queue (created_at) where sent_at is null;
create index if not exists push_queue_user_idx on public.push_queue (user_id, created_at);
alter table public.push_queue enable row level security;
revoke all on public.push_queue from anon, authenticated;

-- ——— The member's phone ———
create or replace function public.register_push_device(p_token text) returns boolean
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); tok text := lower(coalesce(p_token, ''));
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not push_on() then raise exception 'Push notifications aren’t available yet' using errcode = '42501'; end if;
  if tok !~ '^[0-9a-f]{64,200}$' then raise exception 'Not a device token' using errcode = '22023'; end if;
  -- A phone that changes hands (another member signs in on it) now belongs to the new member only.
  insert into push_devices (token, user_id) values (tok, uid)
    on conflict (token) do update set user_id = excluded.user_id, last_seen_at = now();
  -- At most 10 phones per member: the longest unseen goes first.
  delete from push_devices where token in (
    select token from push_devices where user_id = uid order by last_seen_at desc offset 10);
  return true;
end $$;
revoke all on function public.register_push_device(text) from public, anon;
grant execute on function public.register_push_device(text) to authenticated;

create or replace function public.unregister_push_device(p_token text) returns boolean
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  delete from push_devices where token = lower(coalesce(p_token, '')) and user_id = auth.uid();
  get diagnostics n = row_count;
  return n > 0;
end $$;
revoke all on function public.unregister_push_device(text) from public, anon;
grant execute on function public.unregister_push_device(text) to authenticated;

-- ——— Queueing: every new alert under the bell, for members with a phone, while the switch is on ———
create or replace function public.queue_push() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if push_on()
     and exists (select 1 from push_devices where user_id = new.user_id)
     and (select count(*) from push_queue where user_id = new.user_id and created_at > now() - interval '1 day') < 20 then
    insert into push_queue (user_id, title, link) values (new.user_id, left(new.title, 300), left(coalesce(new.link, ''), 200));
  end if;
  return null;
end $$;
revoke all on function public.queue_push() from public, anon, authenticated;
drop trigger if exists notifications_push on public.notifications;
create trigger notifications_push after insert on public.notifications
  for each row execute function public.queue_push();

-- ——— Sending (server only: abremi.app/api/push with the service key) ———
-- Hands out what is waiting, with each member's phones, and marks it sent so it is pushed once.
create or replace function public.claim_push_batch(p_limit integer default 200) returns jsonb
language plpgsql security definer set search_path = public as $$
declare out jsonb;
begin
  delete from push_queue where created_at < now() - interval '2 days';
  if not push_on() then return '[]'::jsonb; end if;
  with picked as (
    select q.id from push_queue q
    where q.sent_at is null and exists (select 1 from push_devices d where d.user_id = q.user_id)
    order by q.created_at limit least(greatest(coalesce(p_limit, 200), 1), 500)
    for update skip locked
  ), done as (
    update push_queue q set sent_at = now() from picked where q.id = picked.id
    returning q.id, q.user_id, q.title, q.link
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'title', d.title, 'link', d.link,
           'tokens', (select jsonb_agg(token) from push_devices where user_id = d.user_id))), '[]'::jsonb)
    into out from done d;
  -- Nothing personal is kept once it is handed over.
  update push_queue set title = '', link = '' where sent_at is not null and title <> '';
  return out;
end $$;
revoke all on function public.claim_push_batch(integer) from public, anon, authenticated;
grant execute on function public.claim_push_batch(integer) to service_role;

-- Apple says these phones no longer take pushes (the app was deleted, or the token expired).
create or replace function public.drop_push_devices(p_tokens text[]) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  delete from push_devices where token = any (p_tokens);
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.drop_push_devices(text[]) from public, anon, authenticated;
grant execute on function public.drop_push_devices(text[]) to service_role;

-- Every minute: if something is waiting, ask abremi.app to send it. Without pg_net nothing happens.
create or replace function public.kick_push() returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not push_on() or not exists (select 1 from push_queue where sent_at is null) then return false; end if;
  if not exists (select 1 from pg_namespace where nspname = 'net') then return false; end if;
  execute 'select net.http_post(url := $1, body := $2, headers := $3)'
    using 'https://abremi.app/api/push', '{}'::jsonb, jsonb_build_object('Content-Type', 'application/json');
  return true;
end $$;
revoke all on function public.kick_push() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('abremi-push', '* * * * *', 'select public.kick_push()');
  end if;
end $$;
