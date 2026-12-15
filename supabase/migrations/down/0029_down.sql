-- Undo 0029 (feature switches). Every new surface behind a switch goes back to off.
drop function if exists public.admin_set_feature_flag(text, boolean);
drop function if exists public.admin_feature_flags();
drop function if exists public.feature_flags();
drop table if exists public.feature_flags;
