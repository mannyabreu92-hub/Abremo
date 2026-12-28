-- Undo 0060: removes Claim your page and the reputation card. Claims (pending, approved and rejected) are deleted;
-- book pages go back to being unclaimed. Artist pages, works, roles and rankings are not touched.
drop function if exists public.artist_reputation(text);
drop function if exists public.decide_featured_claim(uuid, boolean, text);
drop function if exists public.admin_featured_claims();
drop function if exists public.featured_claimed_pages();
drop function if exists public.withdraw_featured_claim(uuid);
drop function if exists public.submit_featured_claim(text, text, text[]);
drop function if exists public.featured_claim_on();
drop table if exists public.featured_claims;
drop table if exists public.featured_pages;
delete from public.feature_flags where key in ('featured_claim', 'artist_reputation');
