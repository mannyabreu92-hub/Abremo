-- 0050: "Follows create news" (switch follow_news, off by default).
--  1. Discover gets a "New from our artists" row: members' newest works, newest first, at most two per
--     artist. It is worked out in the app from works everyone can already see; nothing new is stored.
--  2. Rank milestones: once a day, when an artist climbs into the worldwide top 10, 25 or 100 (compared
--     with yesterday's recorded rank, 0041), their followers get one alert, and so does the artist.
--     Only real recorded ranks are used. Nothing about how scores or ranks are calculated changes, and
--     paid plans play no part. Followers who turned off "New work from artists you follow" get none.
--     Blocked members never get alerts about each other.
-- It runs from pg_cron at 00:15 UTC where available, and otherwise the first time a signed-in member
-- opens the app that day (the function only does its work once a day).
-- Adds one switch, one small table and one function. Undo with supabase/migrations/down/0050_down.sql.

insert into public.feature_flags (key, description) values
  ('follow_news', 'Follows create news: a "New from our artists" row on Discover, and one alert when an artist you follow climbs into the worldwide top 10, 25 or 100. Needs migration 0050.')
on conflict (key) do nothing;

-- The days whose milestone alerts were already sent (so each day is done once).
create table if not exists public.rank_alert_days (
  day date primary key,
  sent integer not null default 0,
  at timestamptz not null default now()
);
alter table public.rank_alert_days enable row level security;
revoke all on public.rank_alert_days from anon, authenticated;

-- Sends today's milestone alerts once. Returns how many alerts were sent (0 if off, done or no history).
create or replace function public.notify_rank_moves() returns integer
language plpgsql security definer set search_path = public as $$
declare
  today date := (now() at time zone 'utc')::date;
  m record;
  n integer := 0;
  k integer;
begin
  if not coalesce((select enabled from feature_flags where key = 'follow_news'), false) then return 0; end if;
  if exists (select 1 from rank_alert_days where day = today) then return 0; end if;
  perform record_artist_ranks();
  -- Claim the day first, so two callers at once can't both send.
  insert into rank_alert_days (day) values (today) on conflict (day) do nothing;
  if not found then return 0; end if;
  for m in
    select ar.id, ar.name, ar.owner_id, h1.rank,
           (select min(t) from unnest(array[10, 25, 100]) t where h1.rank <= t and h0.rank > t) as top
    from artist_rank_history h1
    join artist_rank_history h0 on h0.artist_id = h1.artist_id and h0.day = today - 1
    join artists ar on ar.id = h1.artist_id
    where h1.day = today and h1.rank < h0.rank
  loop
    continue when m.top is null;
    insert into notifications (user_id, kind, title, link, ref)
    select fo.user_id, 'rank_move', m.name || ' is now in the top ' || m.top || ' worldwide', 'artist/' || m.id, m.id
    from follows fo
    where fo.artist_id = m.id
      and fo.user_id is distinct from m.owner_id
      and wants_alert(fo.user_id, 'new_work')
      and (m.owner_id is null or not is_blocked_between(fo.user_id, m.owner_id));
    get diagnostics k = row_count;
    n := n + k;
    if m.owner_id is not null then
      insert into notifications (user_id, kind, title, link, ref)
      values (m.owner_id, 'rank_move', 'You’re now in the top ' || m.top || ' worldwide', 'artist/' || m.id, m.id);
      n := n + 1;
    end if;
  end loop;
  update rank_alert_days set sent = n where day = today;
  return n;
end $$;
revoke all on function public.notify_rank_moves() from public, anon;
grant execute on function public.notify_rank_moves() to authenticated;

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('abremi-rank-alerts', '15 0 * * *', 'select public.notify_rank_moves();');
  end if;
exception when others then
  raise notice 'Schedule not set up (%). Alerts are sent when a member opens the app instead.', sqlerrm;
end $$;
