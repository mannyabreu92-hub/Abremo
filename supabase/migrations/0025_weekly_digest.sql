-- 0025: The weekly email. An optional Sunday summary for members who turn it on (off by default):
-- new work from artists they follow, auctions ending this week that they bid on or whose work they
-- saved, and changes to works they saved. Nothing is sent when there's nothing new.
--  - Sent from the database by pg_cron through Resend (pg_net). The Resend API key is kept in
--    Supabase Vault under the name 'resend_api_key'; it never appears in code or migrations.
--  - Every email has a one-tap unsubscribe link (and List-Unsubscribe headers). Unsubscribing needs
--    only the link's private token.
--  - Members' email addresses are read only here, inside the database, to address their own email.
-- Adds only; undo with supabase/migrations/down/0025_down.sql.

do $$ begin
  create extension if not exists pg_net;
exception when others then null; -- not available (e.g. local tests); sending then does nothing
end $$;

alter table public.alert_settings add column if not exists weekly_email boolean not null default false;
alter table public.alert_settings add column if not exists unsub_token uuid not null default gen_random_uuid();
alter table public.alert_settings add column if not exists digest_sent_at timestamptz;
create unique index if not exists alert_settings_unsub_idx on public.alert_settings (unsub_token);

alter table public.app_settings add column if not exists digest_from text not null default 'Abremi <alerts@abremi.app>';

-- One row per email sent: when, and pg_net's request id. No email content is kept.
create table if not exists public.digest_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  sent_at timestamptz not null default now(),
  request_id bigint
);
create index if not exists digest_log_sent_idx on public.digest_log (sent_at desc);
alter table public.digest_log enable row level security;
revoke all on public.digest_log from anon, authenticated;

-- ——— Settings: the weekly email joins the other alert switches ———
-- Whether the weekly email can actually go out (pg_net and the Resend key in Vault are in place).
-- The app shows the switch only then, so nobody turns on an email that wouldn't arrive.
create or replace function public.digest_ready() returns boolean
language plpgsql stable security definer set search_path = public as $$
declare ok boolean := false;
begin
  if not exists (select 1 from pg_namespace where nspname = 'net') or not exists (select 1 from pg_namespace where nspname = 'vault') then return false; end if;
  execute 'select exists (select 1 from vault.decrypted_secrets where name = ''resend_api_key'' and coalesce(decrypted_secret, '''') <> '''')' into ok;
  return ok;
exception when others then return false;
end $$;
revoke all on function public.digest_ready() from public, anon, authenticated;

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

