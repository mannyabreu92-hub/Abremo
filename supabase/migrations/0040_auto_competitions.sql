-- 0040: Monthly competitions, and weekly + monthly competitions created automatically.
-- Adds the 'monthly' competition kind (the kind list is widened; nothing is removed), a nullable
-- auto_key column that stops the same automatic competition being created twice, and a feature
-- switch, auto_competitions, off by default. With the switch on, the server keeps one Weekly Arena
-- and one Monthly Arena running, on a fixed UTC calendar (same as src/core/competition-schedule.js):
--   Weekly Arena:  entries open Monday 00:00, voting Friday 00:00 → next Monday 00:00.
--   Monthly Arena: entries open on the 1st 00:00, voting on the 22nd 00:00 → the next 1st 00:00.
-- Once a period's voting has opened, the next period is created instead, so artists always have one
-- to enter. They follow the same rules as every other competition (0008): one entry per artist, one
-- vote per member, all roles equal, totals hidden until close. Creation runs inside
-- close_due_competitions(), which pg_cron already runs every 10 minutes and the Arena runs on read.
-- A moderator can still cancel one; a cancelled automatic competition is not recreated.
-- Undo with supabase/migrations/down/0040_down.sql.

alter table public.competitions drop constraint if exists competitions_kind_check;
alter table public.competitions add constraint competitions_kind_check
  check (kind in ('daily', 'weekly', 'monthly', 'category', 'country', 'emerging', 'challenge'));
alter table public.competitions add column if not exists auto_key text unique;

insert into public.feature_flags (key, description) values
  ('auto_competitions', 'The server opens a Weekly Arena every Monday and a Monthly Arena every month, automatically.')
on conflict (key) do nothing;

create or replace function public.ensure_scheduled_competitions() returns integer
language plpgsql security definer set search_path = public as $$
declare
  now_utc timestamp := now() at time zone 'utc';
  ws timestamp; ms timestamp;
  made integer := 0;
  cid uuid;
  c record;
begin
  if not coalesce((select enabled from feature_flags where key = 'auto_competitions'), false) then
    return 0;
  end if;
  ws := date_trunc('week', now_utc); -- Monday 00:00 UTC
  if now_utc >= ws + interval '4 days' then ws := ws + interval '7 days'; end if;
  ms := date_trunc('month', now_utc);
  if now_utc >= ms + interval '21 days' then ms := ms + interval '1 month'; end if;
  for c in
    select 'weekly' as kind, 'Weekly Arena' as title, ws as opens, ws + interval '4 days' as voting, ws + interval '7 days' as closes,
           'weekly:' || to_char(ws, 'YYYY-MM-DD') as key
    union all
    select 'monthly', 'Monthly Arena', ms, ms + interval '21 days', ms + interval '1 month', 'monthly:' || to_char(ms, 'YYYY-MM')
  loop
    insert into competitions (kind, title, brief, rules, entries_open_at, voting_opens_at, voting_closes_at, auto_key)
    values (c.kind, c.title, '', '', c.opens at time zone 'utc', c.voting at time zone 'utc', c.closes at time zone 'utc', c.key)
    on conflict (auto_key) do nothing
    returning id into cid;
    if cid is not null then
      made := made + 1;
      perform log_audit('competition.created', 'competition', cid::text, jsonb_build_object('title', c.title, 'kind', c.kind, 'automatic', true, 'key', c.key));
      cid := null;
    end if;
  end loop;
  return made;
end $$;
revoke all on function public.ensure_scheduled_competitions() from public, anon, authenticated;

-- Same as 0008, plus the automatic competitions first.
create or replace function public.close_due_competitions() returns integer
language plpgsql security definer set search_path = public as $$
declare
  c record;
  n integer := 0;
begin
  perform ensure_scheduled_competitions();
  for c in select id from competitions where closed_at is null and cancelled_at is null and voting_closes_at <= now() loop
    perform finalize_competition(c.id);
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.close_due_competitions() from public, anon, authenticated;
