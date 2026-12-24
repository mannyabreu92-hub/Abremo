-- Undo 0056: removes the curated exhibitions (curated_shows and their work lists), their functions and the
-- curated_shows switch. It does not touch public.exhibitions (the artist passport list from 0011).
drop function if exists public.admin_delete_curated_show(uuid);
drop function if exists public.admin_save_curated_show(uuid, text, text, text[], boolean);
drop function if exists public.curated_shows_list();
drop function if exists public.curated_shows_on();
drop table if exists public.curated_show_works;
drop table if exists public.curated_shows;
delete from public.feature_flags where key = 'curated_shows';
