-- 0023: Auctions, in TEST MODE ONLY. Artists auction a work: starting price, optional hidden
-- reserve, an end time. Members bid; a bid in the last 5 minutes pushes the end back 5 minutes.
-- When it ends, the highest bid at or above the reserve wins. The winner has 48 hours to confirm;
-- after that the artist may offer the work to the next-highest bidder.
-- Adds only; undo with supabase/migrations/down/0023_down.sql.
--
-- TEST MODE: no money moves and nothing is charged. Every auction row carries test_mode = true,
-- enforced by a check constraint, so going live needs a new reviewed migration (taxes, refunds,
-- auction terms) and cannot be switched on from the app.
-- Privacy: bidders are never named. Others see "Bidder 1", "Bidder 2"… numbered per auction.
-- Rankings: no score reads auctions or bids.
-- Tables are reached only through the functions below.

-- ——— Tables ———
create table if not exists public.auctions (
  id uuid primary key default gen_random_uuid(),
  artwork_id text not null references public.artworks (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  start_cents integer not null check (start_cents between 100 and 100000000),
  reserve_cents integer check (reserve_cents is null or reserve_cents between 100 and 100000000),
  increment_cents integer not null check (increment_cents > 0),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  status text not null default 'live' check (status in ('live', 'ended', 'cancelled')),
  winner_id uuid references public.profiles (id) on delete set null,
  winning_cents integer,
  respond_by timestamptz,
  confirmed_at timestamptz,
  passed_over uuid[] not null default '{}',
  test_mode boolean not null default true check (test_mode),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (reserve_cents is null or reserve_cents >= start_cents)
);
create unique index if not exists auctions_one_live_per_work on public.auctions (artwork_id) where status = 'live';
create index if not exists auctions_live_idx on public.auctions (status, ends_at);
create index if not exists auctions_owner_idx on public.auctions (owner_id, created_at desc);

create table if not exists public.auction_bids (
  id uuid primary key default gen_random_uuid(),
  auction_id uuid not null references public.auctions (id) on delete cascade,
  bidder_id uuid not null references public.profiles (id) on delete cascade,
  amount_cents integer not null check (amount_cents > 0),
  created_at timestamptz not null default clock_timestamp()
);
create index if not exists auction_bids_auction_idx on public.auction_bids (auction_id, amount_cents desc, created_at);
create index if not exists auction_bids_bidder_idx on public.auction_bids (bidder_id, created_at desc);

alter table public.auctions enable row level security;
alter table public.auction_bids enable row level security;
revoke all on public.auctions, public.auction_bids from anon, authenticated;

-- The smallest raise over a bid: about 5%, at least 1.00.
create or replace function public.auction_increment(p_cents integer) returns integer
language sql immutable set search_path = public as $$
  select greatest(100, (round(p_cents * 0.05 / 100.0) * 100)::int)
$$;

-- ——— Closing: auctions past their end are settled the next time anyone looks ———
create or replace function public.close_due_auctions() returns void
language plpgsql security definer set search_path = public as $$
declare a auctions; top auction_bids; title text;
begin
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

-- How an auction looks to the person asking. The reserve amount is never shown to others, only
-- whether it has been met; bidders are numbered, never named.
create or replace function public.auction_json(a auctions) returns jsonb
language sql stable security definer set search_path = public as $$
  with b as (
    select ab.*, dense_rank() over (order by first_bid, bidder_id) as n
    from (select ab.*, min(ab.created_at) over (partition by ab.bidder_id) as first_bid from auction_bids ab where ab.auction_id = a.id) ab
  ), top as (select * from b order by amount_cents desc, created_at limit 1)
  select jsonb_build_object(
    'id', a.id, 'artwork_id', a.artwork_id, 'artist_id', w.artist_id, 'title', w.title, 'thumb_path', w.thumb_path,
    'currency', a.currency, 'start_cents', a.start_cents, 'status', a.status, 'starts_at', a.starts_at, 'ends_at', a.ends_at,
    'test_mode', a.test_mode, 'mine', a.owner_id = auth.uid(),
    'reserve', a.reserve_cents is not null,
    'reserve_cents', case when a.owner_id = auth.uid() then a.reserve_cents end,
    'reserve_met', coalesce((select amount_cents from top), 0) >= coalesce(a.reserve_cents, a.start_cents) and exists (select 1 from top),
    'high_cents', (select amount_cents from top),
    'next_cents', coalesce((select amount_cents + auction_increment(amount_cents) from top), a.start_cents),
    'bids', (select count(*) from b),
    'bidders', (select count(distinct bidder_id) from b),
    'leading', (select bidder_id from top) = auth.uid(),
    'my_bid', (select max(amount_cents) from b where bidder_id = auth.uid()),
    'won', a.winner_id = auth.uid(), 'has_winner', a.winner_id is not null, 'winning_cents', a.winning_cents,
    'respond_by', a.respond_by, 'confirmed', a.confirmed_at is not null,
    'history', coalesce((select json_agg(jsonb_build_object('amount_cents', amount_cents, 'at', created_at,
        'who', case when bidder_id = auth.uid() then 'you' else 'Bidder ' || n end) order by amount_cents desc, created_at)
      from (select * from b order by amount_cents desc, created_at limit 30) h), '[]'::json))
  from artworks w where w.id = a.artwork_id
$$;
revoke all on function public.auction_json(auctions) from public, anon, authenticated;

-- ——— Reading (guests too) ———
create or replace function public.auctions_list(p_status text default 'live', p_artist text default null, p_limit integer default 30) returns json
language plpgsql security definer set search_path = public as $$
declare out json;
begin
  perform close_due_auctions();
  select coalesce(json_agg(auction_json(a) order by
      case when p_status = 'live' then extract(epoch from a.ends_at) else -extract(epoch from a.ends_at) end), '[]'::json) into out
  from (select a.* from auctions a join artworks w on w.id = a.artwork_id
        where a.status = case when p_status = 'ended' then 'ended' else 'live' end
          and not w.hidden and (p_artist is null or w.artist_id = p_artist)
          and (auth.uid() is null or not is_blocked_between(auth.uid(), a.owner_id))
        order by case when p_status = 'live' then a.ends_at end asc, a.ends_at desc
        limit least(greatest(coalesce(p_limit, 30), 1), 50)) a;
  return out;
end $$;

create or replace function public.auction(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a auctions;
begin
  perform close_due_auctions();
  select * into a from auctions where id = p_id;
  if a.id is null or a.status = 'cancelled' and a.owner_id is distinct from auth.uid()
     or (auth.uid() is not null and is_blocked_between(auth.uid(), a.owner_id)) then
    return null;
  end if;
  return auction_json(a);
end $$;

-- ——— Artists ———
create or replace function public.create_auction(p_artwork text, p_start_cents integer, p_reserve_cents integer, p_ends_at timestamptz,
  p_currency text default 'USD') returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); w artworks; new_id uuid;
begin
  if uid is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  select * into w from artworks where id = p_artwork;
  if w.id is null or w.owner_id is distinct from uid or w.hidden or (w.release_at is not null and w.release_at > now()) then
    raise exception 'You can only auction one of your own published works' using errcode = '42501';
  end if;
  if w.availability in ('sold', 'not_for_sale') then
    raise exception 'This work is marked sold or not for sale' using errcode = '22023';
  end if;
  if exists (select 1 from auctions where artwork_id = p_artwork and status = 'live') then
    raise exception 'This work is already in an auction' using errcode = 'P0001';
  end if;
  if coalesce(p_start_cents, 0) < 100 or p_start_cents > 100000000 then
    raise exception 'Set a starting price between 1 and 1,000,000' using errcode = '22023';
  end if;
  if p_reserve_cents is not null and (p_reserve_cents < p_start_cents or p_reserve_cents > 100000000) then
    raise exception 'The reserve must be at least the starting price' using errcode = '22023';
  end if;
  if p_ends_at is null or p_ends_at < now() + interval '1 hour' or p_ends_at > now() + interval '14 days' then
    raise exception 'Auctions run between 1 hour and 14 days' using errcode = '22023';
  end if;
  if upper(coalesce(p_currency, 'USD')) !~ '^[A-Z]{3}$' then
    raise exception 'Use a three-letter currency code, like USD' using errcode = '22023';
  end if;
  if (select count(*) from auctions where owner_id = uid and created_at > now() - interval '1 day') >= 5 then
    raise exception 'You can start 5 auctions a day' using errcode = 'P0001';
  end if;
  insert into auctions (artwork_id, owner_id, currency, start_cents, reserve_cents, increment_cents, ends_at)
  values (p_artwork, uid, upper(coalesce(p_currency, 'USD')), p_start_cents, p_reserve_cents, auction_increment(p_start_cents), p_ends_at)
  returning id into new_id;
  return new_id;
end $$;

-- Before the first bid only: once someone has bid, the auction runs to the end.
create or replace function public.cancel_auction(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare a auctions;
begin
  select * into a from auctions where id = p_id for update;
  if a.id is null or not (a.owner_id = auth.uid() or is_admin()) or a.status <> 'live' then
    raise exception 'Auction not found' using errcode = 'P0002';
  end if;
  if a.owner_id = auth.uid() and exists (select 1 from auction_bids where auction_id = p_id) then
    raise exception 'Once someone has bid, the auction runs to its end' using errcode = 'P0001';
  end if;
  update auctions set status = 'cancelled' where id = p_id;
  if a.owner_id <> auth.uid() then
    perform log_audit('auction.cancelled', 'auction', p_id::text, jsonb_build_object('owner', a.owner_id));
    insert into notifications (user_id, kind, title, link)
    select distinct bidder_id, 'auction', 'A test auction you bid in was cancelled by a moderator.', 'auction/' || p_id
    from auction_bids where auction_id = p_id;
    insert into notifications (user_id, kind, title, link)
    values (a.owner_id, 'auction', 'A moderator cancelled your test auction.', 'auction/' || p_id);
  end if;
end $$;

-- The winner did not confirm in 48 hours: offer it to the next-highest other bidder at or above the reserve.
create or replace function public.offer_next_bidder(p_id uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare a auctions; nxt auction_bids; title text;
begin
  select * into a from auctions where id = p_id for update;
  if a.id is null or a.owner_id is distinct from auth.uid() or a.status <> 'ended' or a.winner_id is null then
    raise exception 'Auction not found' using errcode = 'P0002';
  end if;
  if a.confirmed_at is not null then
    raise exception 'The winner already confirmed' using errcode = 'P0001';
  end if;
  if a.respond_by > now() then
    raise exception 'The winner has until their 48 hours are up' using errcode = 'P0001';
  end if;
  select * into nxt from auction_bids
   where auction_id = p_id and bidder_id <> a.winner_id and not (bidder_id = any (a.passed_over))
     and amount_cents >= coalesce(a.reserve_cents, a.start_cents)
   order by amount_cents desc, created_at limit 1;
  select w.title into title from artworks w where w.id = a.artwork_id;
  insert into notifications (user_id, kind, title, link)
  values (a.winner_id, 'auction', 'Your 48 hours to confirm “' || title || '” ran out.', 'auction/' || p_id);
  if nxt.id is null then
    update auctions set passed_over = passed_over || winner_id, winner_id = null, winning_cents = null, respond_by = null where id = p_id;
    return false;
  end if;
  update auctions set passed_over = passed_over || winner_id, winner_id = nxt.bidder_id, winning_cents = nxt.amount_cents,
    respond_by = now() + interval '48 hours' where id = p_id;
  insert into notifications (user_id, kind, title, link)
  values (nxt.bidder_id, 'auction', 'The artist offered you “' || title || '” at your bid (test auction: nothing is charged). Confirm within 48 hours.', 'auction/' || p_id);
  return true;
end $$;

-- ——— Bidders ———
create or replace function public.place_bid(p_id uuid, p_amount_cents integer) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); a auctions; top auction_bids; title text; min_next integer;
begin
  if uid is null then
    raise exception 'Sign in to bid' using errcode = '42501';
  end if;
  perform close_due_auctions();
  select * into a from auctions where id = p_id for update;
  if a.id is null or a.status = 'cancelled' or is_blocked_between(uid, a.owner_id) then
    raise exception 'Auction not found' using errcode = 'P0002';
  end if;
  if a.status <> 'live' or a.ends_at <= now() then
    raise exception 'This auction has ended' using errcode = 'P0001';
  end if;
  if a.owner_id = uid then
    raise exception 'You can’t bid on your own work' using errcode = '42501';
  end if;
  if (select created_at from profiles where id = uid) > now() - interval '3 days' then
    raise exception 'New accounts can bid after 3 days' using errcode = '42501';
  end if;
  if (select count(*) from auction_bids where bidder_id = uid and created_at > now() - interval '1 hour') >= 30 then
    raise exception 'Slow down: you’ve bid a lot in the last hour' using errcode = 'P0001';
  end if;
  select * into top from auction_bids where auction_id = p_id order by amount_cents desc, created_at limit 1;
  min_next := case when top.id is null then a.start_cents else top.amount_cents + auction_increment(top.amount_cents) end;
  if coalesce(p_amount_cents, 0) < min_next then
    raise exception 'Bid at least %', to_char(min_next / 100.0, 'FM999G999G990D00') using errcode = '22023';
  end if;
  if p_amount_cents > 100000000 then
    raise exception 'That bid is too high' using errcode = '22023';
  end if;
  insert into auction_bids (auction_id, bidder_id, amount_cents) values (p_id, uid, p_amount_cents);
  -- Anti-sniping: a bid in the last 5 minutes moves the end to 5 minutes from now.
  if a.ends_at < now() + interval '5 minutes' then
    update auctions set ends_at = now() + interval '5 minutes' where id = p_id;
  end if;
  select w.title into title from artworks w where w.id = a.artwork_id;
  if top.id is not null and top.bidder_id <> uid then
    insert into notifications (user_id, kind, title, link)
    values (top.bidder_id, 'auction', 'You’ve been outbid on “' || title || '”.', 'auction/' || p_id);
  end if;
  insert into notifications (user_id, kind, title, link)
  values (a.owner_id, 'auction', 'New bid on “' || title || '” (test auction).', 'auction/' || p_id);
  return auction_json((select x from auctions x where x.id = p_id));
end $$;

-- The winner confirms they still want the work. In test mode nothing is charged; going live
-- needs a reviewed migration that replaces this step with a real payment.
create or replace function public.confirm_auction_win(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare a auctions;
begin
  select * into a from auctions where id = p_id for update;
  if a.id is null or a.winner_id is distinct from auth.uid() or a.status <> 'ended' then
    raise exception 'Auction not found' using errcode = 'P0002';
  end if;
  if a.confirmed_at is not null then
    return;
  end if;
  if a.respond_by <= now() then
    raise exception 'Your 48 hours to confirm have passed' using errcode = 'P0001';
  end if;
  update auctions set confirmed_at = now() where id = p_id;
  insert into notifications (user_id, kind, title, link)
  values (a.owner_id, 'auction', 'The winner confirmed your test auction. No payment was taken: auctions are in test mode.', 'auction/' || p_id);
end $$;

-- ——— Access ———
revoke all on function public.auctions_list(text, text, integer) from public;
revoke all on function public.auction(uuid) from public;
grant execute on function public.auctions_list(text, text, integer), public.auction(uuid) to anon, authenticated;
revoke all on function public.create_auction(text, integer, integer, timestamptz, text) from public, anon;
revoke all on function public.cancel_auction(uuid) from public, anon;
revoke all on function public.offer_next_bidder(uuid) from public, anon;
revoke all on function public.place_bid(uuid, integer) from public, anon;
revoke all on function public.confirm_auction_win(uuid) from public, anon;
grant execute on function public.create_auction(text, integer, integer, timestamptz, text), public.cancel_auction(uuid),
  public.offer_next_bidder(uuid), public.place_bid(uuid, integer), public.confirm_auction_win(uuid) to authenticated;
revoke all on function public.auction_increment(integer) from public, anon, authenticated;
