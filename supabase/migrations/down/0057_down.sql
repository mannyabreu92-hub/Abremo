-- Undo 0057: removes the welcome screen's table, functions and switch.
drop function if exists public.mark_welcome_seen();
drop function if exists public.welcome_due();
drop table if exists public.welcome_seen;
delete from public.feature_flags where key = 'welcome_screen';
