-- 0024: Collector alerts. New in-app alerts, and a say in which alerts you get.
--  - New work: when an artist you follow publishes a work, you're told. Several works from the same
--    artist within 12 hours become one alert ("… posted 3 new works") instead of many.
--  - Auctions: a saved (Treasured) work going up for a test auction; and "ending within the hour"
--    for everyone who bid, saying whether they're winning.
--  - Settings: each member chooses which groups of alerts they get (all on by default). Alerts about
--    their own orders, sales, messages, applications and plans are always sent.
-- Alerts never affect rankings. Blocked members never alert each other.
-- Adds only; undo with supabase/migrations/down/0024_down.sql.

-- ——— Settings ———
create table if not exists public.alert_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  new_work boolean not null default true,   -- artists you follow: new works and drops
  auctions boolean not null default true,   -- auctions you bid on or whose work you saved
  saved_works boolean not null default true, -- price and availability changes on works you saved
  social boolean not null default true,     -- comments on your posts and works
  updated_at timestamptz not null default now()
);
alter table public.alert_settings enable row level security;
revoke all on public.alert_settings from anon, authenticated;

-- Which settings group an alert kind belongs to; null = always sent.
create or replace function public.alert_group(p_kind text) returns text
language sql immutable set search_path = public as $$
  select case
    when p_kind in ('new_work', 'drop_announced', 'drop_released') then 'new_work'
    when p_kind in ('auction_started', 'auction_ending') then 'auctions'
    when p_kind = 'artwork_alert' then 'saved_works'
    when p_kind = 'comment' then 'social'
  end
$$;

create or replace function public.wants_alert(p_user uuid, p_kind text) returns boolean
language sql stable security definer set search_path = public as $$
  select case alert_group(p_kind)
    when 'new_work' then coalesce((select new_work from alert_settings where user_id = p_user), true)
    when 'auctions' then coalesce((select auctions from alert_settings where user_id = p_user), true)
    when 'saved_works' then coalesce((select saved_works from alert_settings where user_id = p_user), true)
    when 'social' then coalesce((select social from alert_settings where user_id = p_user), true)
    else true
  end
$$;
revoke all on function public.wants_alert(uuid, text) from public, anon, authenticated;

-- Every alert passes through here, so a switched-off group is never stored, whichever feature sent it.
create or replace function public.filter_alert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not wants_alert(new.user_id, new.kind) then return null; end if;
  return new;
end $$;
revoke all on function public.filter_alert() from public, anon, authenticated;
drop trigger if exists notifications_filter on public.notifications;
create trigger notifications_filter before insert on public.notifications
  for each row execute function public.filter_alert();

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

-- ——— New work from artists you follow ———
alter table public.notifications add column if not exists ref text; -- the artist, for grouping new-work alerts
create index if not exists notifications_ref_idx on public.notifications (user_id, kind, ref) where read_at is null;

create or replace function public.alert_new_work() returns trigger
language plpgsql security definer set search_path = public as $$
declare ar artists; f record; existing notifications; n integer;
begin
  -- Member works that everyone can see now. Scheduled drop works are announced by the drop instead.
  if new.owner_id is null or new.hidden or (new.release_at is not null and new.release_at > now()) then return null; end if;
  select * into ar from artists where id = new.artist_id;
  for f in select fo.user_id from follows fo
           where fo.artist_id = new.artist_id and fo.user_id <> new.owner_id and not is_blocked_between(fo.user_id, new.owner_id) loop
    select * into existing from notifications
      where user_id = f.user_id and kind = 'new_work' and ref = ar.id and read_at is null and created_at > now() - interval '12 hours'
      order by created_at desc limit 1;
    if existing.id is not null then
      n := coalesce(substring(existing.title from 'posted (\d+) new works')::int, 1) + 1;
      update notifications set title = ar.name || ' posted ' || n || ' new works', link = 'artist/' || ar.id, created_at = now()
        where id = existing.id;
    else
      insert into notifications (user_id, kind, title, link, ref)
      values (f.user_id, 'new_work', ar.name || ' posted a new work: “' || new.title || '”', 'art/' || new.id, ar.id);
    end if;
  end loop;
  return null;
