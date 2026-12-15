-- Undo 0037 (instant email alerts). The in-app alerts are untouched; the instant-email choice is dropped.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule('abremi-instant-alerts');
  end if;
exception when others then null;
end $$;
drop trigger if exists notifications_instant_email on public.notifications;
drop function if exists public.queue_instant_alert();
drop function if exists public.send_instant_alerts();
drop function if exists public.instant_email(jsonb, uuid);
drop function if exists public.instant_unsubscribe(uuid);
drop table if exists public.instant_alert_queue;

-- The settings functions as in 0025, and the gate as in 0036.
create or replace function public.my_alert_settings() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'new_work', coalesce(s.new_work, true), 'auctions', coalesce(s.auctions, true),
    'saved_works', coalesce(s.saved_works, true), 'social', coalesce(s.social, true),
    'weekly_email', coalesce(s.weekly_email, false), 'weekly_email_available', digest_ready())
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
    weekly_email = coalesce((p->>'weekly_email')::boolean, weekly_email),
    updated_at = now()
  where user_id = uid;
  return my_alert_settings();
end $$;

create or replace function public.tier_requirement(p_feature text) returns text
language sql stable security definer set search_path = public as $$
  select code from plans
  where audience = 'artist' and case p_feature
    when 'analytics' then coalesce(includes_analytics, false)
    when 'drops' then coalesce(includes_drops, false)
    when 'auctions' then coalesce(includes_auctions, false)
    when 'early_access' then coalesce(early_access_hours, 0) > 0
    when 'listings' then max_listed_works is null
    when 'collections' then max_collections is null
    else false end
  order by sort limit 1
$$;
revoke all on function public.tier_requirement(text) from public, anon, authenticated;

create or replace function public.assert_tier(p_user uuid, p_feature text) returns void
language plpgsql stable security definer set search_path = public as $$
declare
  p public.plans;
  ok boolean;
  need text;
begin
  if not paid_tiers_on() then return; end if;
  p := current_plan(p_user);
  ok := case p_feature
    when 'analytics' then coalesce(p.includes_analytics, false)
    when 'drops' then coalesce(p.includes_drops, false)
    when 'auctions' then coalesce(p.includes_auctions, false)
    when 'early_access' then coalesce(p.early_access_hours, 0) > 0
    else false end;
  if ok then return; end if;
  need := coalesce(tier_requirement(p_feature), 'pro');
  raise exception '%', case p_feature
      when 'analytics' then 'Studio analytics come with Pro and Elite'
      when 'drops' then 'Drops and editions come with Pro and Elite'
      when 'auctions' then 'Auctions come with Pro and Elite'
      when 'early_access' then 'Early access to drops comes with Pro and Elite'
      else 'This comes with a paid plan' end
    using errcode = 'P0001', hint = 'plan_required:' || need || ':' || p_feature;
end $$;
revoke all on function public.assert_tier(uuid, text) from public, anon, authenticated;

drop function if exists public.instant_alerts_active(uuid);
alter table public.alert_settings drop column if exists instant_email, drop column if exists instant_paused_at;
alter table public.plans drop column if exists includes_instant_alerts;
