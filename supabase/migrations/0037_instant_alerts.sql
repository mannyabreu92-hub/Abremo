-- 0037: Instant email alerts for Pro and Elite (behind the paid_tiers switch, 0036; off by default).
-- The in-app alerts stay free for everyone, exactly as before: new work and drops from artists you
-- follow (0010/0015/0024) and price or availability changes on works you treasured (0015).
-- Pro and Elite members can also choose to get those two alerts by email straight away:
--   * Opt-in only (off until the member turns it on), and only while their plan includes it.
--     After a downgrade the choice is kept and simply rests; it works again on re-upgrade.
--   * Sent within about a minute by pg_cron, through the same Resend sender as the weekly email (0025),
--     so nothing is sent unless that sender is set up (Vault key 'resend_api_key' and pg_net).
--   * Several alerts close together arrive as one email; at most 12 emails per member per day.
--   * Every email has a one-tap unsubscribe link (abremi.app/api/unsubscribe?t=…&k=instant).
--   * Alerts never affect rankings.
-- Adds a plan column, two nullable setting columns, a queue table, functions and a trigger; replaces
-- my_alert_settings(), set_alert_settings(), assert_tier() and tier_requirement() with versions that know
-- about it. Undo with supabase/migrations/down/0037_down.sql.

alter table public.plans add column if not exists includes_instant_alerts boolean;
update public.plans set includes_instant_alerts = code in ('pro', 'elite');

alter table public.alert_settings add column if not exists instant_email boolean default false;
alter table public.alert_settings add column if not exists instant_paused_at timestamptz; -- set when unsubscribed from an email link

-- Alerts waiting to be emailed. Only the alert's own title and link are kept, and rows are removed
-- once sent (or after 2 days).
create table if not exists public.instant_alert_queue (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('drop_announced', 'artwork_alert')),
  title text not null check (char_length(title) <= 300),
  link text not null check (char_length(link) <= 200),
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  request_id bigint
);
create index if not exists instant_alert_queue_unsent_idx on public.instant_alert_queue (created_at) where sent_at is null;
create index if not exists instant_alert_queue_user_idx on public.instant_alert_queue (user_id, sent_at);
alter table public.instant_alert_queue enable row level security;
revoke all on public.instant_alert_queue from anon, authenticated;

-- ——— The gate knows the new feature ———
create or replace function public.tier_requirement(p_feature text) returns text
language sql stable security definer set search_path = public as $$
  select code from plans
  where audience = 'artist' and case p_feature
    when 'analytics' then coalesce(includes_analytics, false)
    when 'drops' then coalesce(includes_drops, false)
    when 'auctions' then coalesce(includes_auctions, false)
    when 'early_access' then coalesce(early_access_hours, 0) > 0
    when 'instant_alerts' then coalesce(includes_instant_alerts, false)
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
    when 'instant_alerts' then coalesce(p.includes_instant_alerts, false)
    else false end;
  if ok then return; end if;
  need := coalesce(tier_requirement(p_feature), 'pro');
  raise exception '%', case p_feature
      when 'analytics' then 'Studio analytics come with Pro and Elite'
      when 'drops' then 'Drops and editions come with Pro and Elite'
      when 'auctions' then 'Auctions come with Pro and Elite'
      when 'early_access' then 'Early access to drops comes with Pro and Elite'
      when 'instant_alerts' then 'Instant email alerts come with Pro and Elite'
      else 'This comes with a paid plan' end
    using errcode = 'P0001', hint = 'plan_required:' || need || ':' || p_feature;
end $$;
revoke all on function public.assert_tier(uuid, text) from public, anon, authenticated;

