-- 0052: Invite friends (switch invite_friends, off by default).
-- Every member gets a personal invite link (abremi.app/#invite/<code>). When someone new joins
-- through it, the inviter sees how many people joined with their link. Only a count: never who.
--   * No rewards, no money, no effect on rankings, votes or plans.
--   * Only brand-new accounts (made in the last 7 days) can be counted, once, and never for yourself.
--   * Members who blocked each other are never linked.
--   * Tables are reached only through the functions below (RLS on, no policies, no grants).
-- Undo with supabase/migrations/down/0052_down.sql.

insert into public.feature_flags (key, description) values
  ('invite_friends', 'Invite friends: every member gets a personal invite link to share, and sees how many people joined with it (a count only). No rewards. Needs migration 0052.')
on conflict (key) do nothing;

create table if not exists public.friend_links (
  owner uuid primary key references auth.users (id) on delete cascade,
  code text not null unique check (code ~ '^[a-z0-9]{8}$'),
  created_at timestamptz not null default now()
);
create table if not exists public.friend_joins (
  member uuid primary key references auth.users (id) on delete cascade, -- the person who joined
  inviter uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  check (member <> inviter)
);
create index if not exists friend_joins_inviter on public.friend_joins (inviter);
alter table public.friend_links enable row level security;
alter table public.friend_joins enable row level security;
revoke all on public.friend_links, public.friend_joins from public, anon, authenticated;

create or replace function public.invite_friends_on() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select enabled from feature_flags where key = 'invite_friends'), false)
$$;
revoke all on function public.invite_friends_on() from public, anon, authenticated;

-- Your invite link's code (made the first time you ask) and how many people joined with it.
create or replace function public.my_friend_link() returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); c text;
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not invite_friends_on() then raise exception 'Invites aren’t available yet' using errcode = '42501'; end if;
  select code into c from friend_links where owner = uid;
  while c is null loop
    begin
      c := lower(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
      insert into friend_links (owner, code) values (uid, c);
    exception when unique_violation then
      select code into c from friend_links where owner = uid; -- made at the same moment, or a rare clash: try again
    end;
  end loop;
  return jsonb_build_object('code', c, 'joined', (select count(*) from friend_joins where inviter = uid));
end $$;
revoke all on function public.my_friend_link() from public, anon;
grant execute on function public.my_friend_link() to authenticated;

-- Count a new member for the friend whose link they used. Quietly false when it doesn't apply.
create or replace function public.claim_friend_link(p_code text) returns boolean
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); who uuid;
begin
  if uid is null or not invite_friends_on() then return false; end if;
  select owner into who from friend_links where code = lower(btrim(coalesce(p_code, '')));
  if who is null or who = uid then return false; end if;
  if not exists (select 1 from profiles where id = uid and created_at > now() - interval '7 days') then return false; end if;
  if is_blocked_between(uid, who) then return false; end if;
  insert into friend_joins (member, inviter) values (uid, who) on conflict (member) do nothing;
  return found;
end $$;
revoke all on function public.claim_friend_link(text) from public, anon;
grant execute on function public.claim_friend_link(text) to authenticated;