-- ——— What goes in someone's email (null when there's nothing new) ———
create or replace function public.digest_for(p_user uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare works jsonb; auctions jsonb; saved jsonb;
begin
  select coalesce(jsonb_agg(x order by x->>'at' desc), '[]') into works from (
    select jsonb_build_object('id', w.id, 'title', w.title, 'artist', ar.name, 'artist_id', ar.id, 'at', w.created_at) x
    from follows f
    join artworks w on w.artist_id = f.artist_id
    join artists ar on ar.id = w.artist_id
    where f.user_id = p_user and w.owner_id is not null and w.owner_id <> p_user and not w.hidden
      and coalesce(w.release_at, w.created_at) <= now() and w.created_at > now() - interval '7 days'
      and not is_blocked_between(p_user, w.owner_id)
    order by w.created_at desc limit 8) t;
  select coalesce(jsonb_agg(x order by x->>'ends_at'), '[]') into auctions from (
    select jsonb_build_object('id', a.id, 'title', w.title, 'ends_at', a.ends_at,
      'bid', exists (select 1 from auction_bids b where b.auction_id = a.id and b.bidder_id = p_user),
      'leading', (select b.bidder_id from auction_bids b where b.auction_id = a.id order by b.amount_cents desc, b.created_at limit 1) = p_user) x
    from auctions a join artworks w on w.id = a.artwork_id
    where a.status = 'live' and a.ends_at > now() and a.ends_at <= now() + interval '7 days'
      and a.owner_id <> p_user and not is_blocked_between(p_user, a.owner_id)
      and (exists (select 1 from auction_bids b where b.auction_id = a.id and b.bidder_id = p_user)
        or exists (select 1 from reactions r where r.artwork_id = a.artwork_id and r.user_id = p_user and r.kind = 'super'))
    order by a.ends_at limit 6) t;
  select coalesce(jsonb_agg(x order by x->>'at' desc), '[]') into saved from (
    select jsonb_build_object('title', n.title, 'link', n.link, 'at', n.created_at) x
    from notifications n
    where n.user_id = p_user and n.kind = 'artwork_alert' and n.created_at > now() - interval '7 days'
    order by n.created_at desc limit 6) t;
  if jsonb_array_length(works) + jsonb_array_length(auctions) + jsonb_array_length(saved) = 0 then return null; end if;
  return jsonb_build_object('works', works, 'auctions', auctions, 'saved', saved);
end $$;
revoke all on function public.digest_for(uuid) from public, anon, authenticated;

create or replace function public.html_esc(t text) returns text
language sql immutable set search_path = public as $$
  select replace(replace(replace(replace(replace(coalesce(t, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;'), '''', '&#39;')
$$;

-- The email itself: { subject, html, text }. Links go to abremi.app share pages and the app.
create or replace function public.digest_email(p_data jsonb, p_token uuid) returns jsonb
language plpgsql stable set search_path = public as $$
declare site text := 'https://abremi.app'; h text := ''; t text := ''; x jsonb; n int;
  unsub text := 'https://abremi.app/api/unsubscribe?t=' || p_token;
  li text := '<li style="margin:0 0 10px">';
begin
  n := jsonb_array_length(p_data->'works');
  if n > 0 then
    h := h || '<h2 style="font:400 20px Georgia,serif;margin:24px 0 10px">New from artists you follow</h2><ul style="padding-left:18px;margin:0">';
    t := t || E'NEW FROM ARTISTS YOU FOLLOW\n';
    for x in select value from jsonb_array_elements(p_data->'works') loop
      h := h || li || '<a href="' || site || '/art/' || html_esc(x->>'id') || '" style="color:#8a6420">' || html_esc(x->>'title') || '</a> by ' || html_esc(x->>'artist') || '</li>';
      t := t || '- ' || (x->>'title') || ' by ' || (x->>'artist') || ': ' || site || '/art/' || (x->>'id') || E'\n';
    end loop;
    h := h || '</ul>';
  end if;
  if jsonb_array_length(p_data->'auctions') > 0 then
    h := h || '<h2 style="font:400 20px Georgia,serif;margin:24px 0 10px">Auctions ending this week (test mode)</h2><ul style="padding-left:18px;margin:0">';
    t := t || E'\nAUCTIONS ENDING THIS WEEK (TEST MODE)\n';
    for x in select value from jsonb_array_elements(p_data->'auctions') loop
      h := h || li || '<a href="' || site || '/#auction/' || html_esc(x->>'id') || '" style="color:#8a6420">' || html_esc(x->>'title') || '</a> ends ' ||
        to_char((x->>'ends_at')::timestamptz at time zone 'UTC', 'Dy FMDD Mon, HH24:MI') || ' UTC' ||
        case when (x->>'leading')::boolean then '. You’re the highest bidder.' when (x->>'bid')::boolean then '. You’ve been outbid.' else '. A work you treasured.' end || '</li>';
      t := t || '- ' || (x->>'title') || ' ends ' || to_char((x->>'ends_at')::timestamptz at time zone 'UTC', 'Dy FMDD Mon, HH24:MI') || ' UTC: ' || site || '/#auction/' || (x->>'id') || E'\n';
    end loop;
    h := h || '</ul>';
  end if;
  if jsonb_array_length(p_data->'saved') > 0 then
    h := h || '<h2 style="font:400 20px Georgia,serif;margin:24px 0 10px">Works you treasured</h2><ul style="padding-left:18px;margin:0">';
    t := t || E'\nWORKS YOU TREASURED\n';
    for x in select value from jsonb_array_elements(p_data->'saved') loop
      h := h || li || '<a href="' || site || '/#' || html_esc(x->>'link') || '" style="color:#8a6420">' || html_esc(x->>'title') || '</a></li>';
      t := t || '- ' || (x->>'title') || ': ' || site || '/#' || (x->>'link') || E'\n';
    end loop;
    h := h || '</ul>';
  end if;
  return jsonb_build_object(
    'subject', case when n > 0 then 'Your week on Abremi: ' || n || ' new work' || case when n = 1 then '' else 's' end else 'Your week on Abremi' end,
    'html', '<!doctype html><html><body style="margin:0;background:#f6f3ee"><div style="max-width:560px;margin:0 auto;padding:28px 22px;font:15px/1.55 Helvetica,Arial,sans-serif;color:#1b1b1b">'
      || '<p style="letter-spacing:.18em;font-size:12px;color:#8a6420;margin:0">ABREMI</p>'
      || '<h1 style="font:400 26px Georgia,serif;margin:6px 0 0">Your week in art</h1>' || h
      || '<p style="margin:28px 0 0"><a href="' || site || '/" style="display:inline-block;padding:11px 20px;border-radius:999px;background:#1b1b1b;color:#fff;text-decoration:none">Open Abremi</a></p>'
      || '<p style="margin:28px 0 0;font-size:12px;color:#777">You get this because you turned on the weekly email in Abremi. '
      || '<a href="' || unsub || '" style="color:#777">Unsubscribe</a> · <a href="' || site || '/#profile/alerts" style="color:#777">Alert settings</a></p>'
      || '</div></body></html>',
    'text', E'Your week in art on Abremi\n\n' || t || E'\nOpen Abremi: ' || site || E'/\n\nYou get this because you turned on the weekly email. Unsubscribe: ' || unsub || E'\n',
    'unsubscribe', unsub);
end $$;
revoke all on function public.digest_email(jsonb, uuid) from public, anon, authenticated;

-- ——— Sending ———
-- Sends to everyone who opted in and hasn't had one in the past 6 days, in batches of up to 100
-- (Resend's batch API). Without the Vault key or pg_net, nothing is sent. Returns how many were queued.
create or replace function public.send_weekly_digests(p_only uuid default null, p_force boolean default false) returns integer
language plpgsql security definer set search_path = public as $$
declare key text; sender text; r record; data jsonb; mail jsonb; batch jsonb := '[]'; ids uuid[] := '{}'; sent integer := 0; req bigint;
begin
  if not exists (select 1 from pg_namespace where nspname = 'net') or not exists (select 1 from pg_namespace where nspname = 'vault') then return 0; end if;
  execute 'select decrypted_secret from vault.decrypted_secrets where name = ''resend_api_key'' limit 1' into key;
  if coalesce(key, '') = '' then return 0; end if;
  select digest_from into sender from app_settings limit 1;
  for r in select s.user_id, s.unsub_token, u.email from alert_settings s join auth.users u on u.id = s.user_id
           where ((p_only is null and s.weekly_email and (s.digest_sent_at is null or s.digest_sent_at < now() - interval '6 days'))
                  or (p_only is not null and s.user_id = p_only))
             and coalesce(u.email, '') <> ''
           order by s.user_id loop
    data := digest_for(r.user_id);
    if data is null and p_force then data := jsonb_build_object('works', '[]'::jsonb, 'auctions', '[]'::jsonb, 'saved', '[]'::jsonb); end if;
    if data is null then continue; end if;
    mail := digest_email(data, r.unsub_token);
    if mail->>'html' not like '%<h2%' then
      mail := jsonb_set(mail, '{html}', to_jsonb(replace(mail->>'html', '<h1 style="font:400 26px Georgia,serif;margin:6px 0 0">Your week in art</h1>',
        '<h1 style="font:400 26px Georgia,serif;margin:6px 0 0">Your week in art</h1><p>Nothing new this week. This is a test of your weekly email.</p>')));
    end if;
    batch := batch || jsonb_build_array(jsonb_build_object('from', coalesce(sender, 'Abremi <alerts@abremi.app>'), 'to', jsonb_build_array(r.email),
      'subject', mail->>'subject', 'html', mail->>'html', 'text', mail->>'text',
      'headers', jsonb_build_object('List-Unsubscribe', '<' || (mail->>'unsubscribe') || '>', 'List-Unsubscribe-Post', 'List-Unsubscribe=One-Click')));
    ids := ids || r.user_id;
    if jsonb_array_length(batch) = 100 then
      execute 'select net.http_post(url := $1, body := $2, headers := $3)' into req
        using 'https://api.resend.com/emails/batch', batch, jsonb_build_object('Authorization', 'Bearer ' || key, 'Content-Type', 'application/json');
      insert into digest_log (user_id, request_id) select unnest(ids), req;
      update alert_settings set digest_sent_at = now() where user_id = any (ids);
      sent := sent + array_length(ids, 1); batch := '[]'; ids := '{}';
    end if;
  end loop;
  if jsonb_array_length(batch) > 0 then
    execute 'select net.http_post(url := $1, body := $2, headers := $3)' into req
      using 'https://api.resend.com/emails/batch', batch, jsonb_build_object('Authorization', 'Bearer ' || key, 'Content-Type', 'application/json');
    insert into digest_log (user_id, request_id) select unnest(ids), req;
    update alert_settings set digest_sent_at = now() where user_id = any (ids);
    sent := sent + array_length(ids, 1);
  end if;
  return sent;
end $$;
revoke all on function public.send_weekly_digests(uuid, boolean) from public, anon, authenticated;

-- For the SQL editor only: send someone's weekly email now (even if there's nothing new), to test it.
--   select send_test_digest('you@example.com');
create or replace function public.send_test_digest(p_email text) returns integer
language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  select id into uid from auth.users where lower(email) = lower(trim(p_email));
  if uid is null then raise exception 'No member with that email' using errcode = 'P0002'; end if;
  insert into alert_settings (user_id) values (uid) on conflict (user_id) do nothing;
  return send_weekly_digests(uid, true);
end $$;
revoke all on function public.send_test_digest(text) from public, anon, authenticated;

-- For the SQL editor: how recent emails went (Resend's answer, as pg_net recorded it).
--   select * from digest_recent_results();
create or replace function public.digest_recent_results() returns table (sent_at timestamptz, emails bigint, status_code integer, error text)
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from pg_namespace where nspname = 'net') then return; end if;
  return query execute 'select min(l.sent_at), count(*), r.status_code, coalesce(r.error_msg, case when r.status_code >= 400 then left(r.content, 300) end)
    from digest_log l left join net._http_response r on r.id = l.request_id
    where l.sent_at > now() - interval ''30 days'' group by l.request_id, r.status_code, r.error_msg, r.content order by 1 desc limit 20';
end $$;
revoke all on function public.digest_recent_results() from public, anon, authenticated;

-- ——— Unsubscribe (the link in every email) ———
create or replace function public.digest_unsubscribe(p_token uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update alert_settings set weekly_email = false, updated_at = now() where unsub_token = p_token;
  get diagnostics n = row_count;
  return n > 0;
end $$;
revoke all on function public.digest_unsubscribe(uuid) from public;
grant execute on function public.digest_unsubscribe(uuid) to anon, authenticated;

-- Sundays at 15:07 UTC (morning in the Americas, evening in Europe).
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('abremi-weekly-digest', '7 15 * * 0', 'select public.send_weekly_digests()');
  end if;
end $$;