end $$;
revoke all on function public.alert_new_work() from public, anon, authenticated;
drop trigger if exists artworks_alert_new_work on public.artworks;
create trigger artworks_alert_new_work after insert on public.artworks
  for each row execute function public.alert_new_work();

-- ——— Auctions ———
alter table public.auctions add column if not exists ending_alert_at timestamptz; -- when "ending soon" went out

-- A work you saved goes up for a (test) auction.
create or replace function public.alert_auction_started() returns trigger
language plpgsql security definer set search_path = public as $$
declare title text;
begin
  select w.title into title from artworks w where w.id = new.artwork_id;
  insert into notifications (user_id, kind, title, link)
  select r.user_id, 'auction_started', '“' || title || '”, a work you saved, is up for auction (test mode)', 'auction/' || new.id
  from reactions r
  where r.artwork_id = new.artwork_id and r.kind = 'super' and r.user_id <> new.owner_id and not is_blocked_between(r.user_id, new.owner_id);
  return null;
end $$;
revoke all on function public.alert_auction_started() from public, anon, authenticated;
drop trigger if exists auctions_alert_started on public.auctions;
create trigger auctions_alert_started after insert on public.auctions
  for each row execute function public.alert_auction_started();

-- Live auctions ending within the hour: every bidder is told once, and whether they're winning.
create or replace function public.alert_auctions_ending() returns integer
language plpgsql security definer set search_path = public as $$
declare a auctions; title text; top uuid; sent integer := 0;
begin
  for a in select * from auctions where status = 'live' and ending_alert_at is null
           and ends_at > now() and ends_at <= now() + interval '1 hour' for update skip locked loop
    select w.title into title from artworks w where w.id = a.artwork_id;
    select bidder_id into top from auction_bids where auction_id = a.id order by amount_cents desc, created_at limit 1;
    insert into notifications (user_id, kind, title, link)
    select b.bidder_id, 'auction_ending',
           'Ending within the hour: “' || title || '”. ' ||
           case when b.bidder_id = top then 'You’re the highest bidder.' else 'You’ve been outbid.' end,
           'auction/' || a.id
    from (select distinct bidder_id from auction_bids where auction_id = a.id) b;
    update auctions set ending_alert_at = now() where id = a.id;
    sent := sent + 1;
  end loop;
  return sent;
end $$;
revoke all on function public.alert_auctions_ending() from public, anon, authenticated;

-- Checked whenever anyone looks at auctions (as closing is), and every 5 minutes where pg_cron runs.
create or replace function public.close_due_auctions() returns void
language plpgsql security definer set search_path = public as $$
declare a auctions; top auction_bids; title text;
begin
  perform alert_auctions_ending();
  for a in select * from auctions where status = 'live' and ends_at <= now() for update skip locked loop
    select * into top from auction_bids where auction_id = a.id order by amount_cents desc, created_at limit 1;
    select w.title into title from artworks w where w.id = a.artwork_id;
    if top.id is not null and top.amount_cents >= coalesce(a.reserve_cents, a.start_cents) then
      update auctions set status = 'ended', winner_id = top.bidder_id, winning_cents = top.amount_cents,
        respond_by = now() + interval '48 hours' where id = a.id;
      insert into notifications (user_id, kind, title, link) values
        (top.bidder_id, 'auction', 'You won “' || title || '” (test auction: nothing is charged). Confirm within 48 hours.', 'auction/' || a.id),
        (a.owner_id, 'auction', 'Your test auction for “' || title || '” ended with a winning bid.', 'auction/' || a.id);
    else
      update auctions set status = 'ended' where id = a.id;
      insert into notifications (user_id, kind, title, link) values
        (a.owner_id, 'auction', 'Your test auction for “' || title || '” ended ' ||
          case when top.id is null then 'without bids.' else 'below your reserve.' end, 'auction/' || a.id);
    end if;
  end loop;
end $$;
revoke all on function public.close_due_auctions() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('abremi-auctions', '*/5 * * * *', 'select public.close_due_auctions()');
  end if;
end $$;

-- ——— Access ———
do $$
declare f text;
begin
  foreach f in array array['my_alert_settings()', 'set_alert_settings(jsonb)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
