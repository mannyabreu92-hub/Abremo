-- 0036: Paid tiers (Free / Pro / Elite) behind the feature switch paid_tiers (0029; off by default).
-- Principle: discovery stays free forever. Browsing, Battles, rankings, admiring, treasuring, following,
-- the Taste Map, buying and purchase interest are never gated. Tiers gate money-making and status tools.
-- With paid_tiers off, every check below returns early and the site behaves exactly as before.
--   * Every gate is enforced here, in the database: an API call gets the same refusal as the app.
--     Refusals use errcode P0001 with hint 'plan_required:<tier>:<feature>' so the app can show a wall.
--   * Free: up to 10 listed works and 3 collections. Pro and Elite: unlimited, plus Studio analytics,
--     drops and editions, auctions (still test-mode), and early access to drops (Pro 24h, Elite 36h).
--   * Downgrades never delete anything. Works over the Free limit become unlisted-but-kept (hidden with
--     plan_unlisted_at set) and come back on re-upgrade or when the switch is turned off. Members who never
--     had a paid plan keep every work they already list (only new listings count against the limit).
--   * Commission: one source of truth, public.plan_commission. begin_purchase() reads it through
--     commission_rate_for(). The standard rate stays 20% (the same number as before). Elite's reduced
--     rate is empty until Manny sets it; until then Elite pays the standard rate.
--       update public.plan_commission set rate = 0.15 where plan = 'elite';   -- example only
--   * Plans never touch rankings, Elo, the Index or the sales switches. Billing stays as configured
--     (test mode); sales of artwork stay off.
-- Adds a switch, two tables, nullable columns, functions and triggers; replaces begin_purchase only to read
-- the rate from plan_commission. Undo with supabase/migrations/down/0036_down.sql.

insert into public.feature_flags (key, description) values
  ('paid_tiers', 'Free / Pro / Elite tiers: pricing page, upgrade walls and server-side limits (billing stays test-mode).')
on conflict (key) do nothing;

create or replace function public.paid_tiers_on() returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  if to_regclass('public.feature_flags') is null then return false; end if;
  return coalesce((select enabled from feature_flags where key = 'paid_tiers'), false);
end $$;
revoke all on function public.paid_tiers_on() from public, anon, authenticated;

-- ——— 1. What each tier includes (same values as src/core/plans.js; tests/db.test.js checks) ———
alter table public.plans add column if not exists price_cents_monthly integer check (price_cents_monthly is null or price_cents_monthly between 0 and 100000);
alter table public.plans add column if not exists max_listed_works integer check (max_listed_works is null or max_listed_works between 0 and 100000);
alter table public.plans add column if not exists max_collections integer check (max_collections is null or max_collections between 0 and 100);
alter table public.plans add column if not exists early_access_hours integer check (early_access_hours is null or early_access_hours between 0 and 168);
alter table public.plans add column if not exists includes_analytics boolean;
alter table public.plans add column if not exists includes_drops boolean;
alter table public.plans add column if not exists includes_auctions boolean;
update public.plans set
  price_cents_monthly = case code when 'free' then 0 when 'pro' then 1200 when 'elite' then 3900 end,
  max_listed_works = case code when 'free' then 10 end,
  max_collections = case code when 'free' then 3 end,
  early_access_hours = case code when 'pro' then 24 when 'elite' then 36 else 0 end,
  includes_analytics = code <> 'free',
  includes_drops = code <> 'free',
  includes_auctions = code <> 'free';

-- ——— 2. Commission: the single source of truth ———
create table if not exists public.plan_commission (
  plan text primary key check (plan in ('free', 'pro', 'elite', 'gallery')),
  rate numeric check (rate is null or (rate >= 0 and rate <= 0.5)),   -- null = the standard (free) rate
  updated_at timestamptz not null default now()
);
alter table public.plan_commission enable row level security;
revoke all on public.plan_commission from anon, authenticated;   -- read through commission_rates()
insert into public.plan_commission (plan, rate) values ('free', 0.20), ('pro', null), ('elite', null), ('gallery', null)
on conflict (plan) do nothing;

