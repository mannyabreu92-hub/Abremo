-- 0048: Find members and message them (switch member_messages, off by default; needs member_pages on).
--  * Find members: search by name finds members whose page is public. Results carry the page key,
--    name, role and photo only; never the account id or email.
--  * Messages: a private 1-to-1 conversation between two members, started from a member's page.
--    Only the two people in it can read it; moderators see one only if it is reported.
--  * Same safety as artist messages: accounts younger than 3 days can't start one, 10 new
--    conversations a day, 200 messages a day, blocking ends it both ways, and Report.
--  * Nothing here touches rankings.
-- Adds a switch, three tables (no direct access; only the functions below) and functions.
-- Undo with supabase/migrations/down/0048_down.sql.

insert into public.feature_flags (key, description) values
  ('member_messages', 'Find members by name in Search and message them privately from their page (inbox under Me). Same safety as artist messages: 3-day wait for new accounts, daily limits, Block and Report. Needs member_pages on. Needs migration 0048.')
on conflict (key) do nothing;

create table if not exists public.member_threads (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles (id) on delete cascade, -- the lower id of the two
  user_b uuid not null references public.profiles (id) on delete cascade,
  started_by uuid not null references public.profiles (id) on delete cascade,
  a_unread boolean not null default false,
  b_unread boolean not null default false,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  check (user_a < user_b),
  unique (user_a, user_b)
);
create index if not exists member_threads_a_idx on public.member_threads (user_a, last_message_at desc);
create index if not exists member_threads_b_idx on public.member_threads (user_b, last_message_at desc);

create table if not exists public.member_thread_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.member_threads (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists member_thread_messages_thread_idx on public.member_thread_messages (thread_id, created_at);
create index if not exists member_thread_messages_sender_idx on public.member_thread_messages (sender_id, created_at);

create table if not exists public.member_thread_reports (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.member_threads (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (char_length(btrim(reason)) between 3 and 500),
  status text not null default 'open' check (status in ('open', 'dismissed', 'actioned')),
  created_at timestamptz not null default now(),
  unique (thread_id, reporter_id)
);

alter table public.member_threads enable row level security;
alter table public.member_thread_messages enable row level security;
alter table public.member_thread_reports enable row level security;
revoke all on public.member_threads, public.member_thread_messages, public.member_thread_reports from anon, authenticated;

create or replace function public.member_messages_on() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select enabled from feature_flags where key = 'member_messages'), false)
     and coalesce((select enabled from feature_flags where key = 'member_pages'), false)
$$;
revoke all on function public.member_messages_on() from public, anon, authenticated;

