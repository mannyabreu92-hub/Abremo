-- Undo 0041 (Rankings upgrade): removes both switches, the daily schedule, the functions and the
-- recorded rank history. Scores and live rankings are untouched.
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule('abremi-rank-history');
  end if;
exception when others then null;
end $$;
drop function if exists public.artist_rank_history(text, integer);
drop function if exists public.record_artist_ranks();
drop table if exists public.artist_rank_history;
delete from public.feature_flags where key in ('emerging_rankings', 'rank_history');