-- Whether this member's instant emails are on and their plan includes them right now.
create or replace function public.instant_alerts_active(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select paid_tiers_on()
    and coalesce((current_plan(p_user)).includes_instant_alerts, false)
    and coalesce((select instant_email and instant_paused_at is null from alert_settings where user_id = p_user), false)
$$;
revoke all on function public.instant_alerts_active(uuid) from public, anon, authenticated;

-- ——— Settings ———
create or replace function public.my_alert_settings() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'new_work', coalesce(s.new_work, true), 'auctions', coalesce(s.auctions, true),
    'saved_works', coalesce(s.saved_works, true), 'social', coalesce(s.social, true),
    'weekly_email', coalesce(s.weekly_email, false), 'weekly_email_available', digest_ready(),
    'instant_email', coalesce(s.instant_email, false) and s.instant_paused_at is null,
    'instant_email_available', paid_tiers_on() and digest_ready(),
    'instant_email_included', coalesce((current_plan(auth.uid())).includes_instant_alerts, false))
  from (select 1) one left join alert_settings s on s.user_id = auth.uid()
  where auth.uid() is not null
$$;

create or replace function public.set_alert_settings(p jsonb) returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  -- Turning instant email on needs a plan that includes it; turning it off is always allowed.
  if coalesce((p->>'instant_email')::boolean, false) then
    if not paid_tiers_on() then
      raise exception 'Instant email alerts aren’t available yet' using errcode = '42501';
    end if;
    perform assert_tier(uid, 'instant_alerts');
  end if;
  insert into alert_settings (user_id) values (uid) on conflict (user_id) do nothing;
  update alert_settings set
    new_work = coalesce((p->>'new_work')::boolean, new_work),
    auctions = coalesce((p->>'auctions')::boolean, auctions),
    saved_works = coalesce((p->>'saved_works')::boolean, saved_works),
    social = coalesce((p->>'social')::boolean, social),
    weekly_email = coalesce((p->>'weekly_email')::boolean, weekly_email),
    instant_email = coalesce((p->>'instant_email')::boolean, instant_email),
    instant_paused_at = case when p ? 'instant_email' then null else instant_paused_at end,
    updated_at = now()
  where user_id = uid;
  return my_alert_settings();
end $$;

-- ——— Queueing: the in-app alert is made as before; a copy waits to be emailed ———
create or replace function public.queue_instant_alert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.kind in ('drop_announced', 'artwork_alert') and instant_alerts_active(new.user_id) then
    insert into instant_alert_queue (user_id, kind, title, link) values (new.user_id, new.kind, left(new.title, 300), left(coalesce(new.link, ''), 200));
  end if;
  return null;
end $$;
revoke all on function public.queue_instant_alert() from public, anon, authenticated;
drop trigger if exists notifications_instant_email on public.notifications;
create trigger notifications_instant_email after insert on public.notifications
  for each row execute function public.queue_instant_alert();

-- The email: { subject, html, text, unsubscribe } for a member's waiting alerts (newest first).
create or replace function public.instant_email(p_items jsonb, p_token uuid) returns jsonb
language plpgsql stable set search_path = public as $$
declare site text := 'https://abremi.app'; h text := ''; t text := ''; x jsonb; n int := jsonb_array_length(p_items);
  unsub text := 'https://abremi.app/api/unsubscribe?t=' || p_token || '&k=instant';
begin
  for x in select value from jsonb_array_elements(p_items) loop
    h := h || '<li style="margin:0 0 10px"><a href="' || site || '/#' || html_esc(x->>'link') || '" style="color:#8a6420">' || html_esc(x->>'title') || '</a></li>';
    t := t || '- ' || (x->>'title') || ': ' || site || '/#' || (x->>'link') || E'\n';
  end loop;
  return jsonb_build_object(
    'subject', case when n = 1 then p_items->0->>'title' else n || ' new alerts on Abremi' end,
    'html', '<!doctype html><html><body style="margin:0;background:#f6f3ee"><div style="max-width:560px;margin:0 auto;padding:28px 22px;font:15px/1.55 Helvetica,Arial,sans-serif;color:#1b1b1b">'
      || '<p style="letter-spacing:.18em;font-size:12px;color:#8a6420;margin:0">ABREMI</p>'
      || '<h1 style="font:400 24px Georgia,serif;margin:6px 0 14px">Just now</h1><ul style="padding-left:18px;margin:0">' || h || '</ul>'
      || '<p style="margin:28px 0 0;font-size:12px;color:#777">You get these because you turned on instant email alerts in Abremi. '
      || '<a href="' || unsub || '" style="color:#777">Unsubscribe</a> · <a href="' || site || '/#profile/alerts" style="color:#777">Alert settings</a></p>'
      || '</div></body></html>',
    'text', E'Just now on Abremi\n\n' || t || E'\nYou get these because you turned on instant email alerts. Unsubscribe: ' || unsub || E'\n',
    'unsubscribe', unsub);
