-- Undo 0036 (paid tiers). Puts every plan-unlisted work back first; nothing is deleted.
select set_config('abremi.plan_sync', 'on', false);
update public.artworks set hidden = false, plan_unlisted_at = null where plan_unlisted_at is not null;
select set_config('abremi.plan_sync', 'off', false);

-- begin_purchase as it was in 0017 (the same 20% standard rate).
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
          ar.id, w.owner_id, uid, w.price * 100, round(w.price * 100 * 0.20))
  returning * into o;
  return json_build_object('order_id', o.id, 'title', o.title, 'amount_cents', o.amount_cents, 'fee_cents', o.fee_cents, 'currency', o.currency);
end $$;

drop function if exists public.my_tier();
drop function if exists public.early_access_works();
drop function if exists public.studio_analytics(integer);
alter function public.studio_analytics_core(integer) rename to studio_analytics;
revoke all on function public.studio_analytics(integer) from public, anon;
grant execute on function public.studio_analytics(integer) to authenticated;
drop trigger if exists artworks_edition_tier on public.artworks;
drop function if exists public.guard_edition_tier();
drop trigger if exists drops_tier on public.drops;
drop trigger if exists auctions_tier on public.auctions;
drop function if exists public.guard_tier_insert();
drop trigger if exists collections_tier_limit on public.collections;
drop function if exists public.guard_collection_limit();
drop function if exists public.set_work_listed(text, boolean);
drop trigger if exists artworks_listing_limit on public.artworks;
drop function if exists public.guard_listing_limit();
drop trigger if exists feature_flags_paid_tiers on public.feature_flags;
drop function if exists public.paid_tiers_switch();
drop trigger if exists subscriptions_sync_listings on public.subscriptions;
drop function if exists public.subscriptions_sync_listings();
drop function if exists public.sync_plan_listings(uuid);
drop function if exists public.listed_count(uuid);
drop trigger if exists artworks_plan_unlisted_guard on public.artworks;
drop function if exists public.guard_plan_unlisted();
drop table if exists public.plan_listing_state;
drop index if exists public.artworks_plan_unlisted_idx;
alter table public.artworks drop column if exists plan_unlisted_at;
drop function if exists public.assert_tier(uuid, text);
drop function if exists public.tier_requirement(text);
drop function if exists public.admin_set_commission(text, numeric);
drop function if exists public.commission_rates();
drop function if exists public.commission_rate_for(uuid);
drop table if exists public.plan_commission;
alter table public.plans drop column if exists price_cents_monthly, drop column if exists max_listed_works,
  drop column if exists max_collections, drop column if exists early_access_hours,
  drop column if exists includes_analytics, drop column if exists includes_drops, drop column if exists includes_auctions;
drop function if exists public.paid_tiers_on();
delete from public.feature_flags where key = 'paid_tiers';
