-- 0057: Welcome screen (switch welcome_screen, off by default).
-- After a new member's first sign-in, a short screen suggests three things to try: admire a
-- work, vote in a battle, follow an artist. No money, no offers. It shows once per account
-- (on the website and in the apps), and only to accounts made in the last 7 days, so existing
-- members never see it.
-- Adds a switch, one new table (who has seen it, and when) and two functions.
-- Undo with supabase/migrations/down/0057_down.sql.

insert into public.feature_flags (key, description) values
  ('welcome_screen', 'Welcome screen: after a new member''s first sign-in, three things to try (admire a work, vote in a battle, follow an artist). Shows once. Needs migration 0057.')
on conflict (key) do nothing;

create table if not exists public.welcome_seen (
  user_id uuid primary key references auth.users (id) on delete cascade,
  seen_at timestamptz not null default now()
);
alter table public.welcome_seen enable row level security;
revoke all on public.welcome_seen from public, anon, authenticated;

-- Should the signed-in member see the welcome screen now?
create or replace function public.welcome_due() returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null
    and coalesce((select enabled from feature_flags where key = 'welcome_screen'), false)
    and not exists (select 1 from welcome_seen where user_id = auth.uid())
    and exists (select 1 from profiles where id = auth.uid() and created_at > now() - interval '7 days')
$$;
revoke all on function public.welcome_due() from public, anon;
grant execute on function public.welcome_due() to authenticated;

-- Remember that the member has seen it (safe to call more than once).
create or replace function public.mark_welcome_seen() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  insert into welcome_seen (user_id) values (auth.uid()) on conflict (user_id) do nothing;
end $$;
revoke all on function public.mark_welcome_seen() from public, anon;
grant execute on function public.mark_welcome_seen() to authenticated;
