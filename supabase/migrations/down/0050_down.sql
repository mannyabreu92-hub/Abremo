-- Undo 0050: stops the daily milestone alerts, removes the switch and the sent-days table.
-- Alerts already delivered stay in members' notifications (they are ordinary notifications).
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule('abremi-rank-alerts');
  end if;
exception when others then null;
end $$;
drop function if exists public.notify_rank_moves();
drop table if exists public.rank_alert_days;
delete from public.feature_flags where key = 'follow_news';