end $$;
revoke all on function public.instant_email(jsonb, uuid) from public, anon, authenticated;

-- ——— Sending (pg_cron, every minute). Without the Vault key or pg_net, nothing is sent. ———
create or replace function public.send_instant_alerts() returns integer
language plpgsql security definer set search_path = public as $$
declare key text; sender text; r record; items jsonb; mail jsonb; batch jsonb := '[]'; ids bigint[] := '{}'; all_ids bigint[] := '{}'; sent integer := 0; req bigint;
begin
  delete from instant_alert_queue where created_at < now() - interval '2 days';
  if not exists (select 1 from pg_namespace where nspname = 'net') or not exists (select 1 from pg_namespace where nspname = 'vault') then return 0; end if;
  execute 'select decrypted_secret from vault.decrypted_secrets where name = ''resend_api_key'' limit 1' into key;
  if coalesce(key, '') = '' then return 0; end if;
  select digest_from into sender from app_settings limit 1;
  for r in select q.user_id, s.unsub_token, u.email, array_agg(q.id order by q.created_at desc) as qids,
                  jsonb_agg(jsonb_build_object('title', q.title, 'link', q.link) order by q.created_at desc) as items
           from instant_alert_queue q
           join alert_settings s on s.user_id = q.user_id
           join auth.users u on u.id = q.user_id
           where q.sent_at is null and coalesce(u.email, '') <> ''
           group by q.user_id, s.unsub_token, u.email
           limit 100 loop
    ids := r.qids;
    -- re-check at send time: still on, plan still includes it, under 12 emails today
    if not instant_alerts_active(r.user_id)
       or (select count(distinct request_id) from instant_alert_queue where user_id = r.user_id and sent_at > now() - interval '1 day') >= 12 then
      delete from instant_alert_queue where id = any (ids);
      continue;
    end if;
    items := (select jsonb_agg(value) from (select value from jsonb_array_elements(r.items) limit 10) x);
    mail := instant_email(items, r.unsub_token);
    batch := batch || jsonb_build_array(jsonb_build_object('from', coalesce(sender, 'Abremi <alerts@abremi.app>'), 'to', jsonb_build_array(r.email),
      'subject', mail->>'subject', 'html', mail->>'html', 'text', mail->>'text',
      'headers', jsonb_build_object('List-Unsubscribe', '<' || (mail->>'unsubscribe') || '>', 'List-Unsubscribe-Post', 'List-Unsubscribe=One-Click')));
    all_ids := all_ids || ids;
  end loop;
  if jsonb_array_length(batch) = 0 then return 0; end if;
  execute 'select net.http_post(url := $1, body := $2, headers := $3)' into req
    using 'https://api.resend.com/emails/batch', batch, jsonb_build_object('Authorization', 'Bearer ' || key, 'Content-Type', 'application/json');
  update instant_alert_queue set sent_at = now(), request_id = req, title = '', link = '' where id = any (all_ids);
  sent := jsonb_array_length(batch);
  return sent;
end $$;
revoke all on function public.send_instant_alerts() from public, anon, authenticated;

-- ——— Unsubscribe (the link in every instant email) ———
create or replace function public.instant_unsubscribe(p_token uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update alert_settings set instant_paused_at = now(), updated_at = now() where unsub_token = p_token and instant_email;
  get diagnostics n = row_count;
  delete from instant_alert_queue q using alert_settings s where s.unsub_token = p_token and q.user_id = s.user_id and q.sent_at is null;
  return n > 0;
end $$;
revoke all on function public.instant_unsubscribe(uuid) from public;
grant execute on function public.instant_unsubscribe(uuid) to anon, authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('abremi-instant-alerts', '* * * * *', 'select public.send_instant_alerts()');
  end if;
end $$;