-- ——— Find members ———
-- Members whose page is public, by name (at least 2 letters). Signed-in members only. Members who
-- blocked each other don't find each other. Never returns account ids or emails.
create or replace function public.search_members(p_query text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); q text := btrim(coalesce(p_query, ''));
begin
  if uid is null or not member_messages_on() or char_length(q) < 2 then return '[]'::jsonb; end if;
  q := replace(replace(replace(left(q, 60), '\', '\\'), '%', '\%'), '_', '\_');
  return coalesce((
    select jsonb_agg(jsonb_build_object('key', r.page_key, 'name', r.name, 'role', r.role, 'avatar_path', r.avatar_path) order by r.rank, r.name)
    from (
      select p.page_key, p.name, p.role, coalesce(p.avatar_path, (select a.avatar_path from artists a where a.owner_id = p.id limit 1)) as avatar_path,
             case when lower(p.name) like lower(q) || '%' then 0 else 1 end as rank
      from profiles p
      where p.id <> uid and p.page_key is not null and coalesce(p.public_page, true)
        and coalesce(btrim(p.name), '') <> ''
        and p.name ilike '%' || q || '%'
        and not is_blocked_between(uid, p.id)
      order by rank, p.name
      limit 10
    ) r), '[]'::jsonb);
end $$;
revoke all on function public.search_members(text) from public, anon;
grant execute on function public.search_members(text) to authenticated;

-- ——— Messages ———
create or replace function public.member_thread_other(t member_threads, uid uuid) returns uuid
language sql immutable as $$ select case when t.user_a = uid then t.user_b else t.user_a end $$;
revoke all on function public.member_thread_other(member_threads, uuid) from public, anon, authenticated;

-- Write to a member (by their page key). Starts the conversation, or adds to the one you already have.
create or replace function public.message_member(p_key text, p_body text) returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); target profiles; th member_threads; a uuid; b uuid; body text := btrim(coalesce(p_body, ''));
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not member_messages_on() then raise exception 'Messages aren’t available yet' using errcode = '42501'; end if;
  select * into target from profiles where page_key = lower(coalesce(p_key, ''));
  if target.id is null or (coalesce(target.public_page, true) = false) then raise exception 'Member not found' using errcode = 'P0002'; end if;
  if target.id = uid then raise exception 'You can’t message yourself' using errcode = '22023'; end if;
  if is_blocked_between(uid, target.id) then raise exception 'You can’t message this member' using errcode = '42501'; end if;
  if char_length(body) < 1 or char_length(body) > 2000 then raise exception 'Write a message (up to 2,000 characters)' using errcode = '22023'; end if;
  a := least(uid, target.id); b := greatest(uid, target.id);
  select * into th from member_threads where user_a = a and user_b = b;
  if th.id is null then
    if (select created_at from profiles where id = uid) > now() - interval '3 days' then
      raise exception 'New accounts can start conversations after 3 days' using errcode = '42501';
    end if;
    if (select count(*) from member_threads where started_by = uid and created_at > now() - interval '1 day') >= 10 then
      raise exception 'You can start 10 conversations a day' using errcode = 'P0001';
    end if;
    insert into member_threads (user_a, user_b, started_by) values (a, b, uid) returning * into th;
  end if;
  perform send_member_message(th.id, body);
  return th.id;
end $$;
revoke all on function public.message_member(text, text) from public, anon;
grant execute on function public.message_member(text, text) to authenticated;

create or replace function public.send_member_message(p_thread uuid, p_body text) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); th member_threads; other uuid; body text := btrim(coalesce(p_body, '')); was_unread boolean;
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not member_messages_on() then raise exception 'Messages aren’t available yet' using errcode = '42501'; end if;
  select * into th from member_threads where id = p_thread and uid in (user_a, user_b);
  if th.id is null then raise exception 'Conversation not found' using errcode = 'P0002'; end if;
  other := member_thread_other(th, uid);
  if is_blocked_between(uid, other) then raise exception 'You can’t message this member' using errcode = '42501'; end if;
  if char_length(body) < 1 or char_length(body) > 2000 then raise exception 'Write a message (up to 2,000 characters)' using errcode = '22023'; end if;
  if (select count(*) from member_thread_messages where sender_id = uid and created_at > now() - interval '1 day') >= 200 then
    raise exception 'That’s a lot of messages for one day. Try again tomorrow.' using errcode = 'P0001';
  end if;
  insert into member_thread_messages (thread_id, sender_id, body) values (th.id, uid, body);
  was_unread := case when th.user_a = other then th.a_unread else th.b_unread end;
  update member_threads set last_message_at = now(),
    a_unread = case when user_a = other then true else false end,
    b_unread = case when user_b = other then true else false end
  where id = th.id;
  -- One alert per unread conversation, not one per message.
  if not was_unread then
    insert into notifications (user_id, kind, title, link)
    values (other, 'message', coalesce(nullif(btrim((select name from profiles where id = uid)), ''), 'A member') || ' sent you a message', 'chat/' || th.id);
  end if;
end $$;
revoke all on function public.send_member_message(uuid, text) from public, anon;
grant execute on function public.send_member_message(uuid, text) to authenticated;

-- Your conversations, newest first: the other member's name, page key, role and photo, and the last message.
create or replace function public.my_member_threads() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by x->>'last_message_at' desc), '[]'::jsonb) from (
    select jsonb_build_object('id', t.id, 'name', coalesce(nullif(btrim(p.name), ''), 'A member'), 'key', p.page_key, 'role', p.role,
      'avatar_path', coalesce(p.avatar_path, (select a.avatar_path from artists a where a.owner_id = p.id limit 1)),
      'unread', case when t.user_a = auth.uid() then t.a_unread else t.b_unread end,
      'blocked', is_blocked_between(auth.uid(), p.id),
      'last_message', (select left(m.body, 140) from member_thread_messages m where m.thread_id = t.id order by m.created_at desc limit 1),
      'last_message_at', t.last_message_at) as x
    from member_threads t join profiles p on p.id = member_thread_other(t, auth.uid())
    where member_messages_on() and auth.uid() in (t.user_a, t.user_b)
  ) s
