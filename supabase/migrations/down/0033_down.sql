-- Undo 0033 (purchase interest). Removes every member's "I'm interested" choice; their waitlist
-- entries (0015) and any conversations already started stay.
drop function if exists public.write_to_interested(text, uuid, text);
drop function if exists public.artist_interest();
drop function if exists public.set_artwork_interest(text, boolean);
drop table if exists public.artwork_interest;
delete from public.feature_flags where key = 'purchase_interest';
