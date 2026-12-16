-- 0041: Rankings upgrade. Two feature switches, both off by default, and a daily record of artist ranks.
--   emerging_rankings: an Emerging Artists board on Rankings — artists who joined Abremi in the last
--     12 months (the same rule as Emerging competitions), ranked by the same reputation score as
--     Top Artists. It lives in the app; the database only holds the switch.
--   rank_history: each artist page shows how their worldwide rank has moved, day by day.
-- The record: once a day the server copies every ranked artist's worldwide rank, country rank and
-- reputation score from artist_scores() (0007) into artist_rank_history. Nothing about how scores
-- or ranks are calculated changes. Equal scores are ordered by artist id, exactly as the Rankings page does. Paid plans play no part (artist_scores()
-- never reads them). Recording starts as soon as this runs, so history is there when the switch is
-- turned on. It runs from pg_cron at 00:05 UTC where available, and on read otherwise.
-- Adds one table, three functions and two switches; undo with supabase/migrations/down/0041_down.sql.

create table if not exists public.artist_rank_history (
  artist_id text not null references public.artists (id) on delete cascade,
  day date not null,
  rank integer not null check (rank > 0),
  country_rank integer check (country_rank > 0),
  score integer not null check (score >= 0),
  primary key (artist_id, day)
);
create index if not exists artist_rank_history_day_idx on public.artist_rank_history (day);
alter table public.artist_rank_history enable row level security;
revoke all on public.artist_rank_history from anon, authenticated; -- read through artist_rank_history() below

insert into public.feature_flags (key, description) values
  ('emerging_rankings', 'An Emerging Artists board on Rankings: artists who joined in the last 12 months.'),
  ('rank_history', 'Each artist page shows how their worldwide rank has moved, day by day.')
on conflict (key) do nothing;

-- Today's ranks (UTC day), once. Returns the number of artists recorded (0 if already done today).
create or replace function public.record_artist_ranks() returns integer
language plpgsql security definer set search_path = public as $$
declare
  today date := (now() at time zone 'utc')::date;
  n integer;
begin
  if exists (select 1 from artist_rank_history where day = today limit 1) then
    return 0;
  end if;
  insert into artist_rank_history (artist_id, day, rank, country_rank, score)
  select s.artist_id, today,
         row_number() over (order by s.reputation desc, s.artist_id collate "C")::int,
         case when s.country is not null then row_number() over (partition by s.country order by s.reputation desc, s.artist_id collate "C")::int end,
         s.reputation
  from artist_scores() s
  on conflict (artist_id, day) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.record_artist_ranks() from public, anon, authenticated;

-- An artist's daily ranks, oldest first: [{ d: 'YYYY-MM-DD', r: worldwide, c: in country, s: score }].
create or replace function public.artist_rank_history(p_artist text, p_days integer default 90) returns json
language plpgsql security definer set search_path = public as $$
begin
  perform record_artist_ranks(); -- days are recorded even where pg_cron isn't available
  return coalesce((
    select json_agg(json_build_object('d', h.day, 'r', h.rank, 'c', h.country_rank, 's', h.score) order by h.day)
    from artist_rank_history h
    where h.artist_id = p_artist
      and h.day > (now() at time zone 'utc')::date - least(greatest(coalesce(p_days, 90), 1), 365)
  ), '[]'::json);
end $$;
revoke all on function public.artist_rank_history(text, integer) from public;
grant execute on function public.artist_rank_history(text, integer) to anon, authenticated;

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('abremi-rank-history', '5 0 * * *', 'select public.record_artist_ranks();');
  end if;
exception when others then
  raise notice 'Schedule not set up (%). Ranks are recorded when an artist page is opened instead.', sqlerrm;
end $$;

select public.record_artist_ranks(); -- start today
