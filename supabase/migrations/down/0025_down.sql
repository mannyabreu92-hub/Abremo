-- Undo 0025 (the weekly email). Members' other alert settings are kept.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'abremi-weekly-digest';
  end if;
end $$;
drop function if exists public.digest_unsubscribe(uuid);
drop function if exists public.digest_recent_results();
drop function if exists public.send_test_digest(text);
drop function if exists public.send_weekly_digests(uuid, boolean);
drop function if exists public.digest_email(jsonb, uuid);
drop function if exists public.html_esc(text);
drop function if exists public.digest_for(uuid);
-- digest_ready() is dropped after my_alert_settings() stops using it (below).
drop table if exists public.digest_log;
-- The settings functions go back to their 0024 form (without the weekly email).
create or replace function public.my_alert_settings() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'new_work', coalesce(s.new_work, true), 'auctions', coalesce(s.auctions, true),
    'saved_works', coalesce(s.saved_works, true), 'social', coalesce(s.social, true))
  from (select 1) one left join alert_settings s on s.user_id = auth.uid()
  where auth.uid() is not null
$$;
create or replace function public.set_alert_settings(p jsonb) returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  insert into alert_settings (user_id) values (uid) on conflict (user_id) do nothing;
  update alert_settings set
    new_work = coalesce((p->>'new_work')::boolean, new_work),
    auctions = coalesce((p->>'auctions')::boolean, auctions),
    saved_works = coalesce((p->>'saved_works')::boolean, saved_works),
    social = coalesce((p->>'social')::boolean, social),
    updated_at = now()
  where user_id = uid;
  return my_alert_settings();
end $$;
drop function if exists public.digest_ready();
alter table public.app_settings drop column if exists digest_from;
drop index if exists public.alert_settings_unsub_idx;
alter table public.alert_settings drop column if exists digest_sent_at;
alter table public.alert_settings drop column if exists unsub_token;
alter table public.alert_settings drop column if exists weekly_email;
-- pg_net is left installed: other Supabase features may use it.
