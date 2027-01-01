-- Undo 0061: removes the Artist Spotlight functions, its opt-in table and both switches.
-- Artists, works, reports and rankings are untouched.
drop function if exists public.admin_spotlight();
drop function if exists public.admin_set_spotlight(text, boolean);
drop function if exists public.artist_spotlight();
drop function if exists public.feature_me_status();
drop function if exists public.set_feature_me(boolean);
drop function if exists public.spotlight_checks(text);
drop function if exists public.spotlight_on();
drop table if exists public.spotlight_optins;
delete from public.feature_flags where key in ('onboarding_flow', 'artist_spotlight');