$$;
revoke all on function public.my_member_threads() from public, anon;
grant execute on function public.my_member_threads() to authenticated;

-- One conversation (only for the two people in it). Reading it marks it read.
create or replace function public.member_thread(p_thread uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); th member_threads; p profiles;
begin
  if uid is null or not member_messages_on() then return null; end if;
  select * into th from member_threads where id = p_thread and uid in (user_a, user_b);
  if th.id is null then return null; end if;
  select * into p from profiles where id = member_thread_other(th, uid);
  update member_threads set a_unread = case when user_a = uid then false else a_unread end,
                            b_unread = case when user_b = uid then false else b_unread end where id = th.id;
  return jsonb_build_object('id', th.id, 'name', coalesce(nullif(btrim(p.name), ''), 'A member'), 'key', p.page_key, 'role', p.role,
    'avatar_path', coalesce(p.avatar_path, (select a.avatar_path from artists a where a.owner_id = p.id limit 1)),
    'blocked', is_blocked_between(uid, p.id),
    'reported', exists (select 1 from member_thread_reports r where r.thread_id = th.id and r.reporter_id = uid),
    'messages', coalesce((select jsonb_agg(jsonb_build_object('body', m.body, 'mine', m.sender_id = uid, 'at', m.created_at) order by m.created_at)
      from (select * from member_thread_messages where thread_id = th.id order by created_at desc limit 500) m), '[]'::jsonb));
end $$;
revoke all on function public.member_thread(uuid) from public, anon;
grant execute on function public.member_thread(uuid) to authenticated;

-- Block the other member of a conversation (their account id is never sent to the app).
create or replace function public.block_thread_member(p_thread uuid, p_block boolean) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); th member_threads;
begin
  select * into th from member_threads where id = p_thread and uid in (user_a, user_b);
  if th.id is null then raise exception 'Conversation not found' using errcode = 'P0002'; end if;
  perform block_member(member_thread_other(th, uid), p_block);
end $$;
revoke all on function public.block_thread_member(uuid, boolean) from public, anon;
grant execute on function public.block_thread_member(uuid, boolean) to authenticated;

-- Report a conversation to the moderators (they can then read it).
create or replace function public.report_member_thread(p_thread uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); th member_threads;
begin
  select * into th from member_threads where id = p_thread and uid in (user_a, user_b);
  if th.id is null then raise exception 'Conversation not found' using errcode = 'P0002'; end if;
  if char_length(btrim(coalesce(p_reason, ''))) < 3 then raise exception 'Say briefly what’s wrong' using errcode = '22023'; end if;
  insert into member_thread_reports (thread_id, reporter_id, reason) values (th.id, uid, left(btrim(p_reason), 500))
    on conflict (thread_id, reporter_id) do update set reason = excluded.reason, status = 'open', created_at = now();
end $$;
revoke all on function public.report_member_thread(uuid, text) from public, anon;
grant execute on function public.report_member_thread(uuid, text) to authenticated;

-- Moderators: open reports, with the reported conversation.
create or replace function public.admin_member_thread_reports() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Moderators only' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'reason', r.reason, 'at', r.created_at,
      'reporter', (select name from profiles where id = r.reporter_id),
      'members', (select jsonb_agg(name) from profiles where id in (t.user_a, t.user_b)),
      'messages', (select coalesce(jsonb_agg(jsonb_build_object('from', (select name from profiles where id = m.sender_id), 'body', m.body, 'at', m.created_at) order by m.created_at), '[]'::jsonb)
                   from (select * from member_thread_messages where thread_id = t.id order by created_at desc limit 50) m))
      order by r.created_at)
    from member_thread_reports r join member_threads t on t.id = r.thread_id where r.status = 'open'), '[]'::jsonb);
end $$;
revoke all on function public.admin_member_thread_reports() from public, anon;
grant execute on function public.admin_member_thread_reports() to authenticated;

create or replace function public.resolve_member_thread_report(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Moderators only' using errcode = '42501'; end if;
  if p_status not in ('dismissed', 'actioned') then raise exception 'Unknown status' using errcode = '22023'; end if;
  update member_thread_reports set status = p_status where id = p_id;
end $$;
revoke all on function public.resolve_member_thread_report(uuid, text) from public, anon;
grant execute on function public.resolve_member_thread_report(uuid, text) to authenticated;
