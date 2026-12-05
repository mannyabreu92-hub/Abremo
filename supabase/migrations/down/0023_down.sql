-- Undo 0023 (test-mode auctions). Removes auctions and bids; artworks are untouched.
drop function if exists public.confirm_auction_win(uuid);
drop function if exists public.place_bid(uuid, integer);
drop function if exists public.offer_next_bidder(uuid);
drop function if exists public.cancel_auction(uuid);
drop function if exists public.create_auction(text, integer, integer, timestamptz, text);
drop function if exists public.auction(uuid);
drop function if exists public.auctions_list(text, text, integer);
drop function if exists public.auction_json(public.auctions);
drop function if exists public.close_due_auctions();
drop function if exists public.auction_increment(integer);
drop table if exists public.auction_bids;
drop table if exists public.auctions;
delete from public.notifications where kind = 'auction';