-- The rate Abremi keeps on a sale of this artist's work, right now.
create or replace function public.commission_rate_for(p_owner uuid) returns numeric
language sql stable security definer set search_path = public as $$
  select case when paid_tiers_on()
              then coalesce((select rate from plan_commission where plan = (current_plan(p_owner)).code), std.rate)
              else std.rate end
  from plan_commission std where std.plan = 'free'
$$;
revoke all on function public.commission_rate_for(uuid) from public, anon, authenticated;

-- For the pricing page: the standard rate and each tier's own rate (null = standard applies).
create or replace function public.commission_rates() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_object_agg(plan, rate), '{}'::json) from plan_commission
$$;
revoke all on function public.commission_rates() from public;
grant execute on function public.commission_rates() to anon, authenticated;

-- Admins set a tier's rate (null = standard). Audited.
create or replace function public.admin_set_commission(p_plan text, p_rate numeric) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  if p_rate is not null and (p_rate < 0 or p_rate > 0.5) then
    raise exception 'Use a rate between 0 and 0.5' using errcode = '22023';
  end if;
  if p_plan = 'free' and p_rate is null then
    raise exception 'The standard rate can’t be empty' using errcode = '22023';
  end if;
  update plan_commission set rate = p_rate, updated_at = now() where plan = p_plan;
  if not found then raise exception 'Unknown plan' using errcode = '22023'; end if;
  perform log_audit('commission.set', 'plan', p_plan, jsonb_build_object('rate', p_rate));
end $$;
revoke all on function public.admin_set_commission(text, numeric) from public, anon;
grant execute on function public.admin_set_commission(text, numeric) to authenticated;

-- ——— 3. The gate ———
-- Refuses with a readable message and hint 'plan_required:<tier>:<feature>' when the switch is on and
-- the member's plan doesn't include the feature. The tier named is the cheapest one that does.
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

-- ——— 4. Listings: a limit on new listings, and unlisted-but-kept on downgrade ———
alter table public.artworks add column if not exists plan_unlisted_at timestamptz;   -- set = hidden by the plan, not by a moderator
create index if not exists artworks_plan_unlisted_idx on public.artworks (owner_id) where plan_unlisted_at is not null;

-- Whether each member last had unlimited listings: only a real downgrade unlists anything.
create table if not exists public.plan_listing_state (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  unlimited boolean not null,
  updated_at timestamptz not null default now()
);
alter table public.plan_listing_state enable row level security;
revoke all on public.plan_listing_state from anon, authenticated;

-- A moderator (or anything else) setting hidden, even to the value it already has, takes the work out of
-- the plan's hands for good, so a re-upgrade never brings back a work a moderator hid.
create or replace function public.guard_plan_unlisted() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('abremi.plan_sync', true), '') <> 'on' then
    new.plan_unlisted_at := null;
  end if;
  return new;
end $$;
drop trigger if exists artworks_plan_unlisted_guard on public.artworks;
create trigger artworks_plan_unlisted_guard before update of hidden on public.artworks
  for each row execute function public.guard_plan_unlisted();

create or replace function public.listed_count(p_user uuid) returns integer
language sql stable security definer set search_path = public as $$
  select count(*)::int from artworks where owner_id = p_user and not hidden
$$;
revoke all on function public.listed_count(uuid) from public, anon, authenticated;

-- Brings a member's listings in line with their plan. Never deletes.
create or replace function public.sync_plan_listings(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  lim integer := case when paid_tiers_on() then (current_plan(p_user)).max_listed_works end;
  was_unlimited boolean;
  n integer;
begin
  if p_user is null then return; end if;
  perform set_config('abremi.plan_sync', 'on', true);
  if lim is null then
    update artworks set hidden = false, plan_unlisted_at = null where owner_id = p_user and plan_unlisted_at is not null;
  else
    select unlimited into was_unlimited from plan_listing_state where user_id = p_user;
    was_unlimited := coalesce(was_unlimited, exists (select 1 from subscriptions where user_id = p_user and plan <> 'free'));
    n := listed_count(p_user);
    if was_unlimited and n > lim then
      -- a downgrade: keep the newest works listed, unlist (not delete) the rest
      update artworks set hidden = true, plan_unlisted_at = now()
      where id in (select id from artworks where owner_id = p_user and not hidden order by created_at desc offset lim);
    elsif n < lim then
      update artworks set hidden = false, plan_unlisted_at = null
      where id in (select id from artworks where owner_id = p_user and plan_unlisted_at is not null order by created_at desc limit lim - n);
    end if;
  end if;
  perform set_config('abremi.plan_sync', 'off', true);
  if paid_tiers_on() then
    insert into plan_listing_state (user_id, unlimited) values (p_user, lim is null)
    on conflict (user_id) do update set unlimited = excluded.unlimited, updated_at = now();
  end if;
end $$;
revoke all on function public.sync_plan_listings(uuid) from public, anon, authenticated;

-- Any plan change (billing, grant, revoke) re-syncs that member's listings.
create or replace function public.subscriptions_sync_listings() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform sync_plan_listings(case when tg_op = 'DELETE' then old.user_id else new.user_id end);
  return null;
end $$;
drop trigger if exists subscriptions_sync_listings on public.subscriptions;
create trigger subscriptions_sync_listings after insert or update or delete on public.subscriptions
  for each row execute function public.subscriptions_sync_listings();

-- Turning the switch off puts every plan-unlisted work back, so "off" is exactly the site as before.
create or replace function public.paid_tiers_switch() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.key = 'paid_tiers' and old.enabled and not new.enabled then
    perform set_config('abremi.plan_sync', 'on', true);
    update artworks set hidden = false, plan_unlisted_at = null where plan_unlisted_at is not null;
    perform set_config('abremi.plan_sync', 'off', true);
    delete from plan_listing_state;
  end if;
  return null;
end $$;
drop trigger if exists feature_flags_paid_tiers on public.feature_flags;
create trigger feature_flags_paid_tiers after update on public.feature_flags
  for each row execute function public.paid_tiers_switch();

-- New listings past the plan's limit are refused (existing ones are never touched by this).
create or replace function public.guard_listing_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare lim integer;
begin
  if new.owner_id is null or new.hidden or not paid_tiers_on() then return new; end if;
  lim := (current_plan(new.owner_id)).max_listed_works;
  if lim is not null and listed_count(new.owner_id) >= lim then
    raise exception 'Free accounts list up to % works. Unlimited listings come with Pro and Elite', lim
      using errcode = 'P0001', hint = 'plan_required:' || coalesce(tier_requirement('listings'), 'pro') || ':listings';
  end if;
  return new;
end $$;
drop trigger if exists artworks_listing_limit on public.artworks;
create trigger artworks_listing_limit before insert on public.artworks
  for each row execute function public.guard_listing_limit();

-- The artist chooses which works are listed: unlist one (kept, restorable), or list a kept one if there's room.
create or replace function public.set_work_listed(p_id text, p_listed boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  w public.artworks;
  lim integer;
begin
  select * into w from artworks where id = p_id;
  if uid is null or w.id is null or w.owner_id is distinct from uid then
    raise exception 'You can only change your own works' using errcode = '42501';
  end if;
  perform set_config('abremi.plan_sync', 'on', true);
  if p_listed then
    if w.plan_unlisted_at is null then
      raise exception 'This work isn’t unlisted by your plan' using errcode = '22023';
    end if;
    lim := case when paid_tiers_on() then (current_plan(uid)).max_listed_works end;
    if lim is not null and listed_count(uid) >= lim then
      raise exception 'Free accounts list up to % works. Unlist another work first, or choose Pro', lim
        using errcode = 'P0001', hint = 'plan_required:' || coalesce(tier_requirement('listings'), 'pro') || ':listings';
    end if;
    update artworks set hidden = false, plan_unlisted_at = null where id = w.id;
  else
    if w.hidden then
      raise exception 'This work is already unlisted' using errcode = '22023';
    end if;
    update artworks set hidden = true, plan_unlisted_at = now() where id = w.id;
  end if;
  perform set_config('abremi.plan_sync', 'off', true);
end $$;
revoke all on function public.set_work_listed(text, boolean) from public, anon;
grant execute on function public.set_work_listed(text, boolean) to authenticated;

-- ——— 5. Collections: Free keeps 3 (existing ones are never removed) ———
create or replace function public.guard_collection_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare lim integer;
begin
  if not paid_tiers_on() then return new; end if;
  lim := (current_plan(new.owner_id)).max_collections;
  if lim is not null and (select count(*) from collections where owner_id = new.owner_id) >= lim then
    raise exception 'Free accounts keep up to % collections. Unlimited collections come with Pro and Elite', lim
      using errcode = 'P0001', hint = 'plan_required:' || coalesce(tier_requirement('collections'), 'pro') || ':collections';
  end if;
  return new;
end $$;
drop trigger if exists collections_tier_limit on public.collections;
create trigger collections_tier_limit before insert on public.collections
  for each row execute function public.guard_collection_limit();

-- ——— 6. Drops, editions and auctions ———
create or replace function public.guard_tier_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform assert_tier(new.owner_id, tg_argv[0]);
  return new;
end $$;
drop trigger if exists drops_tier on public.drops;
create trigger drops_tier before insert on public.drops
  for each row execute function public.guard_tier_insert('drops');
drop trigger if exists auctions_tier on public.auctions;
create trigger auctions_tier before insert on public.auctions
  for each row execute function public.guard_tier_insert('auctions');

create or replace function public.guard_edition_tier() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- read through jsonb so this keeps working if an older undo script removes the column
  if to_jsonb(old) ->> 'edition_size' is null and to_jsonb(new) ->> 'edition_size' is not null and new.owner_id is not null then
    perform assert_tier(new.owner_id, 'drops');
  end if;
  return new;
end $$;
drop trigger if exists artworks_edition_tier on public.artworks;
create trigger artworks_edition_tier before update on public.artworks
  for each row execute function public.guard_edition_tier();

-- ——— 7. Studio analytics: the existing function, behind the gate ———
do $$ begin
  -- setup.sql re-runs every migration: only rename when studio_analytics isn't already the wrapper
  if not exists (select 1 from pg_proc where proname = 'studio_analytics' and prosrc like '%studio_analytics_core%') then
    drop function if exists public.studio_analytics_core(integer);
    alter function public.studio_analytics(integer) rename to studio_analytics_core;
  end if;
end $$;
revoke all on function public.studio_analytics_core(integer) from public, anon, authenticated;
create or replace function public.studio_analytics(p_days integer default 30) returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is not null and exists (select 1 from artists where owner_id = auth.uid()) then
    perform assert_tier(auth.uid(), 'analytics');
  end if;
  return studio_analytics_core(p_days);
end $$;
revoke all on function public.studio_analytics(integer) from public, anon;
grant execute on function public.studio_analytics(integer) to authenticated;

-- ——— 8. Early access to drops: view-only before release (admiring, votes and buying open at release,
-- so paid plans never get a head start in rankings). Pro sees 24 hours early, Elite 36. ———
create or replace function public.early_access_works() returns json
language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  hrs integer;
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not paid_tiers_on() then return '[]'::json; end if;
  perform assert_tier(uid, 'early_access');
  hrs := coalesce((current_plan(uid)).early_access_hours, 0);
  return coalesce((select json_agg(x order by x.release_at) from (
    select w.id, w.title, w.thumb_path, w.image_path, w.category, w.style, w.width, w.height, w.release_at,
           ar.id as artist_id, ar.name as artist_name, d.id as drop_id, d.title as drop_title
    from artworks w
    join artists ar on ar.id = w.artist_id
    join drops d on d.id = w.drop_id and d.cancelled_at is null
    where not w.hidden and w.release_at > now() and w.release_at <= now() + make_interval(hours => hrs)
      and not is_blocked_between(uid, w.owner_id)
    limit 60) x), '[]'::json);
end $$;
revoke all on function public.early_access_works() from public, anon;
grant execute on function public.early_access_works() to authenticated;

-- ——— 9. The member's tier, limits and usage (and a listings re-sync, e.g. after a grant ends) ———
create or replace function public.my_tier() returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  p public.plans;
begin
  if uid is null then return null; end if;
  if paid_tiers_on() then perform sync_plan_listings(uid); end if;
  p := current_plan(uid);
  return json_build_object(
    'on', paid_tiers_on(),
    'plan', p.code,
    'max_listed_works', p.max_listed_works,
    'max_collections', p.max_collections,
    'early_access_hours', coalesce(p.early_access_hours, 0),
    'analytics', coalesce(p.includes_analytics, false),
    'drops', coalesce(p.includes_drops, false),
    'auctions', coalesce(p.includes_auctions, false),
    'listed', listed_count(uid),
    'collections', (select count(*) from collections where owner_id = uid),
    'unlisted', coalesce((select json_agg(json_build_object('id', id, 'title', title, 'thumb_path', thumb_path) order by created_at desc)
                          from artworks where owner_id = uid and plan_unlisted_at is not null), '[]'::json),
    'commission', commission_rate_for(uid));
end $$;
revoke all on function public.my_tier() from public, anon;
grant execute on function public.my_tier() to authenticated;

-- ——— 10. Checkout reads the rate from plan_commission (the only change to begin_purchase) ———
create or replace function public.begin_purchase(p_artwork text) returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  w public.artworks;
  ar public.artists;
  o public.orders;
  open_orders integer;
begin
  if not (select sales_enabled from app_settings) then
    raise exception 'Buying isn’t switched on yet' using errcode = '42501';
  end if;
  if uid is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  if (select created_at from profiles where id = uid) > now() - interval '3 days' then
    raise exception 'New accounts can buy after 3 days' using errcode = '42501';
  end if;
  update orders set status = 'cancelled', updated_at = now() where status = 'pending' and created_at < now() - interval '1 hour';
  select * into w from artworks where id = p_artwork;
  if w.id is null or w.hidden or (w.release_at is not null and w.release_at > now()) or w.owner_id is null then
    raise exception 'Artwork not found' using errcode = 'P0002';
  end if;
  if w.owner_id = uid then
    raise exception 'That’s your own work' using errcode = '22023';
  end if;
  if coalesce(w.availability, 'available') <> 'available' or coalesce(w.price, 0) <= 0 then
    raise exception 'This work isn’t for sale at a listed price' using errcode = '22023';
  end if;
  select * into ar from artists where id = w.artist_id;
  if not exists (select 1 from payout_accounts p where p.user_id = w.owner_id and p.charges_enabled) then
    raise exception 'This artist can’t take payments yet. Ask them about it instead.' using errcode = '22023';
  end if;
  if is_blocked_between(uid, w.owner_id) then
    raise exception 'You can’t buy from this member' using errcode = '42501';
  end if;
  if (select count(*) from orders where buyer_id = uid and status = 'pending') >= 5 then
    raise exception 'Finish or cancel your other checkouts first' using errcode = 'P0001';
  end if;
  select count(*) into open_orders from orders where artwork_id = w.id and status in ('pending', 'paid', 'shipped', 'delivered', 'disputed');
  if w.edition_size is null and open_orders > 0 then
    raise exception 'Someone is already buying this work' using errcode = 'P0001';
  end if;
  if w.edition_size is not null and open_orders >= w.edition_size then
    raise exception 'This edition is sold out' using errcode = 'P0001';
  end if;
  insert into orders (artwork_id, title, artist_id, artist_user, buyer_id, amount_cents, fee_cents)
  values (w.id, w.title || case when w.edition_size is not null then ' (print, edition of ' || w.edition_size || ')' else '' end,
          ar.id, w.owner_id, uid, w.price * 100, round(w.price * 100 * commission_rate_for(w.owner_id)))
  returning * into o;
  return json_build_object('order_id', o.id, 'title', o.title, 'amount_cents', o.amount_cents, 'fee_cents', o.fee_cents, 'currency', o.currency);
end $$;
